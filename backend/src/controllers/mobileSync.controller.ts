import { Request, Response } from 'express';
import {
  CampaignDto,
  RecordDto,
  RecordStatusDto,
  SyncResponseDto,
  WorkdayDto,
} from '../../../shared/mobile-dtos';
import { UnifiedBeneficiaryRecord } from '../seed-data';
import { saveStore, store } from '../repositories/store.repository';
import { projectToMobileCampaignDto } from '../services/campana.service';

export function mobileSyncPull(_req: Request, res: Response) {
  const activeMobileCampaigns: CampaignDto[] = store.campanas
    .filter((c) => c.visibleApp && c.estado === 'Activa')
    .map(projectToMobileCampaignDto);

  const activeCancerTypes = store.cancerTypes
    .filter((ct) => ct.activo)
    .map(({ id, name, color, exams }) => ({ id, name, color, exams }));

  const activeSurveys = store.surveys
    .filter((s) => s.activo)
    .map(({ id, name, questions }) => ({ id, name, questions }));

  const recordStatuses: RecordStatusDto[] = store.records
    .filter(
      (r) =>
        r.sepaStatus === 'SENT' ||
        r.sepaStatus === 'ENROLLED' ||
        r.sepaStatus === 'REJECTED' ||
        Boolean(r.transcription)
    )
    .map((r) => ({
      clientId: r.clientId,
      sepaStatus:
        r.sepaStatus === 'SENT' || r.sepaStatus === 'ENROLLED' || r.sepaStatus === 'REJECTED'
          ? r.sepaStatus
          : null,
      transcription: r.transcription,
    }));

  const response: SyncResponseDto = {
    serverTime: new Date().toISOString(),
    campaigns: activeMobileCampaigns,
    cancerTypes: activeCancerTypes,
    surveys: activeSurveys,
    consentTemplates: store.consentTemplates,
    recordStatuses,
  };

  return res.json(response);
}

export function mobilePutWorkday(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const dto = req.body as WorkdayDto;
  const payload: WorkdayDto = {
    clientId: dto.clientId || clientId,
    deviceId: dto.deviceId || 'android-device',
    openedAt: dto.openedAt || new Date().toISOString(),
    closedAt: dto.closedAt ?? null,
  };

  const idx = store.workdays.findIndex((w) => w.clientId === payload.clientId);
  if (idx >= 0) {
    store.workdays[idx] = payload;
  } else {
    store.workdays.push(payload);
  }
  saveStore();
  return res.json({ status: 'SYNCED', workday: payload });
}

export function mobilePutRecord(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const dto = req.body as RecordDto;

  const existing = store.records.find((r) => r.clientId === (dto.clientId || clientId));
  const examResults: Record<string, 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE'> =
    existing?.examResults || {};

  if (dto.examsTaken && dto.examsTaken.length > 0 && dto.screeningResult) {
    for (const examId of dto.examsTaken) {
      if (!examResults[examId]) {
        examResults[examId] = dto.screeningResult;
      }
    }
  }

  const eligibleForSepa =
    dto.appliesSepa ||
    dto.screeningResult === 'SUSPECTED' ||
    dto.screeningResult === 'POSITIVE';

  const sepaStatus = existing?.sepaStatus
    ? existing.sepaStatus
    : eligibleForSepa
    ? 'PENDING_SEND'
    : 'NOT_ELIGIBLE';

  const unified: UnifiedBeneficiaryRecord = {
    clientId: dto.clientId || clientId,
    campaignId: dto.campaignId,
    workdayId: dto.workdayId || 'wd-mobile',
    form: dto.form || 'ADULT',
    dni: dto.dni,
    fullName: dto.fullName,
    phone: dto.phone || '',
    sex: dto.sex ?? null,
    age: dto.age ?? null,
    weightKg: dto.weightKg ?? null,
    heightCm: dto.heightCm ?? null,
    insurance: dto.insurance ?? null,
    guardianName: dto.guardianName ?? null,
    extraContactName: dto.extraContactName ?? null,
    extraPhone: dto.extraPhone ?? null,
    priorSymptoms: dto.priorSymptoms ?? null,
    testTaken: dto.testTaken ?? null,
    screeningResult: dto.screeningResult ?? null,
    medicalIndication: dto.medicalIndication ?? null,
    followUp: Boolean(dto.followUp || eligibleForSepa),
    appliesSepa: Boolean(eligibleForSepa),
    examsTaken: dto.examsTaken || [],
    examResults,
    observationText: dto.observationText ?? null,
    surveyAnswers: dto.surveyAnswers || {},
    consentStatus: dto.consentStatus || 'SIGNED',
    consentTemplateId: dto.consentTemplateId ?? 'CONSENT-ADULT',
    consentTemplateVersion: dto.consentTemplateVersion ?? '2026.1',
    consentSignerName: dto.consentSignerName ?? dto.fullName,
    consentSignerRole: dto.consentSignerRole ?? (dto.form === 'CHILD' ? 'GUARDIAN' : 'SELF'),
    consentDecidedAt: dto.consentDecidedAt ?? new Date().toISOString(),
    signatureBase64: existing?.signatureBase64 ?? null,
    audioBase64: existing?.audioBase64 ?? null,
    audioDurationMs: existing?.audioDurationMs ?? null,
    transcription: existing?.transcription ?? null,
    sepaStatus,
    origen: 'APP_MOVIL',
    createdAt: dto.createdAt || existing?.createdAt || new Date().toISOString(),
    updatedAt: dto.updatedAt || new Date().toISOString(),
  };

  const idx = store.records.findIndex((r) => r.clientId === unified.clientId);
  if (idx >= 0) {
    store.records[idx] = unified;
  } else {
    store.records.unshift(unified);
  }
  saveStore();
  return res.json({ status: 'SYNCED', clientId: unified.clientId, sepaStatus: unified.sepaStatus });
}

export function mobilePutSignature(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const record = store.records.find((r) => r.clientId === clientId);
  if (!record) {
    return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  }

  if (Buffer.isBuffer(req.body)) {
    record.signatureBase64 = `data:image/png;base64,${req.body.toString('base64')}`;
  } else if (typeof req.body?.signatureBase64 === 'string') {
    record.signatureBase64 = req.body.signatureBase64;
  }
  record.consentStatus = 'SIGNED';
  record.updatedAt = new Date().toISOString();
  saveStore();
  return res.json({ status: 'UPLOADED', clientId });
}

export function mobilePutAudio(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const durationMs = Number(req.query.durationMs || req.body?.durationMs || 5000);
  const record = store.records.find((r) => r.clientId === clientId);
  if (!record) {
    return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  }

  if (Buffer.isBuffer(req.body)) {
    record.audioBase64 = req.body.toString('base64');
  }
  record.audioDurationMs = durationMs;
  record.transcription =
    record.transcription ||
    `[Transcripción automática] Audio de ${Math.round(durationMs / 1000)}s recibido para ${record.fullName} (DNI ${record.dni}).`;
  record.updatedAt = new Date().toISOString();
  saveStore();

  return res.json({
    status: 'UPLOADED',
    clientId,
    transcription: record.transcription,
  });
}

export function mobileSepaReferral(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const record = store.records.find((r) => r.clientId === clientId);
  if (!record) {
    return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  }
  record.sepaStatus = 'SENT';
  record.appliesSepa = true;
  record.followUp = true;
  record.updatedAt = new Date().toISOString();
  saveStore();
  return res.json({ status: 'SENT', clientId, sepaStatus: record.sepaStatus });
}
