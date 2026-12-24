import { projection } from '../sepa/report';
import { attach, eligible, invalidate, sameConsent } from '../services/evidence';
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
import {
  MAX_GRUPAL,
  aIndividualSurveyDto,
  aSurveyDto,
  limpiarIds,
  limpiarTestGrupal,
} from '../services/encuestas.service';
import { alertaAcceso, campanasConAcceso, puedeEscribir, ventanaIso } from '../services/acceso.service';
import {
  PatchError,
  SECTIONS,
  applySection,
  bump,
  cleanResults,
  derive,
  sentFinding,
  stampOrigins,
  toParticipant,
  trackFullSave,
} from '../services/mobile-records.service';
import type {
  ParticipantsResponseDto,
  RecordPatchDto,
  RecordSectionType,
} from '../../../shared/mobile-dtos';

const actorOf = (req: Request) => ((req as any).authUser?.sub as string | undefined) ?? null;

const userOf = (req: Request) => {
  const id = actorOf(req);
  return id ? store.usuarios.find((u) => u.id === id) : undefined;
};

/**
 * Campañas que el promotor ve ahora: publicadas, en su equipo y con su ventana abierta.
 * Sin sesión (modo demo sin base de datos) ve todas las publicadas.
 */
function campaignsFor(req: Request) {
  const user = userOf(req);
  if (!actorOf(req))
    return store.campanas
      .filter((c) => c.visibleApp && c.estado === 'Activa')
      .map((campana) => ({ campana, ventana: { desde: null, hasta: null } }));
  return user ? campanasConAcceso(store.campanas, user) : [];
}
const mobileCampaignIds = (req: Request) => new Set(campaignsFor(req).map((x) => x.campana.id));

/** Puede subir fichas de la campaña aunque su ventana ya haya cerrado. */
const canWrite = (req: Request, campaignId: string) => {
  const c = store.campanas.find((x) => x.id === campaignId);
  return !actorOf(req) ? !!c : puedeEscribir(c, userOf(req));
};

