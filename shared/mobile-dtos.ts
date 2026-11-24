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

// 1. AuthRemoteDataSource DTOs
export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  challengeId: string;
  maskedEmail: string;
  expiresInSec: number;
  resendAfterSec: number;
}

export interface VerifyOtpRequestDto {
  challengeId: string;
  otp: string;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: 'PROMOTER' | 'COORDINADOR' | 'ADMINISTRADOR';
}

export interface VerifyOtpResponseDto {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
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

export interface ConsentTemplateDto {
  id: string;          // Ej: "CONSENT-ADULT", "CONSENT-GUARDIAN"
  version: string;     // Ej: "2026.1"
  type: SignerRoleType;// "SELF" | "GUARDIAN"
  legalText: string;   // Con placeholders {nombre}, {dni} o {tutor}, {menor}
  plainText: string;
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
}

export interface RecordStatusDto {
  clientId: string;
  sepaStatus: RemoteSepaStatusType | null;
  transcription: string | null;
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
  extraPhone: string | null;
  priorSymptoms: string | null;
  testTaken: boolean | null;
  screeningResult: ScreeningResultType | null;
  medicalIndication: string | null;
  followUp: boolean;
  appliesSepa: boolean;
  examsTaken: string[];
  observationText: string | null;
  surveyAnswers: Record<string, string[]>;
  consentStatus: ConsentStatusType;
  consentTemplateId: string | null;
  consentTemplateVersion: string | null;
  consentSignerName: string | null;
  consentSignerRole: SignerRoleType | null;
  consentDecidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
