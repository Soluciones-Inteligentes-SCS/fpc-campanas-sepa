import type { PoolClient } from 'pg';
import type { Request, Response } from 'express';
import { pool, transaction } from '../db/postgres';
import { currentDb } from '../repositories/store.repository';
import { api, ApiError, configured, statuses, uuid } from './client';

interface Summary {
  referralId: string;
  prospectId: string;
  externalReferralId: string;
  externalParticipantId: string;
  externalCampaignId: string;
  status: string;
  revision: string;
  activePatient: boolean;
  contactAttempts: number;
}

async function apply(db: PoolClient, s: Summary, expected?: string) {
  if (
    !uuid.test(s.referralId) ||
    !uuid.test(s.prospectId) ||
    !statuses.includes(s.status) ||
    typeof s.revision !== 'string' ||
    !/^\d{1,19}$/.test(s.revision) ||
    typeof s.activePatient !== 'boolean' ||
    !Number.isInteger(s.contactAttempts) ||
    (expected && s.referralId !== expected)
  )
    throw Error('INVALID_SUMMARY');
  const d = (
    await db.query('SELECT * FROM campanas.derivaciones WHERE id=$1', [
      uuid.test(s.externalReferralId) ? s.externalReferralId : null,
    ])
  ).rows[0];
  if (!d) {
    if (expected) throw Error('UNEXPECTED_REFERRAL');
    await db.query(
      "INSERT INTO campanas.auditoria(actor,accion,detalle) VALUES('sync','UNKNOWN_REFERRAL',$1)",
      [{ referralId: s.referralId }],
    );
    return;
  }
  if (
    d.participante !== s.externalParticipantId ||
    d.payload.campaign.id !== s.externalCampaignId ||
    (d.referral_id && d.referral_id !== s.referralId) ||
    (d.prospect_id && d.prospect_id !== s.prospectId)
  )
    throw Error('IDENTITY_MISMATCH');
  await db.query('DELETE FROM campanas.cola WHERE id=$1', [d.id]);
  await db.query(
    `UPDATE campanas.derivaciones SET resumen=$2, revision=$3, referral_id=$4,prospect_id=$5,
    estado='ACCEPTED',error=NULL WHERE id=$1 AND (revision IS NULL OR revision<$3)`,
    [d.id, s, s.revision, s.referralId, s.prospectId],
  );
  await db.query(
    'INSERT INTO campanas.historial(id,revision,resumen) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
    [d.id, s.revision, s],
  );
}

export async function synchronize() {
  if (!pool || !configured()) return;
  try {
    for (;;) {
      const cursor = (await pool.query('SELECT cursor_text FROM campanas.sync')).rows[0].cursor_text;
      const page = await api('/referrals/changes?cursor=' + encodeURIComponent(cursor));
      if (
        !Array.isArray(page.items) ||
        typeof page.hasMore !== 'boolean' ||
        typeof page.nextCursor !== 'string' ||
        !/^\d{1,19}$/.test(page.nextCursor) ||
        BigInt(page.nextCursor) < BigInt(cursor) ||
        (page.hasMore && page.nextCursor === cursor)
      )
        throw Error('INVALID_PAGE');
      const more = await transaction(async (db) => {
        const current = (await db.query('SELECT cursor_text FROM campanas.sync FOR UPDATE')).rows[0];
        if (current.cursor_text !== cursor) return false;
        let previous = BigInt(cursor);
        for (const s of page.items) {
          if (BigInt(s.revision) <= previous) throw Error('UNORDERED_PAGE');
          await apply(db, s);
          previous = BigInt(s.revision);
        }
        if (previous !== BigInt(page.nextCursor)) throw Error('INVALID_CURSOR');
        await db.query(
          `UPDATE campanas.sync SET cursor_text=$1,ultima=CASE WHEN $2 THEN ultima ELSE now() END,
          error=NULL`,
          [page.nextCursor, page.hasMore],
        );
        return page.hasMore;
      });
      if (!more) return;
    }
  } catch (e) {
    await pool.query('UPDATE campanas.sync SET error=$1', [
      e instanceof ApiError ? e.code : 'SYNC_FAILED',
    ]);
    throw e;
  }
}

let running: Promise<void> | null = null;
export function synchronizeOnce() {
  // Una sola sincronización a la vez: el temporizador y el botón comparten la ejecución.
  running ??= synchronize().finally(() => (running = null));
  return running;
}

export async function syncNow(_req: Request, res: Response) {
  if (!currentDb() || !configured()) return res.status(503).json({ error: 'NOT_CONFIGURED' });
  try {
    await synchronizeOnce();
    return res.json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: e instanceof ApiError ? e.code : 'SYNC_FAILED' });
  }
}

export function startSync() {
  if (!configured()) return;
  async function tick() {
    try {
      await synchronizeOnce();
    } catch (e) {
      // Solo el código: nunca la URL ni la credencial.
      console.error('Sincronización SEPA incompleta:', e instanceof ApiError ? [e.code, e.detail].filter(Boolean).join(' ') : (e as Error).message);
    } finally {
      setTimeout(tick, 300000).unref();
    }
  }
  void tick();
}

export async function manage(req: Request, res: Response) {
  const db = currentDb();
  if (!db || !configured()) return res.status(503).json({ error: 'NOT_CONFIGURED' });
  const { id, action } = req.params;
  const actorId = (req as Request & { authUser: { sub: string } }).authUser.sub;
  if (!uuid.test(id) || !['contact', 'reopen', 'cancel', 'refresh'].includes(action))
    return res.status(400).json({ error: 'INVALID_ACTION' });
  const d = (await db.query('SELECT id FROM campanas.derivaciones WHERE referral_id=$1', [id])).rows[0];
  if (!d) return res.status(404).json({ error: 'NOT_FOUND' });
  try {
    const path = '/referrals/' + id;
    const current = await api(path);
    await apply(db, current, id);
    if (action === 'refresh') return res.json(current);
    if (req.body?.revision !== current.revision) return res.status(409).json({ error: 'STALE' });
    const body = action === 'contact' ? { phone: req.body.phone } : { reason: req.body.reason };
    const changed = await api(
      path + '/' + action,
      { actorId, revision: current.revision, ...body },
      action === 'contact' ? 'PATCH' : 'POST',
    );
    await apply(db, changed, id);
    await db.query(
      'INSERT INTO campanas.auditoria(derivacion,actor,accion,detalle) VALUES($1,$2,$3,$4)',
      [d.id, actorId, action, { revision: changed.revision, reason: body.reason }],
    );
    return res.json(changed);
  } catch (e) {
    if (e instanceof ApiError)
      return res.status(e.status === 401 ? 502 : e.status).json({ error: e.code, errors: e.errors });
    throw e;
  }
}
