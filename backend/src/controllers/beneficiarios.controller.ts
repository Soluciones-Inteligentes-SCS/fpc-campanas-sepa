import { trackWebEdit } from '../services/mobile-records.service';
import { attach, invalidate } from '../services/evidence';
import { Request, Response } from 'express';
import crypto from 'crypto';
import { UnifiedBeneficiaryRecord } from '../seed-data';
import { saveStore, store } from '../repositories/store.repository';
import { limpiarTestGrupal } from '../services/encuestas.service';

export function updateBeneficiario(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const idx = store.records.findIndex((r) => r.clientId === clientId);
  if (idx < 0) {
    return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  }

  const body = req.body as Partial<UnifiedBeneficiaryRecord>;
  const current = store.records[idx];

  const examResults = body.examResults ?? current.examResults;
  const resultValues = Object.values(examResults);
  let computedGlobal = body.screeningResult ?? current.screeningResult;

  if (resultValues.length > 0) {
    if (resultValues.includes('POSITIVE')) computedGlobal = 'POSITIVE';
    else if (resultValues.includes('SUSPECTED')) computedGlobal = 'SUSPECTED';
    else computedGlobal = 'NEGATIVE';
  }

  const eligible = computedGlobal === 'POSITIVE' || computedGlobal === 'SUSPECTED';
  let sepaStatus = current.sepaStatus;
  if (eligible && sepaStatus === 'NOT_ELIGIBLE') {
    sepaStatus = 'PENDING_SEND';
  } else if (!eligible && sepaStatus === 'PENDING_SEND') {
    sepaStatus = 'NOT_ELIGIBLE';
  }

  const updated: UnifiedBeneficiaryRecord = {
    ...current,
    phone: typeof body.phone === 'string' ? body.phone.trim() : current.phone,
    extraContactName:
      'extraContactName' in body
        ? (typeof body.extraContactName === 'string' && body.extraContactName.trim() ? body.extraContactName.trim() : null)
        : current.extraContactName,
    extraContactRelation:
      'extraContactRelation' in body
        ? (typeof body.extraContactRelation === 'string' && body.extraContactRelation.trim()
            ? body.extraContactRelation.trim()
            : null)
        : (current.extraContactRelation ?? null),
    extraPhone:
      'extraPhone' in body
        ? (typeof body.extraPhone === 'string' && body.extraPhone.trim() ? body.extraPhone.trim() : null)
        : current.extraPhone,
    fullName: typeof body.fullName === 'string' ? body.fullName.trim() : current.fullName,
    dni: typeof body.dni === 'string' ? body.dni.trim() : current.dni,
    documentType: body.documentType ?? current.documentType,
    medicalIndication: body.medicalIndication ?? current.medicalIndication,
    observationText: body.observationText ?? current.observationText,
    followUp: body.followUp ?? current.followUp,
    examResults,
    examsTaken: Object.keys(examResults).length > 0 ? Object.keys(examResults) : current.examsTaken,
    screeningResult: computedGlobal,
    appliesSepa: eligible,
    sepaStatus,
    updatedAt: new Date().toISOString(),
  };

  if (!['DNI', 'CE', 'CPP'].includes(updated.documentType ?? 'DNI'))
    return res.status(400).json({ error: 'DOCUMENT_TYPE' });
  if (
    current.dni !== updated.dni ||
    current.fullName !== updated.fullName ||
    (current.documentType ?? 'DNI') !== (updated.documentType ?? 'DNI')
  )
    invalidate(updated);
  if (body.consentStatus === 'REFUSED') {
    updated.consentStatus = 'REFUSED';
    invalidate(updated);
  }
  trackWebEdit(current, updated, (req as any).authUser?.sub ?? null);
  store.records[idx] = updated;
  saveStore();
  return res.json({ ...updated, signatureBase64: null, audioBase64: null });
}

