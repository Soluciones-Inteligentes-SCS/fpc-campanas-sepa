/**
 * Contratos JSON exactos extraídos mediante ingeniería inversa de `app-debug.apk`
 * Paquete Kotlin: `pe.fpc.campanas.core.data.remote` (Kotlinx Serialization)
 */

export type FormType = 'ADULT' | 'CHILD' | 'AWARENESS';
export type InterventionType = 'SCREENING' | 'AWARENESS';
export type SexType = 'FEMALE' | 'MALE';
export type InsuranceType = 'SIS' | 'ESSALUD' | 'OTHER';
export type ScreeningResultType = 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE';
export type ConsentStatusType = 'PENDING' | 'SIGNED' | 'REFUSED';
export type SignerRoleType = 'SELF' | 'GUARDIAN';
export type RemoteSepaStatusType = 'SENT' | 'ENROLLED' | 'REJECTED';
export type QuestionType = 'SINGLE' | 'MULTIPLE';
export type DocumentType = 'DNI' | 'CE' | 'CPP';
/** Etapa de un hallazgo en la pestaña Seguimiento de la app. */
export type FindingStageType = 'IN_REVIEW' | 'SENT' | 'CONTACTED' | 'ACTIVE' | 'NOT_ENROLLED';
/** Unidad de edición, envío y conflicto de una ficha. */
export type RecordSectionType =
  | 'document'
  | 'identity'
  | 'contact'
  | 'companion'
  | 'consent'
  | 'exams'
  | 'survey'
  | 'groupTest'
  | 'observation';
export type RecordOriginType = 'APP_MOVIL' | 'WEB_MANUAL' | 'IMPORTACION_EXCEL';

// 1. AuthRemoteDataSource DTOs
export interface LoginRequestDto {
  email: string;
  password: string;
  /**
   * Código de acceso de la campaña. Se pide una vez por teléfono; después la app abre con PIN.
   * No lo necesita un usuario con acceso permanente.
   */
  accessCode?: string;
}

/** Errores de POST /auth/login además de INVALID_CREDENTIALS. */
export type LoginErrorType =
  | 'ACCOUNT_DISABLED'      // usuario apagado en la web
  | 'ACCOUNT_OUT_OF_PERIOD' // fuera de su periodo de activación
  | 'ACCESS_CODE_REQUIRED'  // falta el código de campaña
  | 'ACCESS_CODE_INVALID'   // el código no es de ninguna campaña publicada
  | 'NOT_ASSIGNED'          // no está en el equipo de esa campaña
  | 'OUTSIDE_WINDOW';       // su ventana de acceso no incluye hoy (trae validFrom/validUntil)

/** Ventana en instantes ISO; null = sin límite por ese lado. */
export interface AccessWindowDto {
  validFrom: string | null;
  validUntil: string | null;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: 'PROMOTER' | 'COORDINADOR' | 'ADMINISTRADOR';
}

export interface RefreshRequestDto {
  refreshToken: string;
}

export interface MobileSessionDto {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
  /**
   * Hora del servidor al entrar. La app la guarda junto al reloj monotónico del teléfono y
   * calcula la hora con ella, sin confiar en el reloj que el usuario puede cambiar.
   */
  serverTime: string;
  /** Hasta cuándo puede abrir la app con PIN sin señal. permanent = sin límite. */
  access: { permanent: boolean; validUntil: string | null };
}

// 2. SyncRemoteDataSource DTOs (GET /api/mobile/sync/pull?since=...)
export interface CostCenterDto {
  code: string; // Ej: "804", "802", "801"
  name: string; // Ej: "ASPERSUD", "MSD", "FPC"
}

export interface ExamDto {
  id: string;   // Ej: "pap", "prueba_vph", "ivaa", "examen_clínico", "ecografía_de_mama", "mamografía"
  name: string; // Ej: "PAP", "Prueba VPH", "IVAA", "Examen clínico", "Ecografía de mama", "Mamografía"
}

export interface CancerTypeDto {
  id: string;          // Ej: "MAMA", "CUELLO_UTERINO", "INFANTIL", "PROSTATA", "COLON", "PIEL"
  name: string;        // Ej: "Mama", "Cuello uterino", "Infantil", "Próstata", "Colon", "Piel"
  color: string | null;// Ej: "#E30613", "#C9552E", "#D9951B", "#0F6E56", "#1D4ED8", "#8F8486"
  exams: ExamDto[];
}

