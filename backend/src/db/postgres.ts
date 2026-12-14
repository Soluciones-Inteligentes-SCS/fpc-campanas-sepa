import { Pool, PoolClient } from 'pg';
import type { UnifiedBeneficiaryRecord as Record } from '../seed-data';

export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
    })
  : null;

export async function transaction<T>(run: (db: PoolClient) => Promise<T>) {
  if (!pool) throw Error('DATABASE_URL requerida');
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await run(db);
    await db.query('COMMIT');
    return result;
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}

export async function persistRecord(db: PoolClient, record: Record) {
  const linkedRows = (
    await db.query(
      `SELECT estado,error,participante,evidencia FROM campanas.derivaciones
    WHERE client_id=$1 FOR UPDATE`,
      [record.clientId],
    )
  ).rows;
  for (const linked of linkedRows) {
    if (linked.estado === 'FAILED' && linked.error?.code === 'VALIDATION_ERROR') continue;
    // No permitir que una edición reasigne un envío ya confirmado o pendiente.
    if (linked.estado !== 'ACCEPTED' || record.evidenceId !== linked.evidencia) {
      throw Object.assign(Error('Derivación bloqueada'), { code: 'REFERRAL_LOCKED' });
    }
  }
  const type = record.documentType ?? 'DNI';
  const number = String(record.dni ?? '').trim();
  let participant = null;
  if ((type === 'DNI' ? /^\d{8}$/ : /^\d{9}$/)?.test(number)) {
    participant = (
      await db.query(
        `INSERT INTO campanas.participantes(tipo,documento) VALUES($1,$2)
      ON CONFLICT(tipo,documento) DO UPDATE SET documento=excluded.documento RETURNING id`,
        [type, number],
      )
    ).rows[0].id;
  }
  await db.query(
    `INSERT INTO campanas.registros(client_id,participante,campaign_id,data)
    VALUES($1,$2,$3,$4) ON CONFLICT(client_id) DO UPDATE SET
    participante=excluded.participante,campaign_id=excluded.campaign_id,data=excluded.data`,
    [record.clientId, participant, record.campaignId, record],
  );
  if (record.evidenceId && record.signatureBase64 && record.consentStatus === 'SIGNED') {
    await db.query(
      `INSERT INTO campanas.consentimientos
      (id,client_id,version,firmado,firmante,rol,evidencia,plantilla)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO NOTHING`,
      [
        record.evidenceId,
        record.clientId,
        record.consentTemplateVersion,
        record.consentDecidedAt,
        record.consentSignerName,
        record.consentSignerRole,
        Buffer.from(record.signatureBase64.split(',').pop()!, 'base64'),
        record.consentTemplateId,
      ],
    );
  }
}