export async function mobileSyncPull(req: Request, res: Response) {
  const user = userOf(req);
  const puedeVerCodigo = user?.rol === 'Coordinador' || user?.rol === 'Administrador';
  const visibles = campaignsFor(req);
  const activeMobileCampaigns: CampaignDto[] = visibles.map(({ campana, ventana }) => ({
    ...projectToMobileCampaignDto(campana),
    access: ventanaIso(ventana),
    individualSurvey: aIndividualSurveyDto(campana.encuestaIndividual),
    groupTest: campana.encuestaGrupal ? { maxScore: MAX_GRUPAL } : null,
    ...(puedeVerCodigo && campana.codigoAcceso ? { accessCode: campana.codigoAcceso } : {}),
  }));

  const activeCancerTypes = store.cancerTypes
    .filter((ct) => ct.activo)
    .map(({ id, name, color, exams }) => ({ id, name, color, exams }));

  // La app anterior al generador lee las encuestas aquí, sin puntajes.
  const activeSurveys = visibles.flatMap(({ campana }) =>
    campana.encuestaIndividual ? [aSurveyDto(campana.encuestaIndividual)] : [],
  );

  const recordStatuses: RecordStatusDto[] = (await projection())
    .filter(
      (r) =>
        r.sepaStatus === 'SENT' ||
        r.sepaStatus === 'ENROLLED' ||
        r.sepaStatus === 'REJECTED' ||
        Boolean(r.transcription),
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

export async function mobilePutRecord(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const dto = req.body as RecordDto;

  const existing = store.records.find((r) => r.clientId === (dto.clientId || clientId));
  let examResults: Record<string, 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE'> = {
    ...existing?.examResults,
  };
  const refs = existing
    ? ((await projection()).find((r) => r.clientId === existing.clientId)?.referrals ?? [])
    : [];

  if (dto.examResults && typeof dto.examResults === 'object') {
    // v2: resultado por prueba. Se conservan los que cargó la sede y la app no conoce,
    // y nunca se rebaja un hallazgo ya enviado a SEPA.
    const incoming = cleanResults(dto.examResults);
    for (const [exam, value] of Object.entries(examResults)) {
      const fromHq = existing?.examResultOrigins?.[exam] === 'HQ' && !(exam in dto.examResults);
      const sent = (value === 'POSITIVE' || value === 'SUSPECTED') && sentFinding(refs, exam);
      if (fromHq || (sent && incoming[exam] !== 'POSITIVE' && incoming[exam] !== 'SUSPECTED'))
        incoming[exam] = value;
    }
    examResults = incoming;
  } else if (dto.examsTaken && dto.examsTaken.length > 0 && dto.screeningResult) {
    for (const examId of dto.examsTaken) {
      if (!examResults[examId]) {
        examResults[examId] = dto.screeningResult;
      }
    }
  }

  if (
    (dto.clientId && dto.clientId !== clientId) ||
    typeof dto.dni !== 'string' ||
    typeof dto.fullName !== 'string' ||
    typeof dto.phone !== 'string' ||
    !dto.fullName.trim() ||
    !Array.isArray(dto.examsTaken) ||
    (existing && existing.origen !== 'APP_MOVIL') ||
    !store.campanas.some((c) => c.id === dto.campaignId) ||
    (dto.documentType !== undefined && !['DNI', 'CE', 'CPP'].includes(dto.documentType)) ||
    (existing &&
      (existing.dni !== dto.dni ||
        existing.campaignId !== dto.campaignId ||
        (existing.documentType ?? 'DNI') !== (dto.documentType ?? existing.documentType ?? 'DNI')))
  ) {
    return res.status(400).json({ error: 'INVALID_RECORD' });
  }
  if (!canWrite(req, dto.campaignId)) return res.status(403).json({ error: 'CAMPAIGN_NOT_IN_APP' });
  const values = Object.values(examResults);
  const result = values.includes('POSITIVE')
    ? 'POSITIVE'
    : values.includes('SUSPECTED')
      ? 'SUSPECTED'
      : values.length
        ? 'NEGATIVE'
        : dto.screeningResult;
  const eligibleForSepa = eligible(result);
  const sepaStatus =
    existing && ['SENT', 'ENROLLED', 'REJECTED'].includes(existing.sepaStatus)
      ? existing.sepaStatus
      : eligibleForSepa
        ? 'PENDING_SEND'
        : 'NOT_ELIGIBLE';

  const unified: UnifiedBeneficiaryRecord = {
    ...(existing ?? {}),
    documentType: dto.documentType ?? existing?.documentType ?? 'DNI',
    activityId: dto.activityId !== undefined ? dto.activityId : (existing?.activityId ?? null),
    guardianRelationship:
      dto.guardianRelationship !== undefined
        ? dto.guardianRelationship
        : (existing?.guardianRelationship ?? null),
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
    extraContactRelation:
      dto.extraContactRelation !== undefined
        ? dto.extraContactRelation
        : (existing?.extraContactRelation ?? null),
    extraPhone: dto.extraPhone ?? null,
    priorSymptoms: dto.priorSymptoms ?? null,
    testTaken: dto.testTaken ?? null,
    screeningResult: result ?? null,
    medicalIndication: dto.medicalIndication ?? null,
    followUp: Boolean(dto.followUp || eligibleForSepa),
    appliesSepa: Boolean(eligibleForSepa),
    examsTaken: dto.examsTaken || [],
    examResults,
    observationText: dto.observationText ?? null,
    surveyAnswers: dto.surveyAnswers || {},
    surveyQuestionIds:
      dto.surveyQuestionIds !== undefined ? limpiarIds(dto.surveyQuestionIds) : (existing?.surveyQuestionIds ?? null),
    groupTest:
      dto.groupTest !== undefined
        ? (limpiarTestGrupal(dto.groupTest) ?? existing?.groupTest ?? null)
        : (existing?.groupTest ?? null),
    consentStatus: dto.consentStatus === 'REFUSED' ? 'REFUSED' : 'PENDING',
    consentTemplateId: dto.consentTemplateId ?? null,
    consentTemplateVersion: dto.consentTemplateVersion ?? null,
    consentSignerName: dto.consentSignerName ?? null,
    consentSignerRole: dto.consentSignerRole ?? null,
    consentDecidedAt: dto.consentDecidedAt ?? null,
    signatureBase64: null,
    audioBase64: existing?.audioBase64 ?? null,
    audioDurationMs: existing?.audioDurationMs ?? null,
    transcription: existing?.transcription ?? null,
    sepaStatus,
    origen: 'APP_MOVIL',
    createdAt: dto.createdAt || existing?.createdAt || new Date().toISOString(),
    updatedAt: dto.updatedAt || new Date().toISOString(),
  };

  // La sede ve las fichas hechas fuera de la ventana del promotor o con el reloj adelantado.
  const author = userOf(req);
  const campaign = store.campanas.find((c) => c.id === unified.campaignId);
  if (!existing && author && campaign) unified.accessFlag = alertaAcceso(campaign, author, unified.createdAt);
  delete unified.evidenceId;
  stampOrigins(unified, existing?.examResults ?? {}, 'FIELD');
  trackFullSave(existing, unified, actorOf(req));
  if (existing?.evidenceId && sameConsent(existing, unified) && dto.consentStatus === 'SIGNED') {
    unified.evidenceId = existing.evidenceId;
    unified.signatureBase64 = existing.signatureBase64;
    unified.consentStatus = 'SIGNED';
  } else invalidate(unified);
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
  if (!canWrite(req, record.campaignId)) return res.status(403).json({ error: 'CAMPAIGN_NOT_IN_APP' });

  if (
    !attach(
      record,
      Buffer.isBuffer(req.body) ? req.body : req.body?.signatureBase64,
      store.consentTemplates,
    )
  ) {
    return res.status(422).json({ error: 'INVALID_CONSENT' });
  }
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
  if (!canWrite(req, record.campaignId)) return res.status(403).json({ error: 'CAMPAIGN_NOT_IN_APP' });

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

export async function mobileSepaReferral(req: Request, res: Response) {
  const clientId = req.params.clientId;
  const record = store.records.find((r) => r.clientId === clientId);
  if (!record) {
    return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  }
  if (!canWrite(req, record.campaignId)) return res.status(403).json({ error: 'CAMPAIGN_NOT_IN_APP' });
  if (!eligible(record.screeningResult) || !record.evidenceId) {
    return res.status(422).json({ error: 'NOT_READY' });
  }
  // El promotor solicita revisión. La sede confirma el envío.
  const status = (await projection()).find((r) => r.clientId === clientId)!;
  if (status.delivery === 'ACCEPTED')
    return res.json({ status: 'SENT', clientId, sepaStatus: status.sepaStatus });
  return res.status(202).json({ status: 'PENDING_REVIEW', clientId, sepaStatus: null });
}

/** GET /api/mobile/participants — padrón de las campañas publicadas, sin firmas ni audios. */
export async function mobileParticipants(req: Request, res: Response) {
  const ids = mobileCampaignIds(req);
  const wanted =
    typeof req.query.campaignIds === 'string' && req.query.campaignIds
      ? new Set(req.query.campaignIds.split(','))
      : null;
  const since = typeof req.query.since === 'string' ? Date.parse(req.query.since) : NaN;
  const rows = (await projection()).filter(
    (r) => ids.has(r.campaignId) && (!wanted || wanted.has(r.campaignId)),
  );
  const response: ParticipantsResponseDto = {
    serverTime: new Date().toISOString(),
    // `since` filtra solo por cambios de la ficha; el estado SEPA puede cambiar sin tocarla,
    // por eso la app pide el padrón completo al menos una vez al día.
    participants: rows
      .filter((r) => !Number.isFinite(since) || Date.parse(r.updatedAt) >= since || r.referrals.length)
      .map((r) => toParticipant(r as any)),
  };
  return res.json(response);
}

/** PATCH /api/mobile/records/:clientId — edita una sola sección, con control de versión. */
export async function mobilePatchRecord(req: Request, res: Response) {
  const body = req.body as RecordPatchDto;
  const section = body?.section as RecordSectionType;
  if (!section || !(section in SECTIONS) || typeof body.baseVersion !== 'number' || !body.values)
    return res.status(400).json({ error: 'INVALID_PATCH' });
  const idx = store.records.findIndex((r) => r.clientId === req.params.clientId);
  if (idx < 0) return res.status(404).json({ error: 'RECORD_NOT_FOUND' });
  const current = store.records[idx];
  if (!canWrite(req, current.campaignId)) return res.status(403).json({ error: 'CAMPAIGN_NOT_IN_APP' });
  const row = (await projection()).find((r) => r.clientId === current.clientId)!;
  const version = current.sectionVersions?.[section] ?? 0;
  if (body.baseVersion !== version)
    return res.status(409).json({ error: 'SECTION_CONFLICT', section, current: toParticipant(row as any) });
  try {
    const next = applySection(current, section, body.values, row.referrals);
    bump(next, [section]);
    next.updatedBy = actorOf(req);
    next.updatedAt = new Date().toISOString();
    if (section !== 'exams') derive(next, current);
    store.records[idx] = next;
    saveStore();
    const updated = (await projection()).find((r) => r.clientId === next.clientId)!;
    return res.json(toParticipant(updated as any));
  } catch (e) {
    if (e instanceof PatchError) return res.status(e.status).json({ error: e.code, ...e.detail });
    throw e;
  }
}