export interface QuestionDto {
  id: string;          // Ej: "ENC-001-1"
  text: string;        // Ej: "¿Ha escuchado hablar del cáncer de mama?"
  type: QuestionType;  // "SINGLE" | "MULTIPLE"
  options: string[];   // Ej: ["Sí", "No", "No estoy segura"]
}

export interface SurveyDto {
  id: string;          // Ej: "ENC-001"
  name: string;        // Ej: "Sensibilización cáncer de mama"
  questions: QuestionDto[];
}

/** Pregunta del generador de encuestas (v2). La app calcula el puntaje con `value`/`points`. */
export interface SurveyQuestionV2Dto {
  id: string;
  type: 'YES_NO' | 'SINGLE' | 'MULTIPLE' | 'CORRECT';
  text: string;
  /** Solo CORRECT: puntos al acertar (1 a 3). */
  points?: number;
  options: { id: string; text: string; value: number; correct?: boolean }[];
}

/** Encuesta individual de la campaña: se aplican `questionsToApply` preguntas sorteadas del banco. */
export interface IndividualSurveyDto {
  id: string;
  name: string;
  questionsToApply: number;
  questions: SurveyQuestionV2Dto[];
}

export interface ConsentTemplateDto {
  id: string;          // Ej: "CONSENT-ADULT", "CONSENT-GUARDIAN"
  version: string;     // Ej: "2026.1"
  type: SignerRoleType;// "SELF" | "GUARDIAN"
  legalText: string;   // Con placeholders {nombre}, {dni} o {tutor}, {menor}
  plainText: string;
}

/** Día y lugar de una campaña. Cada actividad define qué se registra en ella. */
export interface ActivityDto {
  id: string;
  day: number;
  name: string;
  startDate: string;   // YYYY-MM-DD
  endDate: string;     // YYYY-MM-DD
  region: string;
  province: string;
  district: string;
  populatedCenter: string | null;
  healthFacility: { id: string; name: string; district: string } | null;
  interventions: InterventionType[];
  screenings: Record<string, string[]>;
  surveyIds: string[];
  registersParticipants: boolean;
  requiresConsent: boolean;
  acceptsResults: boolean;
}

export interface CampaignDto {
  id: string;          // Ej: "CAM-026"
  name: string;        // Ej: "Prevención Integral 2026"
  type: string;        // Ej: "Campaña de salud", "Caravanas", "Ferias multisectoriales", "Sensibilización y Charlas"
  form: FormType;      // "ADULT" | "CHILD" | "AWARENESS"
  costCenter: CostCenterDto;
  region: string;
  province: string;
  district: string;
  populatedCenter: string | null;
  interventions: InterventionType[];
  screenings: Record<string, string[]>;         // Map<CancerTypeId, List<ExamId>>
  freeTextScreenings: Record<string, string>;   // Map<CancerTypeId, String>
  surveyIds: string[];                          // List<SurveyId>
  // v2 (aditivos): el APK anterior los ignora.
  startDate?: string;
  endDate?: string;
  /** Ventana de acceso del usuario a esta campaña; la app la aplica sin señal. */
  access?: AccessWindowDto;
  /** Encuesta individual (generador v2). null = la campaña no tiene. */
  individualSurvey?: IndividualSurveyDto | null;
  /** Test grupal impreso: la app solo pide el puntaje pre y post (0 a maxScore). */
  groupTest?: { maxScore: number } | null;
  /** Código de acceso de la campaña: se envía solo a Coordinador o Administrador (nunca a Promotor). */
  accessCode?: string;
  activities?: ActivityDto[];
}

export interface RecordStatusDto {
  clientId: string;
  sepaStatus: RemoteSepaStatusType | null;
  transcription: string | null;
}

/** Avance en SEPA de un hallazgo (una prueba sospechosa o positiva). */
export interface FindingDto {
  examId: string;
  result: ScreeningResultType;
  stage: FindingStageType;
  stageAt: string | null;
  contactAttempts: number;
  closureReason: string | null;
}

