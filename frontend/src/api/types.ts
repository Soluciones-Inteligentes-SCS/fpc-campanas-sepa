// Forma de los datos que devuelve el backend (backend/src/seed-data.ts, sepa/report.ts).
// Solo se declara lo que usa el portal.

export type Rol = "Administrador" | "Coordinador" | "Promotor" | "Jefatura"
export type Resultado = "NEGATIVE" | "SUSPECTED" | "POSITIVE"
export type Intervencion = "SCREENING" | "AWARENESS"
export type Ficha = "ADULT" | "CHILD" | "AWARENESS"
export type Entrega =
  | "NOT_ELIGIBLE"
  | "INCOMPLETE"
  | "READY"
  | "PENDING"
  | "ACCEPTED"
  | "FAILED"
  | string

export interface Usuario {
  id: string
  nombre: string
  username: string
  email: string
  rol: Rol
  activo: boolean
  ultimoAcceso?: string | null
  estadoCuenta?: "ACTIVA" | "PENDIENTE_ACTIVACION"
  /** Periodo de activación, días YYYY-MM-DD inclusive. */
  vigenciaDesde?: string | null
  vigenciaHasta?: string | null
  /** Entra a la app sin código y ve todas las campañas publicadas. */
  accesoPermanente?: boolean
  /** Doble rol: habilita a Coordinador o Administrador para operar también en la app de campo. */
  usaAppCampo?: boolean
}

export type ModoAcceso = "CAMPANA" | "MARGEN" | "RANGO" | "SIN_LIMITE"

/** Integrante del equipo de campo y su ventana de acceso a la app. */
export interface AccesoCampana {
  usuarioId: string
  modo: ModoAcceso
  margenDias?: number
  desde?: string | null
  hasta?: string | null
}

export interface TipoCampana {
  id: number
  nombre: string
  esCaravana: boolean
  activo: boolean
}

export interface Ceco {
  codigo: string
  proyecto: string
  descripcion: string
  activo: boolean
}

export interface Examen {
  id: string
  name: string
}

export interface TipoCancer {
  id: string
  name: string
  color: string | null
  exams: Examen[]
  activo: boolean
  abordadosHistoricos: number
}

export interface Pregunta {
  id: string
  text: string
  type: "SINGLE" | "MULTIPLE"
  options: string[]
}

export interface Encuesta {
  id: string
  name: string
  questions: Pregunta[]
  activo: boolean
}

export interface Establecimiento {
  id: string
  nombre: string
  distrito: string
  region?: string
  provincia?: string
  institucion?: string
  categoria?: string
}

export interface Actividad {
  id: string
  dia: number
  nombre: string
  intervenciones: Intervencion[]
  screenings: Record<string, string[]>
  surveyIds: string[]
  region: string
  provincia: string
  distrito: string
  centroPoblado?: string | null
  centroSalud: { id: string; nombre: string; distrito: string } | null
  fechaInicio: string
  fechaFin: string
  registroBeneficiarios: boolean
  consentimiento: boolean
  resultados: boolean
}

/* ---------- Generador de encuestas ---------- */

export type TipoPregunta = "SI_NO" | "UNICA" | "MULTIPLE" | "CORRECTA"

export interface OpcionEncuesta {
  id: string
  texto: string
  /** Puntos de 1 a 3 al marcarla. En CORRECTA no se usa. */
  valor: number
  correcta?: boolean
}

export interface PreguntaEncuesta {
  id: string
  tipo: TipoPregunta
  texto: string
  opciones: OpcionEncuesta[]
  /** Solo CORRECTA: puntos al acertar (1 a 3). */
  puntos?: number
}

/** Encuesta de la campaña: banco de preguntas y cuántas se aplican (sorteadas si son menos). */
export interface EncuestaCampana {
  id: string
  nombre: string
  preguntas: PreguntaEncuesta[]
  aplicar: number
}

/** Verificable adjunto (PDF/imagen ≤ 3 MB) del test grupal. */
export interface AdjuntoEncuesta {
  id: string
  nombre: string
  mime: string
  tamano: number
  subido: string
}

/** Test grupal impreso, pre y post sobre 20. */
export interface EncuestaGrupal extends EncuestaCampana {
  mismoSorteo: boolean
  adjunto?: AdjuntoEncuesta | null
}

