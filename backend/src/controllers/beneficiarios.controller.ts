import { Request, Response } from 'express';
import crypto from 'crypto';
import { UnifiedBeneficiaryRecord } from '../seed-data';
import { saveStore, store } from '../repositories/store.repository';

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
  let sepaStatus = body.sepaStatus ?? current.sepaStatus;
  if (eligible && sepaStatus === 'NOT_ELIGIBLE') {
    sepaStatus = 'PENDING_SEND';
  } else if (!eligible && sepaStatus === 'PENDING_SEND') {
    sepaStatus = 'NOT_ELIGIBLE';
  }

  const updated: UnifiedBeneficiaryRecord = {
    ...current,
    ...body,
    examResults,
    examsTaken: Object.keys(examResults).length > 0 ? Object.keys(examResults) : current.examsTaken,
    screeningResult: computedGlobal,
    appliesSepa: eligible,
    sepaStatus,
    updatedAt: new Date().toISOString(),
  };

  store.records[idx] = updated;
  saveStore();
  return res.json(updated);
}

export function importBeneficiarios(req: Request, res: Response) {
  const { campaignId, rows } = req.body as {
    campaignId: string;
    rows: {
      documento_identidad: string;
      nombres: string;
      telefono?: string;
      resultado?: 'Sospecha' | 'Positivo' | 'Negativo';
      seguimiento?: 'Sí' | 'No';
      consentimiento?: 'Sí' | 'No';
    }[];
  };

  if (!campaignId || !Array.isArray(rows)) {
    return res.status(400).json({ error: 'INVALID_IMPORT_PAYLOAD' });
  }

  const campana = store.campanas.find((c) => c.id === campaignId);
  const defaultExams = campana ? Object.values(campana.screenings).flat() : [];

  const created: UnifiedBeneficiaryRecord[] = [];

  for (const row of rows) {
    if (!row.documento_identidad || !row.nombres) continue;
    const mapRes: Record<string, 'SUSPECTED' | 'POSITIVE' | 'NEGATIVE'> = {
      Sospecha: 'SUSPECTED',
      Positivo: 'POSITIVE',
      Negativo: 'NEGATIVE',
    };
    const screeningResult = row.resultado ? mapRes[row.resultado] ?? 'NEGATIVE' : null;
    const eligible = screeningResult === 'SUSPECTED' || screeningResult === 'POSITIVE';

    const examResults: Record<string, 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE'> = {};
    if (screeningResult && defaultExams.length > 0) {
      examResults[defaultExams[0]] = screeningResult;
    }

    const rec: UnifiedBeneficiaryRecord = {
      clientId: `imp-${crypto.randomUUID().slice(0, 8)}`,
      campaignId,
      workdayId: 'wd-import',
      form: campana?.form || 'ADULT',
      dni: String(row.documento_identidad).trim(),
      fullName: String(row.nombres).trim(),
      phone: String(row.telefono || '').trim(),
      sex: null,
      age: null,
      weightKg: null,
      heightCm: null,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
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
      consentStatus: row.consentimiento === 'No' ? 'REFUSED' : 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: String(row.nombres).trim(),
      consentSignerRole: 'SELF',
      consentDecidedAt: new Date().toISOString(),
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: eligible ? 'PENDING_SEND' : 'NOT_ELIGIBLE',
      origen: 'IMPORTACION_EXCEL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingIdx = store.records.findIndex(
      (r) => r.campaignId === campaignId && r.dni === rec.dni
    );
    if (existingIdx >= 0) {
      store.records[existingIdx] = {
        ...store.records[existingIdx],
        ...rec,
        clientId: store.records[existingIdx].clientId,
      };
    } else {
      store.records.push(rec);
    }
    created.push(rec);
  }

  saveStore();
  return res.json({ importedCount: created.length, records: created });
}

export function derivarSepa(req: Request, res: Response) {
  const { clientIds, targetStatus } = req.body as {
    clientIds: string[];
    targetStatus?: 'SENT' | 'ENROLLED';
  };
  if (!Array.isArray(clientIds)) {
    return res.status(400).json({ error: 'CLIENT_IDS_REQUIRED' });
  }
  const statusToApply = targetStatus || 'SENT';
  let updatedCount = 0;

  for (const r of store.records) {
    if (clientIds.includes(r.clientId)) {
      r.sepaStatus = statusToApply;
      r.updatedAt = new Date().toISOString();
      updatedCount++;
    }
  }
  saveStore();
  return res.json({ updatedCount, status: statusToApply });
}
