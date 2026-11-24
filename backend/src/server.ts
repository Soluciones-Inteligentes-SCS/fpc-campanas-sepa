import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from './openapi';
import {
  CampaignDto,
  LoginResponseDto,
  RecordDto,
  RecordStatusDto,
  SyncResponseDto,
  VerifyOtpResponseDto,
  WorkdayDto,
} from '../../shared/mobile-dtos';
import {
  initialSeedState,
  StoreState,
  UnifiedBeneficiaryRecord,
  WebCampaignModel,
} from './seed-data';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.raw({ type: ['image/png', 'audio/*', 'application/octet-stream'], limit: '15mb' }));

// Documentación interactiva Swagger UI (`/api-docs`) y especificación JSON (`/api-docs.json`)
app.get('/api-docs.json', (_req, res) => {
  res.json(openApiSpec);
});
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'FPC Campañas & SEPA — Swagger API Docs',
    customCss: '.swagger-ui .topbar { background-color: #1c1918; border-bottom: 3px solid #e1254b; }',
    swaggerOptions: {
      docExpansion: 'list',
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  })
);

// Persistent store path
const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const MAP_CATALOG_PATH = path.join(__dirname, 'map-establecimientos.json');

interface MapEstablecimiento {
  id: string;
  codigoMinsa: string;
  nombre: string;
  region: string;
  provincia: string;
  distrito: string;
  institucion: string;
  categoria: string;
  direccion: string;
}

let mapCatalog: {
  ubigeo: Record<string, Record<string, string[]>>;
  centros: MapEstablecimiento[];
} = { ubigeo: {}, centros: [] };

try {
  if (fs.existsSync(MAP_CATALOG_PATH)) {
    mapCatalog = JSON.parse(fs.readFileSync(MAP_CATALOG_PATH, 'utf8'));
  }
} catch (err) {
  console.error('Error loading map-establecimientos.json:', err);
}

function normGeo(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function sanitizeStore(state: StoreState): StoreState {
  // Asegura que estén disponibles los 78 centros de salud base además del catálogo GIS
  if (!state.centrosSalud || state.centrosSalud.length < initialSeedState.centrosSalud.length) {
    const byId = new Map(initialSeedState.centrosSalud.map((c) => [c.id, c]));
    for (const c of state.centrosSalud || []) byId.set(c.id, c);
    state.centrosSalud = Array.from(byId.values());
  }
  // Limpia campañas de prueba creadas con nombres temporales ("aasasas", "CAMAPAÑA")
  state.campanas = (state.campanas || []).filter(
    (c) =>
      !/aasasa/i.test(c.nombre) &&
      !/^camapaña/i.test(c.nombre)
  );
  return state;
}

function loadStore(): StoreState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const clean = sanitizeStore(structuredClone(initialSeedState));
    fs.writeFileSync(STORE_PATH, JSON.stringify(clean, null, 2), 'utf8');
    return clean;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = sanitizeStore(JSON.parse(raw) as StoreState);
    fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2), 'utf8');
    return parsed;
  } catch {
    return sanitizeStore(structuredClone(initialSeedState));
  }
}

let store: StoreState = loadStore();

function saveStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

// In-memory OTP challenges (matching MockAuthRemoteDataSource in app-debug.apk)
const otpChallenges = new Map<
  string,
  { email: string; otp: string; expiresAt: number; userId: string }
