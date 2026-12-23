import { currentDb, store } from '../repositories/store.repository';
import { configured } from './client';
import { missing } from './referrals';
import { eligible } from '../services/evidence';
import { puntaje } from '../services/encuestas.service';

export function mobileStatus(status?: string) {
  if (!status) return null;
  if (['ENROLLED', 'ALREADY_ENROLLED'].includes(status)) return 'ENROLLED';
  if (['CANCELLED', 'NOT_ENROLLED'].includes(status)) return 'REJECTED';
  return 'SENT';
}

export async function projection() {
  const db = currentDb();
  const rows = db
    ? (
        await db.query(`SELECT client_id,examen,estado,error,creado,coalesce(resumen,recibo) AS sepa,
    payload->'screening' AS screening FROM campanas.derivaciones ORDER BY creado`)
      ).rows
    : [];
  const byId = new Map<string, any[]>();
  for (const d of rows) byId.set(d.client_id, [...(byId.get(d.client_id) ?? []), d]);
  return store.records.map((r) => {
    const all = byId.get(r.clientId) ?? [];
    // La fila principal prioriza la derivación enrolada; el detalle completo va en `referrals`.
    const d = all.find((x) => x.sepa?.status === 'ENROLLED') ?? all[0];
    const remote = d?.sepa;
    const problems = missing(r);
    const referrals = all.map((x) => ({
      examen: x.examen,
      screening: x.screening,
      delivery: x.estado,
      sepa: x.sepa,
      deliveryError: x.error,
      requestedAt: x.creado,
    }));
    return {
      referrals,
      ...r,
      ...puntaje(store.campanas.find((c) => c.id === r.campaignId)?.encuestaIndividual, r),
      consentStatus: r.consentStatus === 'SIGNED' && !r.evidenceId ? 'PENDING' : r.consentStatus,
      signatureBase64: null,
      audioBase64: null,
      sepa: remote,
      delivery:
        d?.estado ??
        (eligible(r.screeningResult) ? (problems.length ? 'INCOMPLETE' : 'READY') : 'NOT_ELIGIBLE'),
      problems: d && d.estado !== 'FAILED' ? [] : problems,
      deliveryError: d?.error,
      requestedAt: d?.creado,
      sepaStatus:
        mobileStatus(remote?.status) ?? (eligible(r.screeningResult) ? 'PENDING_SEND' : 'NOT_ELIGIBLE'),
    };
  });
}

type Rows = Awaited<ReturnType<typeof projection>>;
export function funnel(rows: Rows) {
  // Cada derivación cuenta por separado; la conversión se cuenta una vez por prospecto.
  const received = rows.flatMap((r) => r.referrals.filter((x) => x.delivery === 'ACCEPTED'));
  const conversions = received.filter((r) => r.sepa?.status === 'ENROLLED');
  function meanHours(field: 'firstContactAt' | 'enrolledAt') {
    const intervals = received
      .map(({ sepa }) => (Date.parse(sepa?.[field]) - Date.parse(sepa?.receivedAt)) / 3600000)
      .filter((hours) => Number.isFinite(hours) && hours >= 0);
    return intervals.length
      ? Number((intervals.reduce((a, b) => a + b, 0) / intervals.length).toFixed(1))
      : null;
  }
  const closures: Record<string, number> = {};
  for (const { sepa } of received)
    if (sepa?.status === 'NOT_ENROLLED' && sepa.closureReason) {
      closures[sepa.closureReason] = (closures[sepa.closureReason] || 0) + 1;
    }
  return {
    participantes: rows.length,
    evaluados: rows.filter((r) => r.testTaken || r.examsTaken.length || r.screeningResult).length,
    diagnosticoSospecha: rows.filter((r) => eligible(r.screeningResult)).length,
    enColaSepa: received.length,
    contactados: received.filter((r) => r.sepa?.firstContactAt).length,
    enroladosSepa: new Set(conversions.map((r) => r.sepa.prospectId)).size,
    activos: new Set(conversions.filter((r) => r.sepa.activePatient).map((r) => r.sepa.prospectId)).size,
    previos: received.filter((r) => r.sepa?.status === 'ALREADY_ENROLLED').length,
    intentos: received.reduce((sum, r) => sum + (r.sepa?.contactAttempts ?? 0), 0),
    horasContacto: meanHours('firstContactAt'),
    horasEnrolamiento: meanHours('enrolledAt'),
    cierres: closures,
  };
}

export async function report() {
  const db = currentDb();
  const sync = db ? (await db.query('SELECT ultima,error FROM campanas.sync')).rows[0] : null;
  const records = await projection();
  const byCampaign = store.campanas.map((c) => ({
    campaignId: c.id,
    name: c.nombre,
    ...funnel(records.filter((r) => r.campaignId === c.id)),
  }));
  return {
    records,
    embudo: funnel(records),
    byCampaign,
    sync: {
      configured: configured(),
      last: sync?.ultima,
      error: sync?.error,
      stale: !sync?.ultima || !!sync.error || Date.now() - Date.parse(sync.ultima) > 86400000,
      unavailable: records.some((r) => r.referrals.some((x) => x.deliveryError?.retryable)),
    },
  };
}
