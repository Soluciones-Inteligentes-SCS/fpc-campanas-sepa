import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';
import { currentDb, store } from '../repositories/store.repository';
import type { UnifiedBeneficiaryRecord as Record } from '../seed-data';
import { eligible } from '../services/evidence';
import { configured } from './client';

const validPhone = (v?: string | null) => /^(\+51)?9\d{8}$/.test(String(v ?? '').trim());
const allowWithoutDocument = () => process.env.SEPA_ALLOW_WITHOUT_DOCUMENT === 'true';

export function effectivePhone(r: Record): { phone: string; isSecondary: boolean; contactLabel?: string } | null {
  if (validPhone(r.phone)) return { phone: r.phone.trim(), isSecondary: false };
  if (validPhone(r.extraPhone)) {
    const label = [r.extraContactRelation, r.extraContactName].filter(Boolean).join(' · ') || undefined;
    return { phone: r.extraPhone!.trim(), isSecondary: true, contactLabel: label };
  }
  return null;
}

export function missing(r: Record) {
  const reasons: string[] = [];
  if (!eligible(r.screeningResult)) reasons.push('Resultado no elegible');
  if (!r.fullName?.trim()) reasons.push('Nombre');
  const minor = r.form === 'CHILD' || (r.age !== null && r.age !== undefined && r.age < 18);
  if (minor && !r.guardianName?.trim()) reasons.push('Acompañante');
  if (!effectivePhone(r)) reasons.push(minor ? 'Celular del acompañante' : 'Celular');
  const cleanDni = String(r.dni ?? '').trim();
  const validDoc = ((r.documentType ?? 'DNI') === 'DNI' ? /^\d{8}$/ : /^\d{9}$/).test(cleanDni);
  if (cleanDni ? !validDoc : !allowWithoutDocument()) reasons.push('Documento');
  if (!r.evidenceId || r.consentStatus !== 'SIGNED') reasons.push('Constancia firmada');
  if (['SENT', 'REJECTED', 'ENROLLED'].includes(r.sepaStatus))
    reasons.push('Conciliar registro histórico');
  return reasons;
}

export async function derivarSepa(req: Request, res: Response) {
  const db = currentDb();
  if (!db || !configured()) return res.status(503).json({ error: 'SEPA_NOT_CONFIGURED' });
  const actor = (req as Request & { authUser: { sub: string } }).authUser.sub;
  const ids = req.body?.clientIds;
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 1000 ||
    ids.some((x) => typeof x !== 'string') ||
    req.body.targetStatus !== undefined
  )
    return res.status(400).json({ error: 'INVALID_REQUEST' });
  const results = [];
  for (const clientId of new Set<string>(ids)) {
    const r = store.records.find((v) => v.clientId === clientId);
    const c = store.campanas.find((v) => v.id === r?.campaignId);
    const reasons = r ? missing(r) : ['Registro no encontrado'];
    if (!r || !c || reasons.length) {
      results.push({
        clientId,
        state: 'INCOMPLETE',
        reasons: c ? reasons : ['Campaña o registro inexistente'],
      });
      continue;
    }
    const { participante } = (
      await db.query('SELECT participante FROM campanas.registros WHERE client_id=$1', [clientId])
    ).rows[0];
    // Un hallazgo por examen con resultado elegible. Sin detalle por examen, uno para toda la ficha.
    const exams = store.cancerTypes.flatMap((t) => t.exams);
    const findings = exams
      .filter((e) => eligible(r.examResults[e.id]))
      .map((e) => ({ key: e.id, type: e.name, result: r.examResults[e.id] as string }));
    if (!findings.length) findings.push({ key: '', type: 'Tamizaje', result: r.screeningResult as string });
    for (const f of findings) {
      const prior = (
        await db.query(
          'SELECT id,estado,error FROM campanas.derivaciones WHERE client_id=$1 AND examen=$2 FOR UPDATE',
          [clientId, f.key],
        )
      ).rows[0];
      if (prior && prior.estado !== 'FAILED') {
        results.push({ clientId, examen: f.key, state: prior.estado, existing: true });
        continue;
      }
      const id = prior?.id ?? randomUUID();
      const contact = effectivePhone(r);
      const payload = {
        externalReferralId: id,
        participant: {
          id: participante,
          fullName: r.fullName.trim(),
          // En menores es el celular del acompañante; si no tiene celular propio, se usa el contacto secundario.
          phone: contact?.phone ?? r.phone.trim(),
          ...(contact?.isSecondary
            ? {
                secondaryContact: {
                  name: r.extraContactName?.trim() || null,
                  relation: r.extraContactRelation?.trim() || null,
                },
              }
            : {}),
          documentType: r.dni?.trim() ? (r.documentType ?? 'DNI') : null,
          documentNumber: r.dni?.trim() || null,
        },
        campaign: {
          id: c.id,
          name: c.nombre.trim(),
          healthCenter: c.centroSalud?.nombre?.trim() || undefined,
        },
        screening: { type: f.type, result: f.result },
        consent: {
          granted: true,
          evidenceId: r.evidenceId,
          version: r.consentTemplateVersion,
          signedAt: r.consentDecidedAt,
        },
        referredBy: { id: actor },
        referredAt: new Date().toISOString(),
      };
      if (!prior) {
        await db.query(
          `INSERT INTO campanas.derivaciones(id,client_id,examen,participante,evidencia,payload,actor,estado)
          VALUES($1,$2,$3,$4,$5,$6,$7,'QUEUED')`,
          [id, clientId, f.key, participante, r.evidenceId, payload, actor],
        );
      } else if (prior.error?.code === 'VALIDATION_ERROR') {
        // Un 400 de validación no creó la derivación. Permitir corregir el contenido.
        await db.query(
          `UPDATE campanas.derivaciones SET participante=$2,evidencia=$3,payload=$4,
          actor=$5,estado='QUEUED',error=NULL WHERE id=$1`,
          [id, participante, r.evidenceId, payload, actor],
        );
      } else {
        await db.query("UPDATE campanas.derivaciones SET estado='QUEUED',error=NULL WHERE id=$1", [id]);
      }
      await db.query('INSERT INTO campanas.cola(id) VALUES($1)', [id]);
      await db.query("INSERT INTO campanas.auditoria(derivacion,actor,accion) VALUES($1,$2,'QUEUED')", [
        id,
        actor,
      ]);
      results.push({ clientId, examen: f.key, state: 'QUEUED', id });
    }
  }
  return res.status(202).json({ results });
}