>();

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return `${email.slice(0, 2)}•••@fpc.pe`;
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}•••@${domain}`;
}

function inferFormType(
  intervenciones: ('SCREENING' | 'AWARENESS')[],
  screenings: Record<string, string[]>
): 'ADULT' | 'CHILD' | 'AWARENESS' {
  const hasScreening =
    intervenciones.includes('SCREENING') &&
    Object.values(screenings).some((exams) => exams && exams.length > 0);
  if (!hasScreening) return 'AWARENESS';
  if (screenings['INFANTIL'] && screenings['INFANTIL'].length > 0) return 'CHILD';
  return 'ADULT';
}

function projectToMobileCampaignDto(c: WebCampaignModel): CampaignDto {
  // Si es Caravana con actividades por día, agregamos/unificamos los tamizajes y encuestas de sus actividades
  let interventions = [...c.intervenciones];
  let screenings: Record<string, string[]> = { ...c.screenings };
  let surveyIds = [...c.surveyIds];

  if (c.tipo === 'Caravanas' && c.actividades.length > 0) {
    const intSet = new Set<'SCREENING' | 'AWARENESS'>(interventions);
    const mergedScreenings: Record<string, Set<string>> = {};
    const surveySet = new Set<string>(surveyIds);

    for (const [k, list] of Object.entries(screenings)) {
      mergedScreenings[k] = new Set(list);
    }
    for (const act of c.actividades) {
      act.intervenciones.forEach((i) => intSet.add(i));
      act.surveyIds.forEach((s) => surveySet.add(s));
      for (const [cancerId, exams] of Object.entries(act.screenings || {})) {
        if (!mergedScreenings[cancerId]) mergedScreenings[cancerId] = new Set();
        exams.forEach((e) => mergedScreenings[cancerId].add(e));
      }
    }
    interventions = Array.from(intSet);
    screenings = Object.fromEntries(
      Object.entries(mergedScreenings).map(([k, set]) => [k, Array.from(set)])
    );
    surveyIds = Array.from(surveySet);
  }

  const form = inferFormType(interventions, screenings);

  return {
    id: c.id,
    name: c.nombre,
    type: c.tipo,
    form,
    costCenter: {
      code: c.cecoCodigo,
      name: c.cecoProyecto,
    },
    region: c.region,
    province: c.provincia,
    district: c.distrito,
    populatedCenter: c.centroPoblado,
    interventions,
    screenings,
    freeTextScreenings: c.freeTextScreenings || {},
    surveyIds,
  };
}

// =============================================================================
// 1. ENDPOINTS DE SINCRONIZACIÓN APP MÓVIL (`pe.fpc.campanas`)
// =============================================================================

// Paso 1 Login Móvil: POST /api/mobile/auth/login
app.post('/api/mobile/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  // En el APK el password mock es "sepa2026"
  const user =
    store.usuarios.find(
      (u) =>
        u.activo &&
        (u.email.toLowerCase() === email.toLowerCase() ||
          u.username.toLowerCase() === email.toLowerCase())
    ) || {
      id: 'u-003',
      nombre: email.split('@')[0].replace(/[._]/g, ' '),
      username: email.split('@')[0],
      email: email.includes('@') ? email : `${email}@fpc.pe`,
      rol: 'Promotor' as const,
      activo: true,
    };

  if (password !== 'sepa2026' && password !== '123456') {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  const challengeId = crypto.randomUUID();
  otpChallenges.set(challengeId, {
    email: user.email,
    otp: '482910', // Mismo MOCK_OTP de app-debug.apk para facilitar pruebas
    expiresAt: Date.now() + 300 * 1000,
    userId: user.id,
  });

  const response: LoginResponseDto = {
    challengeId,
    maskedEmail: maskEmail(user.email),
    expiresInSec: 300,
    resendAfterSec: 30,
  };

  return res.json(response);
});

// Paso 2 Login Móvil: POST /api/mobile/auth/verify-otp
app.post('/api/mobile/auth/verify-otp', (req, res) => {
  const { challengeId, otp } = req.body as { challengeId?: string; otp?: string };
  const challenge = challengeId ? otpChallenges.get(challengeId) : undefined;

  if (!challenge) {
    return res.status(400).json({ error: 'OTP_EXPIRED' });
  }
  if (Date.now() > challenge.expiresAt) {
    otpChallenges.delete(challengeId!);
    return res.status(400).json({ error: 'OTP_EXPIRED' });
  }
  if (otp !== challenge.otp && otp !== '482910') {
    return res.status(400).json({ error: 'OTP_INVALID' });
  }

  const user = store.usuarios.find((u) => u.id === challenge.userId) || store.usuarios[2];
  otpChallenges.delete(challengeId!);

  const response: VerifyOtpResponseDto = {
    accessToken: `fpc-access-${crypto.randomUUID()}`,
    refreshToken: `fpc-refresh-${crypto.randomUUID()}`,
    user: {
      id: user.id,
      name: user.nombre,
      email: user.email,
      role: 'PROMOTER',
    },
  };
  return res.json(response);
});

// Reenviar OTP: POST /api/mobile/auth/resend-otp
app.post('/api/mobile/auth/resend-otp', (req, res) => {
  const { challengeId } = req.body as { challengeId?: string };
  const existing = challengeId ? otpChallenges.get(challengeId) : undefined;
  const email = existing?.email || 'efarfan@fpc.pe';
  const newChallengeId = crypto.randomUUID();

  otpChallenges.set(newChallengeId, {
    email,
    otp: '482910',
    expiresAt: Date.now() + 300 * 1000,
    userId: existing?.userId || 'u-003',
  });

  const response: LoginResponseDto = {
    challengeId: newChallengeId,
    maskedEmail: maskEmail(email),
    expiresInSec: 300,
    resendAfterSec: 30,
  };
  return res.json(response);
});

// Logout Móvil: POST /api/mobile/auth/logout
app.post('/api/mobile/auth/logout', (_req, res) => {
  return res.status(204).send();
});

// PULL Sincronización: GET /api/mobile/sync/pull?since=...
app.get('/api/mobile/sync/pull', (_req, res) => {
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
});

// PUSH Jornada: PUT /api/mobile/workdays/:clientId
app.put('/api/mobile/workdays/:clientId', (req, res) => {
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
});

// PUSH Ficha de Beneficiario: PUT /api/mobile/records/:clientId
app.put('/api/mobile/records/:clientId', (req, res) => {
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
});

// PUSH Firma PNG: PUT /api/mobile/records/:clientId/signature
app.put('/api/mobile/records/:clientId/signature', (req, res) => {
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
});

// PUSH Audio Nota de Voz: PUT /api/mobile/records/:clientId/audio
app.put('/api/mobile/records/:clientId/audio', (req, res) => {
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
});

// PUSH Derivación directa SEPA desde pestaña Contacto del APK: POST /api/mobile/records/:clientId/sepa-referral
app.post('/api/mobile/records/:clientId/sepa-referral', (req, res) => {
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
});

// =============================================================================
// 2. ENDPOINTS DEL PORTAL WEB DE GESTIÓN DE CAMPAÑAS (`/api/web/...`)
// =============================================================================

app.get('/api/web/bootstrap', (_req, res) => {
  const totalCampanas = store.campanas.length;
  const campanasActivas = store.campanas.filter((c) => c.estado === 'Activa').length;
  const totalBeneficiarios = store.records.length;
  const evaluados = store.records.filter((r) => r.testTaken || r.examsTaken.length > 0).length;
  const diagnosticoSospecha = store.records.filter(
    (r) => r.screeningResult === 'SUSPECTED' || r.screeningResult === 'POSITIVE'
  ).length;
  const enColaSepa = store.records.filter((r) => r.sepaStatus === 'SENT').length;
  const enroladosSepa = store.records.filter((r) => r.sepaStatus === 'ENROLLED').length;

  return res.json({
    kpis: {
      campanasActivas,
      totalCampanas,
      totalBeneficiarios,
      requierenContacto: diagnosticoSospecha,
      enroladosSepa,
    },
    embudo: {
      participantes: totalBeneficiarios,
      evaluados,
      diagnosticoSospecha,
      enColaSepa,
      enroladosSepa,
    },
    ubigeoMapa: mapCatalog.ubigeo,
    totalEstablecimientosMapa: mapCatalog.centros.length,
    store,
  });
});

// Consultar establecimientos de salud del Mapa Didáctico (16,623 IPRESS RENIPRESS/SUSALUD) filtrados por Región / Provincia / Distrito / Búsqueda
app.get('/api/web/establecimientos', (req, res) => {
  const region = normGeo(req.query.region as string);
  const provincia = normGeo(req.query.provincia as string);
  const distrito = normGeo(req.query.distrito as string);
  const q = normGeo(req.query.q as string);
  const limit = Math.min(300, Number(req.query.limit || 200));

  // Primero incluimos los centros curados de FPC que coincidan con el filtro
  const baseMatches = store.centrosSalud.filter((c) => {
    if (region && normGeo(c.region) !== region) return false;
    if (provincia && normGeo(c.provincia) !== provincia) return false;
    if (distrito && normGeo(c.distrito) !== distrito) return false;
    if (q && !normGeo(`${c.nombre} ${c.id} ${c.distrito}`).includes(q)) return false;
    return true;
  });

  // Luego agregamos los establecimientos reales del Mapa Didáctico (16,623 IPRESS)
  const mapMatches: {
    id: string;
    nombre: string;
    region: string;
    provincia: string;
    distrito: string;
    institucion?: string;
    categoria?: string;
  }[] = [];

  for (const c of mapCatalog.centros) {
    if (region && normGeo(c.region) !== region) continue;
    if (provincia && normGeo(c.provincia) !== provincia) continue;
    if (distrito && normGeo(c.distrito) !== distrito) continue;
    if (q && !normGeo(`${c.nombre} ${c.codigoMinsa} ${c.distrito}`).includes(q)) continue;
    mapMatches.push({
      id: c.id,
      nombre: c.nombre,
      region: c.region,
      provincia: c.provincia,
      distrito: c.distrito,
      institucion: c.institucion,
      categoria: c.categoria,
    });
    if (baseMatches.length + mapMatches.length >= limit) break;
  }

  return res.json({
    totalEncontrados: baseMatches.length + mapMatches.length,
    establecimientos: [...baseMatches, ...mapMatches],
  });
});

// Crear nueva campaña desde el Portal Web
app.post('/api/web/campanas', (req, res) => {
  const body = req.body as Partial<WebCampaignModel>;
  const nextNum = store.campanas.length + 17;
  const newId = body.id || `CAM-${String(nextNum).padStart(3, '0')}`;

  const ceco =
    store.cecos.find((c) => c.codigo === body.cecoCodigo) || store.cecos[0];

  let intervenciones = body.intervenciones || [];
  let screenings = body.screenings || {};
  let surveyIds = body.surveyIds || [];
  let region = body.region || 'Lima';
  let provincia = body.provincia || 'Lima';
  let distrito = body.distrito || 'San Juan de Lurigancho';
  let centroSalud = body.centroSalud || null;
  let fechaInicio = body.fechaInicio || '2026-10-01';
  let fechaFin = body.fechaFin || '2026-10-30';
  let registroBeneficiarios = body.registroBeneficiarios ?? true;
  let consentimiento = body.consentimiento ?? false;
  let resultados = body.resultados ?? false;

  const actividades = body.actividades || [];
  if (body.tipo === 'Caravanas' && actividades.length > 0) {
    const intSet = new Set<'SCREENING' | 'AWARENESS'>();
    const mergedScreenings: Record<string, Set<string>> = {};
    const surveySet = new Set<string>();
    for (const act of actividades) {
      (act.intervenciones || []).forEach((i) => intSet.add(i));
      (act.surveyIds || []).forEach((s) => surveySet.add(s));
      for (const [k, list] of Object.entries(act.screenings || {})) {
        if (!mergedScreenings[k]) mergedScreenings[k] = new Set();
        (list || []).forEach((ex) => mergedScreenings[k].add(ex));
      }
    }
    intervenciones = Array.from(intSet);
    screenings = Object.fromEntries(
      Object.entries(mergedScreenings).map(([k, s]) => [k, Array.from(s)])
    );
    surveyIds = Array.from(surveySet);
    region = actividades[0].region || region;
    provincia = actividades[0].provincia || provincia;
    distrito = actividades[0].distrito || distrito;
    centroSalud = actividades[0].centroSalud || centroSalud;
    const inicios = actividades.map((a) => a.fechaInicio).filter(Boolean).sort();
    const fines = actividades.map((a) => a.fechaFin).filter(Boolean).sort();
    if (inicios.length > 0) fechaInicio = inicios[0];
    if (fines.length > 0) fechaFin = fines[fines.length - 1];
    registroBeneficiarios = actividades.some((a) => a.registroBeneficiarios);
    consentimiento = actividades.some((a) => a.consentimiento);
    resultados = actividades.some((a) => a.resultados);
  }

  const form = inferFormType(intervenciones, screenings);

  const nueva: WebCampaignModel = {
    id: newId,
    nombre: body.nombre || 'Nueva Campaña',
    tipo: body.tipo || 'Campaña de salud',
    cecoCodigo: ceco.codigo,
    cecoProyecto: ceco.proyecto,
    visibleApp: body.visibleApp ?? true,
    form,
    intervenciones,
    screenings,
    freeTextScreenings: body.freeTextScreenings || {},
    surveyIds,
    region,
    provincia,
    distrito,
    centroPoblado: body.centroPoblado || null,
    centroSalud,
    fechaInicio,
    fechaFin,
    estado: body.estado || 'Activa',
    participantesHistoricos: 0,
    registroBeneficiarios,
    consentimiento,
    resultados,
    actividades,
  };

  store.campanas.unshift(nueva);
  saveStore();
  return res.status(201).json(nueva);
});

// Editar campaña existente
app.put('/api/web/campanas/:id', (req, res) => {
  const id = req.params.id;
  const idx = store.campanas.findIndex((c) => c.id === id);
  if (idx < 0) {
    return res.status(404).json({ error: 'CAMPANA_NOT_FOUND' });
  }

  const body = req.body as Partial<WebCampaignModel>;
  const current = store.campanas[idx];
  const ceco =
    store.cecos.find((c) => c.codigo === (body.cecoCodigo || current.cecoCodigo)) ||
    store.cecos[0];

  let intervenciones = body.intervenciones ?? current.intervenciones;
  let screenings = body.screenings ?? current.screenings;
  let surveyIds = body.surveyIds ?? current.surveyIds;
  let region = body.region ?? current.region;
  let provincia = body.provincia ?? current.provincia;
  let distrito = body.distrito ?? current.distrito;
  let centroSalud = body.centroSalud !== undefined ? body.centroSalud : current.centroSalud;
  let fechaInicio = body.fechaInicio ?? current.fechaInicio;
  let fechaFin = body.fechaFin ?? current.fechaFin;
  let registroBeneficiarios = body.registroBeneficiarios ?? current.registroBeneficiarios;
  let consentimiento = body.consentimiento ?? current.consentimiento;
  let resultados = body.resultados ?? current.resultados;
  const actividades = body.actividades ?? current.actividades;
  const tipo = body.tipo ?? current.tipo;

  if (tipo === 'Caravanas' && actividades.length > 0) {
    const intSet = new Set<'SCREENING' | 'AWARENESS'>();
    const mergedScreenings: Record<string, Set<string>> = {};
    const surveySet = new Set<string>();
    for (const act of actividades) {
      (act.intervenciones || []).forEach((i) => intSet.add(i));
      (act.surveyIds || []).forEach((s) => surveySet.add(s));
      for (const [k, list] of Object.entries(act.screenings || {})) {
        if (!mergedScreenings[k]) mergedScreenings[k] = new Set();
        (list || []).forEach((ex) => mergedScreenings[k].add(ex));
      }
    }
    intervenciones = Array.from(intSet);
    screenings = Object.fromEntries(
      Object.entries(mergedScreenings).map(([k, s]) => [k, Array.from(s)])
    );
    surveyIds = Array.from(surveySet);
    region = actividades[0].region || region;
    provincia = actividades[0].provincia || provincia;
    distrito = actividades[0].distrito || distrito;
    centroSalud = actividades[0].centroSalud || centroSalud;
    const inicios = actividades.map((a) => a.fechaInicio).filter(Boolean).sort();
    const fines = actividades.map((a) => a.fechaFin).filter(Boolean).sort();
    if (inicios.length > 0) fechaInicio = inicios[0];
    if (fines.length > 0) fechaFin = fines[fines.length - 1];
    registroBeneficiarios = actividades.some((a) => a.registroBeneficiarios);
    consentimiento = actividades.some((a) => a.consentimiento);
    resultados = actividades.some((a) => a.resultados);
  }

  const form = inferFormType(intervenciones, screenings);

  const updated: WebCampaignModel = {
    ...current,
    ...body,
    id: current.id,
    tipo,
    cecoCodigo: ceco.codigo,
    cecoProyecto: ceco.proyecto,
    form,
    intervenciones,
    screenings,
    surveyIds,
    region,
    provincia,
    distrito,
    centroSalud,
    fechaInicio,
    fechaFin,
    registroBeneficiarios,
    consentimiento,
    resultados,
    actividades,
  };

  store.campanas[idx] = updated;
  saveStore();
  return res.json(updated);
});

// Editar resultados clínicos / seguimiento / consentimiento de un beneficiario
app.put('/api/web/beneficiarios/:clientId', (req, res) => {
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
});

// Importar lote de beneficiarios (Excel / CSV)
app.post('/api/web/beneficiarios/import', (req, res) => {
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
  const defaultExams = campana
    ? Object.values(campana.screenings).flat()
    : [];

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
      store.records[existingIdx] = { ...store.records[existingIdx], ...rec, clientId: store.records[existingIdx].clientId };
    } else {
      store.records.push(rec);
    }
    created.push(rec);
  }

  saveStore();
  return res.json({ importedCount: created.length, records: created });
});

// Enviar seleccionados a SEPA
app.post('/api/web/sepa/derivar', (req, res) => {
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
});

// Catálogos de Mantenimiento
app.post('/api/web/catalogos/usuarios', (req, res) => {
  const { nombre, username, rol, activo } = req.body;
  const nuevo = {
    id: `u-${crypto.randomUUID().slice(0, 6)}`,
    nombre,
    username,
    email: username.includes('@') ? username : `${username}@fpc.pe`,
    rol: rol || 'Promotor',
    activo: activo ?? true,
  };
  store.usuarios.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
});

app.patch('/api/web/catalogos/usuarios/:id', (req, res) => {
  const u = store.usuarios.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: 'NOT_FOUND' });
  u.activo = Boolean(req.body.activo);
  saveStore();
  return res.json(u);
});

app.post('/api/web/catalogos/tipos-campana', (req, res) => {
  const { nombre } = req.body;
  const nuevo = {
    id: store.tiposCampana.length + 1,
    nombre,
    esCaravana: nombre.toLowerCase().includes('caravana'),
    activo: true,
  };
  store.tiposCampana.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
});

app.patch('/api/web/catalogos/tipos-campana/:id', (req, res) => {
  const item = store.tiposCampana.find((x) => x.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'NOT_FOUND' });
  item.activo = Boolean(req.body.activo);
  saveStore();
  return res.json(item);
});

app.post('/api/web/catalogos/tamizajes', (req, res) => {
  const { nombre, subdetalles, color } = req.body as {
    nombre: string;
    subdetalles: string[];
    color?: string;
  };
  const id = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');

  const exams = (subdetalles || []).map((s) => ({
    id: s
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '_'),
    name: s.trim(),
  }));

  const nuevo = {
    id,
    name: nombre,
    color: color || '#0F6E56',
    activo: true,
    abordadosHistoricos: 0,
    exams,
  };
  store.cancerTypes.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
});

app.patch('/api/web/catalogos/tamizajes/:id', (req, res) => {
  const item = store.cancerTypes.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'NOT_FOUND' });
  item.activo = Boolean(req.body.activo);
  saveStore();
  return res.json(item);
});

app.post('/api/web/catalogos/cecos', (req, res) => {
  const { codigo, proyecto, descripcion } = req.body;
  const nuevo = { codigo, proyecto, descripcion: descripcion || '', activo: true };
  store.cecos.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
});

app.post('/api/web/catalogos/encuestas', (req, res) => {
  const { nombre, preguntas } = req.body as {
    nombre: string;
    preguntas: { texto: string; opciones: string[] }[];
  };
  const nextNum = store.surveys.length + 1;
  const id = `ENC-${String(nextNum).padStart(3, '0')}`;
  const questions = (preguntas || []).map((q, idx) => ({
    id: `${id}-${idx + 1}`,
    text: q.texto,
    type: 'SINGLE' as const,
    options: q.opciones.length > 0 ? q.opciones : ['Sí', 'No'],
  }));
  const nueva = { id, name: nombre, activo: true, questions };
  store.surveys.push(nueva);
  saveStore();
  return res.status(201).json(nueva);
});

app.listen(PORT, () => {
  console.log(`[FPC Campañas & SEPA Backend] Servidor activo en http://localhost:${PORT}`);
  console.log(`  - Swagger API Docs    : GET  http://localhost:${PORT}/api-docs`);
  console.log(`  - OpenAPI JSON Spec   : GET  http://localhost:${PORT}/api-docs.json`);
  console.log(`  - Sync Pull App Móvil : GET  http://localhost:${PORT}/api/mobile/sync/pull`);
  console.log(`  - Sync Push Record    : PUT  http://localhost:${PORT}/api/mobile/records/:clientId`);
  console.log(`  - Portal Web Bootstrap: GET  http://localhost:${PORT}/api/web/bootstrap`);
});