export function importBeneficiarios(req: Request, res: Response) {
  const { campaignId, rows } = req.body as {
    campaignId: string;
    rows: {
      documento_identidad?: string;
      nombres: string;
      telefono?: string;
      contacto_secundario?: string;
      tipo_contacto_secundario?: string;
      telefono_secundario?: string;
      resultado?: 'Sospecha' | 'Positivo' | 'Negativo';
      seguimiento?: 'Sí' | 'No';
      consentimiento?: 'Sí' | 'No';
    }[];
  };

  if (!campaignId || !Array.isArray(rows)) {
    return res.status(400).json({ error: 'INVALID_IMPORT_PAYLOAD' });
  }

  const campana = store.campanas.find((c) => c.id === campaignId);
  if (!campana) return res.status(404).json({ error: 'CAMPAIGN_NOT_FOUND' });
  const defaultExams = campana ? Object.values(campana.screenings).flat() : [];

  const created: UnifiedBeneficiaryRecord[] = [];

  for (const row of rows) {
    if (!row.nombres || !String(row.nombres).trim()) continue;
    const mapRes: Record<string, 'SUSPECTED' | 'POSITIVE' | 'NEGATIVE'> = {
      Sospecha: 'SUSPECTED',
      Positivo: 'POSITIVE',
      Negativo: 'NEGATIVE',
    };
    const screeningResult = row.resultado ? (mapRes[row.resultado] ?? 'NEGATIVE') : null;
    const eligible = screeningResult === 'SUSPECTED' || screeningResult === 'POSITIVE';

    const examResults: Record<string, 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE'> = {};
    if (screeningResult && defaultExams.length > 0) {
      examResults[defaultExams[0]] = screeningResult;
    }

    const rec: UnifiedBeneficiaryRecord = {
      clientId: `imp-${crypto.randomUUID()}`,
      campaignId,
      workdayId: 'wd-import',
      form: campana?.form || 'ADULT',
      dni: String(row.documento_identidad || '').trim(),
      fullName: String(row.nombres).trim(),
      phone: String(row.telefono || '').trim(),
      sex: null,
      age: null,
      weightKg: null,
      heightCm: null,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: row.contacto_secundario ? String(row.contacto_secundario).trim() : null,
      extraContactRelation: row.tipo_contacto_secundario ? String(row.tipo_contacto_secundario).trim() : null,
      extraPhone: row.telefono_secundario ? String(row.telefono_secundario).trim() : null,
      priorSymptoms: null,
      testTaken: Boolean(screeningResult),
      screeningResult,
      medicalIndication: null,
      followUp: row.seguimiento === 'Sí' || eligible,
      appliesSepa: eligible,
      examsTaken: Object.keys(examResults),
      examResults,
      observationText: 'Importado desde plantilla Excel',
      surveyAnswers: {},
      consentStatus: row.consentimiento === 'No' ? 'REFUSED' : 'PENDING',
      consentTemplateId: null,
      consentTemplateVersion: null,
      consentSignerName: null,
      consentSignerRole: null,
      consentDecidedAt: null,
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: eligible ? 'PENDING_SEND' : 'NOT_ELIGIBLE',
      origen: 'IMPORTACION_EXCEL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingIdx = store.records.findIndex((r) => r.campaignId === campaignId && r.dni === rec.dni);
    if (existingIdx >= 0) {
      // Una segunda importación nunca sustituye la evidencia ni el historial de una ficha.
      continue;
    } else {
      store.records.push(rec);
    }
    created.push(rec);
  }

  saveStore();
  return res.json({ importedCount: created.length, records: created });
}

export function uploadConsent(req: Request, res: Response) {
  const index = store.records.findIndex((r) => r.clientId === req.params.clientId);
  if (index < 0) return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  const r = { ...store.records[index] };
  const { templateId, version, signer, signedAt, signatureBase64 } = req.body;
  if (typeof signer !== 'string' || typeof signedAt !== 'string')
    return res.status(400).json({ error: 'INVALID_CONSENT' });
  r.consentTemplateId = templateId;
  r.consentTemplateVersion = version;
  r.consentSignerRole = r.form === 'CHILD' ? 'GUARDIAN' : 'SELF';
  r.consentSignerName = signer.trim();
  r.consentDecidedAt = signedAt;
  delete r.evidenceId;
  if (!attach(r, signatureBase64, store.consentTemplates))
    return res.status(422).json({ error: 'INVALID_CONSENT' });
  store.records[index] = r;
  saveStore();
  return res.json({ evidenceId: r.evidenceId });
}

/**
 * PATCH /beneficiarios/:clientId/test-grupal — puntaje pre y post del test grupal impreso
 * (0 a 20). Lo carga la sede desde la ficha o desde la tabla de la campaña.
 */
export function updateTestGrupal(req: Request, res: Response) {
  const idx = store.records.findIndex((r) => r.clientId === req.params.clientId);
  if (idx < 0) return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  const current = store.records[idx];
  if (!store.campanas.find((c) => c.id === current.campaignId)?.encuestaGrupal)
    return res.status(409).json({ error: 'NO_GROUP_TEST' });
  const groupTest = limpiarTestGrupal(req.body);
  if (groupTest === undefined) return res.status(400).json({ error: 'INVALID_GROUP_TEST' });
  const updated: UnifiedBeneficiaryRecord = { ...current, groupTest, updatedAt: new Date().toISOString() };
  trackWebEdit(current, updated, (req as any).authUser?.sub ?? null);
  store.records[idx] = updated;
  saveStore();
  return res.json({ clientId: updated.clientId, groupTest: updated.groupTest });
}
