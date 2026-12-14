import { randomUUID } from 'node:crypto';
import { transaction } from '../db/postgres';
import { api, ApiError, configured, statuses, uuid } from './client';

type Job = { id: string; payload: unknown; intentos: number };

async function claim(lease: string): Promise<Job[]> {
  return transaction(async (db) => {
    const jobs = await db.query<Job>(`SELECT q.id,d.payload,q.intentos FROM campanas.cola q
      JOIN campanas.derivaciones d USING(id) WHERE q.siguiente<=now()
      ORDER BY q.siguiente LIMIT 50 FOR UPDATE OF q SKIP LOCKED`);
    const ids = jobs.rows.map((j) => j.id);
    if (ids.length) {
      await db.query(
        "UPDATE campanas.cola SET lease=$2,intentos=intentos+1,siguiente=now()+interval '90 seconds' WHERE id=ANY($1)",
        [ids, lease],
      );
      await db.query("UPDATE campanas.derivaciones SET estado='SENDING' WHERE id=ANY($1)", [ids]);
    }
    return jobs.rows;
  });
}

export async function deliver() {
  if (!configured()) return;
  const lease = randomUUID();
  const jobs = await claim(lease);
  if (!jobs.length) return;
  let results;
  try {
    results =
      jobs.length === 1
        ? [{ ...(await api('/referrals', jobs[0].payload)), index: 0 }]
        : (await api('/referrals/batch', { items: jobs.map((j) => j.payload) })).results;
  } catch (e) {
    const failure = e as ApiError;
    results = jobs.map((_, index) => ({
      index,
      accepted: false,
      code: failure.code,
      retryable: failure.retryable,
      errors: failure.errors,
    }));
  }
  for (const [index, job] of jobs.entries()) {
    const matches = Array.isArray(results) ? results.filter((r) => r?.index === index) : [];
    const r = matches.length === 1 ? matches[0] : null;
    const accepted =
      r?.accepted === true &&
      uuid.test(r.referralId) &&
      uuid.test(r.prospectId) &&
      statuses.includes(r.status) &&
      ['CREATED', 'EXISTING_PROSPECT', 'ALREADY_ENROLLED'].includes(r.result);
    const retry = !accepted && !(r?.accepted === false && r.retryable === false);
    const error = accepted
      ? null
      : { code: r?.code || 'INVALID_RESPONSE', errors: r?.errors, retryable: retry };
    await transaction(async (db) => {
      if (
        !(
          await db.query('SELECT 1 FROM campanas.cola WHERE id=$1 AND lease=$2 FOR UPDATE', [
            job.id,
            lease,
          ])
        ).rowCount
      )
        return;
      if (retry) {
        await db.query(
          "UPDATE campanas.cola SET lease=NULL,siguiente=now()+$2*interval '1 second' WHERE id=$1",
          [job.id, Math.min(900, 5 * 2 ** Math.min(job.intentos, 8))],
        );
      } else await db.query('DELETE FROM campanas.cola WHERE id=$1', [job.id]);
      const state = accepted ? 'ACCEPTED' : retry ? 'QUEUED' : 'FAILED';
      await db.query(
        `UPDATE campanas.derivaciones SET estado=$2,error=$3,recibo=$4,
        referral_id=coalesce(referral_id,$5),prospect_id=coalesce(prospect_id,$6)
        WHERE id=$1 AND resumen IS NULL`,
        [
          job.id,
          state,
          error,
          accepted ? r : null,
          accepted ? r.referralId : null,
          accepted ? r.prospectId : null,
        ],
      );
      await db.query(
        "INSERT INTO campanas.auditoria(derivacion,actor,accion,detalle) VALUES($1,'worker',$2,$3)",
        [job.id, state, error],
      );
    });
  }
}
export function startOutbox() {
  if (!configured()) return;
  async function tick() {
    try {
      await deliver();
    } catch {
      console.error('No se pudo procesar la cola SEPA');
    } finally {
      setTimeout(tick, 5000).unref();
    }
  }
  void tick();
}