export interface Campana {
  id: string
  nombre: string
  tipo: string
  cecoCodigo: string
  cecoProyecto: string
  visibleApp: boolean
  form: Ficha
  intervenciones: Intervencion[]
  screenings: Record<string, string[]>
  freeTextScreenings: Record<string, string>
  surveyIds: string[]
  region: string
  provincia: string
  distrito: string
  centroPoblado: string | null
  centroSalud: { id: string; nombre: string; distrito: string } | null
  fechaInicio: string
  fechaFin: string
  estado: "Activa" | "Cerrada"
  participantesHistoricos: number
  registroBeneficiarios: boolean
  consentimiento: boolean
  resultados: boolean
  actividades: Actividad[]
  /** Código que el equipo ingresa una vez en la app, con señal. */
  codigoAcceso?: string
  equipo?: AccesoCampana[]
  encuestaIndividual?: EncuestaCampana | null
  encuestaGrupal?: EncuestaGrupal | null
}

/** Estado de la derivación según SEPA (resumen o recibo). */
export interface SepaRemoto {
  status?: string
  prospectId?: string
  receivedAt?: string
  firstContactAt?: string
  enrolledAt?: string
  contactAttempts?: number
  closureReason?: string
  activePatient?: boolean
  updatedAt?: string
  revision?: number
}

export interface Derivacion {
  examen: string
  screening: unknown
  delivery: Entrega
  sepa?: SepaRemoto | null
  deliveryError?: {
    code?: string
    message?: string
    retryable?: boolean
  } | null
  requestedAt?: string
}

export interface Participante {
  clientId: string
  campaignId: string
  workdayId: string
  form: Ficha
  documentType?: "DNI" | "CE" | "CPP"
  dni: string
  fullName: string
  phone: string
  sex: "FEMALE" | "MALE" | null
  age: number | null
  weightKg: number | null
  heightCm: number | null
  insurance: "SIS" | "ESSALUD" | "OTHER" | null
  guardianName: string | null
  extraContactName: string | null
  extraContactRelation?: string | null
  extraPhone: string | null
  priorSymptoms: string | null
  testTaken: boolean | null
  screeningResult: Resultado | null
  medicalIndication: string | null
  followUp: boolean
  appliesSepa: boolean
  examsTaken: string[]
  examResults: Record<string, Resultado>
  observationText: string | null
  surveyAnswers: Record<string, string[]>
  /** Preguntas que le tocaron en el sorteo; vacío = todas. */
  surveyQuestionIds?: string[] | null
  /** Puntaje calculado por el servidor con lo que se marcó. */
  surveyScore?: number | null
  surveyMaxScore?: number | null
  /** Test grupal impreso (0 a 20). */
  groupTest?: { pre: number | null; post: number | null } | null
  consentStatus: "PENDING" | "SIGNED" | "REFUSED"
  consentTemplateId: string | null
  consentTemplateVersion: string | null
  consentSignerName: string | null
  consentSignerRole: "SELF" | "GUARDIAN" | null
  consentDecidedAt: string | null
  transcription: string | null
  sepaStatus: "NOT_ELIGIBLE" | "PENDING_SEND" | "SENT" | "ENROLLED" | "REJECTED"
  /** Ficha hecha fuera de la ventana del promotor o con el reloj del teléfono adelantado. */
  accessFlag?: "OUTSIDE_WINDOW" | "CLOCK_AHEAD" | null
  origen: "APP_MOVIL" | "WEB_MANUAL" | "IMPORTACION_EXCEL"
  createdAt: string
  updatedAt: string
  // Proyección de report.ts
  referrals: Derivacion[]
  sepa?: SepaRemoto | null
  delivery: Entrega
  problems: string[]
  deliveryError?: {
    code?: string
    message?: string
    retryable?: boolean
  } | null
  requestedAt?: string
}

export interface Embudo {
  participantes: number
  evaluados: number
  diagnosticoSospecha: number
  enColaSepa: number
  contactados: number
  enroladosSepa: number
  activos: number
  previos: number
  intentos: number
  horasContacto: number | null
  horasEnrolamiento: number | null
  cierres: Record<string, number>
}

export interface Jornada {
  clientId: string
  deviceId: string
  openedAt: string
  closedAt: string | null
}

export interface Bootstrap {
  kpis: {
    campanasActivas: number
    totalCampanas: number
    totalBeneficiarios: number
    requierenContacto: number
    enroladosSepa: number
  }
  embudo: Embudo
  byCampaign: (Embudo & { campaignId: string; name: string })[]
  sync: {
    configured: boolean
    last?: string
    error?: string
    stale: boolean
    unavailable: boolean
  }
  ubigeoMapa: Record<string, Record<string, string[]>>
  totalEstablecimientosMapa: number
  store: {
    usuarios: Usuario[]
    tiposCampana: TipoCampana[]
    cecos: Ceco[]
    cancerTypes: TipoCancer[]
    surveys: Encuesta[]
    centrosSalud: Establecimiento[]
    campanas: Campana[]
    records: Participante[]
    workdays: Jornada[]
  }
}

export interface Sesion {
  id: string
  nombre: string
  username: string
  email: string
  rol: Rol
}