/** Fila del padrón (GET /api/mobile/participants). Sin firma ni audio. */
export interface ParticipantDto {
  clientId: string;
  campaignId: string;
  activityId: string | null;
  form: FormType;
  documentType: DocumentType;
  dni: string;
  fullName: string;
  phone: string;
  sex: SexType | null;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  insurance: InsuranceType | null;
  guardianName: string | null;
  guardianRelationship: string | null;
  extraContactName: string | null;
  extraContactRelation?: string | null;
  extraPhone: string | null;
  testTaken: boolean | null;
  examsTaken: string[];
  examResults: Record<string, ScreeningResultType>;
  /** Quién cargó cada resultado: FIELD (app) o HQ (sede). */
  examResultOrigins: Record<string, 'FIELD' | 'HQ'>;
  surveyAnswers: Record<string, string[]>;
  /** Preguntas que le tocaron; [] = todas. */
  surveyQuestionIds: string[];
  /** Puntaje de la encuesta individual que calcula el servidor; null si no respondió. */
  surveyScore: number | null;
  surveyMaxScore: number | null;
  groupTest: { pre: number | null; post: number | null } | null;
  observationText: string | null;
  transcription: string | null;
  consentStatus: ConsentStatusType;
  consentSignerName: string | null;
  consentSignerRole: SignerRoleType | null;
  consentDecidedAt: string | null;
  origin: RecordOriginType;
  registeredBy: string | null;
  registeredById: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  sectionVersions: Partial<Record<RecordSectionType, number>>;
  /** Secciones que el servidor no deja editar y el motivo. */
  locks: Partial<Record<RecordSectionType, string>>;
  findings: FindingDto[];
  missingForSepa: string[];
}

export interface ParticipantsResponseDto {
  serverTime: string;
  participants: ParticipantDto[];
}

/** PATCH /api/mobile/records/:clientId — edita una sola sección. */
export interface RecordPatchDto {
  section: RecordSectionType;
  /** Versión de la sección que el teléfono editó; 0 si nunca la conoció. */
  baseVersion: number;
  values: Partial<RecordDto>;
}

export interface RecordPatchConflictDto {
  error: 'SECTION_CONFLICT';
  section: RecordSectionType;
  current: ParticipantDto;
}

export interface SyncResponseDto {
  serverTime: string;
  campaigns: CampaignDto[];
  cancerTypes: CancerTypeDto[];
  surveys: SurveyDto[];
  consentTemplates: ConsentTemplateDto[];
  recordStatuses: RecordStatusDto[];
}

// 3. RecordRemoteDataSource DTOs (Push desde la App Móvil)
export interface WorkdayDto {
  clientId: string;
  deviceId: string;
  openedAt: string;
  closedAt: string | null;
}

export interface RecordDto {
  clientId: string;
  campaignId: string;
  workdayId: string;
  form: FormType;
  dni: string;
  fullName: string;
  phone: string;
  sex: SexType | null;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  insurance: InsuranceType | null;
  guardianName: string | null;
  extraContactName: string | null;
  extraContactRelation?: string | null;
  extraPhone: string | null;
  priorSymptoms: string | null;
  testTaken: boolean | null;
  screeningResult: ScreeningResultType | null;
  medicalIndication: string | null;
  followUp: boolean;
  appliesSepa: boolean;
  examsTaken: string[];
  observationText: string | null;
  /** v2: pregunta → ids de las opciones marcadas. */
  surveyAnswers: Record<string, string[]>;
  /** v2: preguntas que le tocaron en el sorteo. */
  surveyQuestionIds?: string[];
  /** v2: puntajes del test grupal (0 a 20). */
  groupTest?: { pre: number | null; post: number | null } | null;
  consentStatus: ConsentStatusType;
  consentTemplateId: string | null;
  consentTemplateVersion: string | null;
  consentSignerName: string | null;
  consentSignerRole: SignerRoleType | null;
  consentDecidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // v2 (opcionales para el APK anterior)
  activityId?: string | null;
  documentType?: DocumentType;
  guardianRelationship?: string | null;
  /** Resultado por prueba; null = pendiente. Si viene, reemplaza a screeningResult. */
  examResults?: Record<string, ScreeningResultType | null>;
}
