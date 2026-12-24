import {
  CancerTypeDto,
  ConsentTemplateDto,
  SurveyDto,
  WorkdayDto,
} from '../../shared/mobile-dtos';

export interface ActivityModel {
  id: string;
  dia: number;
  nombre: string;
  intervenciones: ('SCREENING' | 'AWARENESS')[];
  screenings: Record<string, string[]>;
  surveyIds: string[];
  region: string;
  provincia: string;
  distrito: string;
  centroPoblado?: string | null;
  centroSalud: { id: string; nombre: string; distrito: string } | null;
  fechaInicio: string;
  fechaFin: string;
  registroBeneficiarios: boolean;
  consentimiento: boolean;
  resultados: boolean;
}

/** Tipos de pregunta del generador de encuestas. */
export type TipoPregunta = 'SI_NO' | 'UNICA' | 'MULTIPLE' | 'CORRECTA';

export interface OpcionEncuesta {
  id: string;
  texto: string;
  /** Puntos de 1 a 3 al marcarla. En CORRECTA no se usa: vale `puntos` si es la correcta. */
  valor: number;
  correcta?: boolean;
}

export interface PreguntaEncuesta {
  id: string;
  tipo: TipoPregunta;
  texto: string;
  opciones: OpcionEncuesta[];
  /** Solo CORRECTA: puntos (1 a 3) al acertar. */
  puntos?: number;
}

/** Encuesta de una campaña: banco de preguntas y cuántas se aplican (sorteadas si son menos). */
export interface EncuestaCampana {
  id: string;
  nombre: string;
  preguntas: PreguntaEncuesta[];
  aplicar: number;
}

/** Verificable adjunto (PDF o imagen ≤ 3 MB) del test grupal impreso. */
export interface AdjuntoEncuesta {
  id: string;
  nombre: string;
  mime: string;
  tamano: number;
  subido: string;
}

/** Test grupal impreso (pre y post, sobre 20). El banco es opcional: es constancia y fuente de las fichas. */
export interface EncuestaGrupal extends EncuestaCampana {
  /** true: el pre y el post llevan las mismas preguntas; false: se sortean por separado. */
  mismoSorteo: boolean;
  /** Foto o PDF del instrumento impreso como verificable para financiadores. */
  adjunto?: AdjuntoEncuesta | null;
}

/** Integrante del equipo de campo y su ventana de acceso a la app. */
export interface AccesoCampana {
  usuarioId: string;
  /** CAMPANA: fechas de la campaña · MARGEN: ± margenDias · RANGO: desde/hasta · SIN_LIMITE */
  modo: 'CAMPANA' | 'MARGEN' | 'RANGO' | 'SIN_LIMITE';
  margenDias?: number;
  desde?: string | null;
  hasta?: string | null;
}

export interface WebCampaignModel {
  id: string;
  /** Código que el promotor ingresa una vez, con señal, para abrir la campaña en su teléfono. */
  codigoAcceso?: string;
  /** Equipo de campo asignado. */
  equipo?: AccesoCampana[];
  /** null = sin encuesta; undefined = almacén anterior, aún sin convertir. */
  encuestaIndividual?: EncuestaCampana | null;
  encuestaGrupal?: EncuestaGrupal | null;
  nombre: string;
  tipo: string;
  cecoCodigo: string;
  cecoProyecto: string;
  visibleApp: boolean;
  form: 'ADULT' | 'CHILD' | 'AWARENESS';
  intervenciones: ('SCREENING' | 'AWARENESS')[];
  screenings: Record<string, string[]>;
  freeTextScreenings: Record<string, string>;
  surveyIds: string[];
  region: string;
  provincia: string;
  distrito: string;
  centroPoblado: string | null;
  centroSalud: { id: string; nombre: string; distrito: string } | null;
  fechaInicio: string;
  fechaFin: string;
  estado: 'Activa' | 'Cerrada';
  participantesHistoricos: number;
  registroBeneficiarios: boolean;
  consentimiento: boolean;
  resultados: boolean;
  actividades: ActivityModel[];
}

export interface UnifiedBeneficiaryRecord {
  documentType?: 'DNI' | 'CE' | 'CPP';
  /** v2 de la app: actividad (día y lugar) donde se registró. */
  activityId?: string | null;
  guardianRelationship?: string | null;
  /** Quién cargó cada resultado: FIELD (app) o HQ (sede). */
  examResultOrigins?: Record<string, 'FIELD' | 'HQ'>;
  registeredBy?: string | null;
  updatedBy?: string | null;
  /** Versión por sección, para detectar ediciones simultáneas. */
  sectionVersions?: Partial<Record<string, number>>;
  evidenceId?: string;
  clientId: string;
  campaignId: string;
  workdayId: string;
  form: 'ADULT' | 'CHILD' | 'AWARENESS';
  dni: string;
  fullName: string;
  phone: string;
  sex: 'FEMALE' | 'MALE' | null;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  insurance: 'SIS' | 'ESSALUD' | 'OTHER' | null;
  guardianName: string | null;
  extraContactName: string | null;
  /** Tipo/relación del contacto secundario (ej. Familiar, Enfermera, Personal de salud). */
  extraContactRelation?: string | null;
  extraPhone: string | null;
  priorSymptoms: string | null;
  testTaken: boolean | null;
  screeningResult: 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE' | null;
  medicalIndication: string | null;
  followUp: boolean;
  appliesSepa: boolean;
  examsTaken: string[];
  examResults: Record<string, 'NEGATIVE' | 'SUSPECTED' | 'POSITIVE'>;
  observationText: string | null;
  /** Respuestas de la encuesta individual: pregunta → opciones marcadas (id, o texto en fichas antiguas). */
  surveyAnswers: Record<string, string[]>;
  /** Preguntas que le tocaron en el sorteo; vacío o ausente = todas. */
  surveyQuestionIds?: string[] | null;
  /** Puntajes del test grupal impreso, sobre 20. */
  groupTest?: { pre: number | null; post: number | null } | null;
  consentStatus: 'PENDING' | 'SIGNED' | 'REFUSED';
  consentTemplateId: string | null;
  consentTemplateVersion: string | null;
  consentSignerName: string | null;
  consentSignerRole: 'SELF' | 'GUARDIAN' | null;
  consentDecidedAt: string | null;
  signatureBase64: string | null;
  audioBase64: string | null;
  audioDurationMs: number | null;
  transcription: string | null;
  sepaStatus: 'NOT_ELIGIBLE' | 'PENDING_SEND' | 'SENT' | 'ENROLLED' | 'REJECTED';
  /** Ficha creada fuera de la ventana de acceso del promotor o con el reloj del teléfono adelantado. */
  accessFlag?: 'OUTSIDE_WINDOW' | 'CLOCK_AHEAD' | null;
  origen: 'APP_MOVIL' | 'WEB_MANUAL' | 'IMPORTACION_EXCEL';
  createdAt: string;
  updatedAt: string;
}

export interface StoreState {
  usuarios: {
    id: string;
    nombre: string;
    username: string;
    email: string;
    rol: 'Administrador' | 'Coordinador' | 'Promotor';
    activo: boolean;
    passwordHash?: string;
    requiere2FA?: boolean;
    ultimoAcceso?: string | null;
    estadoCuenta?: 'ACTIVA' | 'PENDIENTE_ACTIVACION';
    setupTokenHash?: string | null;
    setupTokenExpiresAt?: number | null;
    /** Periodo de activación (días de Lima, inclusive). Fuera de él la cuenta no entra. */
    vigenciaDesde?: string | null;
    vigenciaHasta?: string | null;
    /** Entra a la app sin código de campaña y ve todas las campañas publicadas. */
    accesoPermanente?: boolean;
    /** Doble rol: habilita a un Coordinador o Administrador para entrar también a la app de campo. */
    usaAppCampo?: boolean;
  }[];
  auditoriaAccesos?: {
    id: string;
    fecha: string;
    username: string;
    ip: string;
    evento: string;
    resultado: 'EXITO' | 'BLOQUEADO' | 'FALLIDO';
  }[];
  tiposCampana: {
    id: number;
    nombre: string;
    esCaravana: boolean;
    activo: boolean;
  }[];
  cecos: {
    codigo: string;
    proyecto: string;
    descripcion: string;
    activo: boolean;
  }[];
  cancerTypes: (CancerTypeDto & { activo: boolean; abordadosHistoricos: number })[];
  surveys: (SurveyDto & { activo: boolean })[];
  consentTemplates: ConsentTemplateDto[];
  centrosSalud: {
    id: string;
    nombre: string;
    region: string;
    provincia: string;
    distrito: string;
  }[];
  campanas: WebCampaignModel[];
  records: UnifiedBeneficiaryRecord[];
  workdays: WorkdayDto[];
}

export const initialSeedState: StoreState = {
  usuarios: [
    { id: 'u-001', nombre: 'Rosa Medina', username: 'rosa.medina', email: 'rosa.medina@fpc.pe', rol: 'Administrador', activo: true },
    { id: 'u-002', nombre: 'Carlos Quispe', username: 'cquispe', email: 'cquispe@fpc.pe', rol: 'Coordinador', activo: true },
    { id: 'u-003', nombre: 'Elena Farfán', username: 'efarfan', email: 'efarfan@fpc.pe', rol: 'Promotor', activo: true },
    { id: 'u-004', nombre: 'Luis Paredes', username: 'lparedes', email: 'lparedes@fpc.pe', rol: 'Promotor', activo: false },
  ],
  tiposCampana: [
    { id: 1, nombre: 'Campaña de salud', esCaravana: false, activo: true },
    { id: 2, nombre: 'Caravanas', esCaravana: true, activo: true },
    { id: 3, nombre: 'Ferias multisectoriales', esCaravana: false, activo: true },
    { id: 4, nombre: 'Sensibilización y Charlas', esCaravana: false, activo: true },
  ],
  cecos: [
    { codigo: '803', proyecto: 'ASPERSUD', descripcion: 'Asociación Peruana de Salud y Desarrollo', activo: true },
    { codigo: '802', proyecto: 'MSD', descripcion: 'Fondo de prevención oncológica comunitaria MSD', activo: true },
    { codigo: '801', proyecto: 'FPC', descripcion: 'Fondos propios Fundación Peruana de Cáncer', activo: true },
  ],
  cancerTypes: [
    {
      id: 'CUELLO_UTERINO',
      name: 'Cuello Uterino',
      color: '#C9552E',
      activo: true,
      abordadosHistoricos: 2349,
      exams: [
        { id: 'pap', name: 'PAP' },
        { id: 'prueba_vph', name: 'Prueba VPH' },
        { id: 'ivaa', name: 'IVAA' },
      ],
    },
    {
      id: 'MAMA',
      name: 'Mama',
      color: '#E30613',
      activo: true,
      abordadosHistoricos: 2424,
      exams: [
        { id: 'examen_clínico', name: 'Examen clínico' },
        { id: 'ecografía_de_mama', name: 'Ecografía de mama' },
        { id: 'mamografía', name: 'Mamografía' },
      ],
    },
    {
      id: 'PROSTATA',
      name: 'Próstata',
      color: '#0F6E56',
      activo: true,
      abordadosHistoricos: 640,
      exams: [
        { id: 'psa', name: 'PSA' },
        { id: 'examen_rectal', name: 'Examen rectal' },
      ],
    },
    {
      id: 'COLON',
      name: 'Colon',
      color: '#1D4ED8',
      activo: true,
      abordadosHistoricos: 640,
      exams: [
        { id: 'fit', name: 'FIT' },
        { id: 'gFBOT', name: 'gFBOT' },
      ],
    },
    {
      id: 'INFANTIL',
      name: 'Infantil',
      color: '#D9951B',
      activo: true,
      abordadosHistoricos: 0,
      exams: [
        { id: 'control_de_crecimiento', name: 'Control de crecimiento' },
        { id: 'signos_de_alarma', name: 'Signos de alarma' },
      ],
    },
    {
      id: 'PIEL',
      name: 'Piel',
      color: '#8F8486',
      activo: true,
      abordadosHistoricos: 290,
      exams: [
        { id: 'inspeccion_de_lunares', name: 'Inspección de lunares' },
        { id: 'dermatoscopia', name: 'Dermatoscopia' },
      ],
    },
  ],
  surveys: [
    {
      id: 'ENC-001',
      name: 'Sensibilización cáncer de mama',
      activo: true,
      questions: [
        { id: 'ENC-001-1', text: '¿Ha escuchado hablar del cáncer de mama?', type: 'SINGLE', options: ['Sí', 'No'] },
        { id: 'ENC-001-2', text: '¿Se realiza el autoexamen de mamas?', type: 'SINGLE', options: ['Sí, cada mes', 'A veces', 'Nunca', 'No aplica'] },
        { id: 'ENC-001-3', text: '¿Conoce los signos de alarma (nódulo, hundimiento o secreción)?', type: 'SINGLE', options: ['Sí', 'Algunos', 'No'] },
        { id: 'ENC-001-4', text: 'Si nota un cambio, ¿acudiría a un establecimiento de salud?', type: 'SINGLE', options: ['Sí', 'Tal vez', 'No'] },
      ],
    },
    {
      id: 'ENC-002',
      name: 'Charla de prevención general',
      activo: true,
      questions: [
        { id: 'ENC-002-1', text: '¿Sabe que el cáncer se puede detectar a tiempo?', type: 'SINGLE', options: ['Sí', 'No'] },
        { id: 'ENC-002-2', text: '¿Participaría en un tamizaje en su comunidad?', type: 'SINGLE', options: ['Sí', 'Tal vez', 'No'] },
        { id: 'ENC-002-3', text: '¿Recomendaría esta charla a un familiar?', type: 'SINGLE', options: ['Sí', 'No'] },
      ],
    },
    {
      id: 'ENC-003',
      name: 'Nutrición y hábitos saludables',
      activo: true,
      questions: [
        { id: 'ENC-003-1', text: '¿Consume frutas y verduras al menos 5 días por semana?', type: 'SINGLE', options: ['Sí', 'A veces', 'No'] },
        { id: 'ENC-003-2', text: '¿Realiza actividad física 30 minutos al día?', type: 'SINGLE', options: ['Sí', 'A veces', 'No'] },
        { id: 'ENC-003-3', text: '¿Reduciría el consumo de tabaco o alcohol si recibe orientación?', type: 'SINGLE', options: ['Sí', 'No aplica', 'No'] },
      ],
    },
  ],
  consentTemplates: [
    {
      id: 'CONSENT-ADULT',
      version: '2026.1',
      type: 'SELF',
      legalText:
        'Yo, {nombre}, con DNI {dni}, autorizo a la Fundación Peruana de Cáncer, a través del Programa SEPA, a contactarme para el seguimiento y acompañamiento sobre los pasos a seguir para la atención de salud.',
      plainText:
        'la Fundación Peruana de Cáncer, a través del Programa SEPA, le llame al celular que usted registró, para acompañarle en los pasos de su atención de salud.',
    },
    {
      id: 'CONSENT-GUARDIAN',
      version: '2026.1',
      type: 'GUARDIAN',
      legalText:
        'Yo, {tutor}, como padre, madre, tutor o cuidador de {menor}, autorizo a la Fundación Peruana de Cáncer, a través del Programa SEPA, a contactarme para el seguimiento y acompañamiento sobre los pasos a seguir para la atención de salud.',
      plainText:
        'la Fundación Peruana de Cáncer, a través del Programa SEPA, le llame a los celulares que usted registró, para acompañar a {menor} en los pasos de su atención de salud.',
    },
  ],
  centrosSalud: [
    { id: 'CS-LIM-001', region: 'Lima', provincia: 'Lima', distrito: 'San Juan de Lurigancho', nombre: 'Centro de Salud San Juan de Lurigancho' },
    { id: 'CS-LIM-002', region: 'Lima', provincia: 'Lima', distrito: 'San Juan de Lurigancho', nombre: 'Centro de Salud Caja de Agua' },
    { id: 'CS-LIM-003', region: 'Lima', provincia: 'Lima', distrito: 'San Juan de Lurigancho', nombre: 'Centro de Salud Zárate' },
    { id: 'CS-LIM-004', region: 'Lima', provincia: 'Lima', distrito: 'San Juan de Lurigancho', nombre: 'Centro de Salud Huáscar' },
    { id: 'CS-LIM-005', region: 'Lima', provincia: 'Lima', distrito: 'El Agustino', nombre: 'Centro de Salud El Agustino' },
    { id: 'CS-LIM-006', region: 'Lima', provincia: 'Lima', distrito: 'Villa El Salvador', nombre: 'Centro de Salud Villa El Salvador' },
    { id: 'CS-LIM-007', region: 'Lima', provincia: 'Lima', distrito: 'Comas', nombre: 'Centro de Salud Tahuantinsuyo' },
    { id: 'CS-LIM-008', region: 'Lima', provincia: 'Lima', distrito: 'Independencia', nombre: 'Centro de Salud Independencia' },
    { id: 'CS-LIM-009', region: 'Lima', provincia: 'Lima', distrito: 'Los Olivos', nombre: 'Centro de Salud Los Olivos' },
    { id: 'CS-LIM-010', region: 'Lima', provincia: 'Lima', distrito: 'San Martín de Porres', nombre: 'Centro de Salud Perú-Corea' },
    { id: 'CS-LIM-011', region: 'Lima', provincia: 'Lima', distrito: 'Rímac', nombre: 'Centro de Salud Rímac' },
    { id: 'CS-LIM-012', region: 'Lima', provincia: 'Lima', distrito: 'Surquillo', nombre: 'Centro de Salud Surquillo' },
    { id: 'CS-LIM-013', region: 'Lima', provincia: 'Lima', distrito: 'Chorrillos', nombre: 'Centro de Salud Chorrillos' },
    { id: 'CS-LIM-014', region: 'Lima', provincia: 'Lima', distrito: 'Ate', nombre: 'Centro de Salud Huaycán' },
    { id: 'CS-LIM-015', region: 'Lima', provincia: 'Lima', distrito: 'Ate', nombre: 'Centro de Salud Valdiviezo' },
    { id: 'CS-LIM-016', region: 'Lima', provincia: 'Lima', distrito: 'San Juan de Miraflores', nombre: 'Centro de Salud San Juan de Miraflores' },
    { id: 'CS-LIM-017', region: 'Lima', provincia: 'Lima', distrito: 'Villa María del Triunfo', nombre: 'Centro de Salud Tablada de Lurín' },
    { id: 'CS-LIM-018', region: 'Lima', provincia: 'Lima', distrito: 'Carabayllo', nombre: 'Centro de Salud El Progreso' },
    { id: 'CS-LIM-019', region: 'Lima', provincia: 'Lima', distrito: 'Puente Piedra', nombre: 'Centro de Salud Puente Piedra' },
    { id: 'CS-LIM-020', region: 'Lima', provincia: 'Lima', distrito: 'Lima', nombre: 'Centro de Salud Conde de la Vega Baja' },
    { id: 'CS-LIM-021', region: 'Lima', provincia: 'Lima', distrito: 'Breña', nombre: 'Centro de Salud Breña' },
    { id: 'CS-LIM-022', region: 'Lima', provincia: 'Lima', distrito: 'Jesús María', nombre: 'Centro de Salud San Felipe' },
    { id: 'CS-LIM-023', region: 'Lima', provincia: 'Huaral', distrito: 'Huaral', nombre: 'Centro de Salud Huaral' },
    { id: 'CS-LIM-024', region: 'Lima', provincia: 'Huaral', distrito: 'Chancay', nombre: 'Centro de Salud Chancay' },
    { id: 'CS-LIM-025', region: 'Lima', provincia: 'Cañete', distrito: 'San Vicente de Cañete', nombre: 'Centro de Salud San Vicente de Cañete' },
    { id: 'CS-CAL-001', region: 'Callao', provincia: 'Callao', distrito: 'Callao', nombre: 'Centro de Salud Perú-Corea Callao' },
    { id: 'CS-CAL-002', region: 'Callao', provincia: 'Callao', distrito: 'Ventanilla', nombre: 'Centro de Salud Ventanilla' },
    { id: 'CS-CAL-003', region: 'Callao', provincia: 'Callao', distrito: 'Callao', nombre: 'Centro de Salud Ramón Castilla' },
    { id: 'CS-CAL-004', region: 'Callao', provincia: 'Callao', distrito: 'Bellavista', nombre: 'Centro de Salud Bellavista' },
    { id: 'CS-CAL-005', region: 'Callao', provincia: 'Callao', distrito: 'La Perla', nombre: 'Centro de Salud La Perla' },
    { id: 'CS-ARE-001', region: 'Arequipa', provincia: 'Arequipa', distrito: 'Paucarpata', nombre: 'Centro de Salud Ampliación Paucarpata' },
    { id: 'CS-ARE-002', region: 'Arequipa', provincia: 'Arequipa', distrito: 'Cayma', nombre: 'Centro de Salud Cayma' },
    { id: 'CS-ARE-003', region: 'Arequipa', provincia: 'Arequipa', distrito: 'Cerro Colorado', nombre: 'Centro de Salud Cerro Colorado' },
    { id: 'CS-ARE-004', region: 'Arequipa', provincia: 'Arequipa', distrito: 'Hunter', nombre: 'Centro de Salud Hunter' },
    { id: 'CS-ARE-005', region: 'Arequipa', provincia: 'Arequipa', distrito: 'Socabaya', nombre: 'Centro de Salud Socabaya' },
    { id: 'CS-ARE-006', region: 'Arequipa', provincia: 'Camaná', distrito: 'Camaná', nombre: 'Centro de Salud Camaná' },
    { id: 'CS-CUS-001', region: 'Cusco', provincia: 'Cusco', distrito: 'San Jerónimo', nombre: 'Centro de Salud San Jerónimo' },
    { id: 'CS-CUS-002', region: 'Cusco', provincia: 'Cusco', distrito: 'Santiago', nombre: 'Centro de Salud Santiago' },
    { id: 'CS-CUS-003', region: 'Cusco', provincia: 'Cusco', distrito: 'Wanchaq', nombre: 'Centro de Salud Wanchaq' },
    { id: 'CS-CUS-004', region: 'Cusco', provincia: 'Cusco', distrito: 'Cusco', nombre: 'Centro de Salud Cusco' },
    { id: 'CS-LLI-001', region: 'La Libertad', provincia: 'Trujillo', distrito: 'La Esperanza', nombre: 'Centro de Salud La Esperanza' },
    { id: 'CS-LLI-002', region: 'La Libertad', provincia: 'Trujillo', distrito: 'El Porvenir', nombre: 'Centro de Salud El Porvenir' },
    { id: 'CS-LLI-003', region: 'La Libertad', provincia: 'Trujillo', distrito: 'Florencia de Mora', nombre: 'Centro de Salud Florencia de Mora' },
    { id: 'CS-LLI-004', region: 'La Libertad', provincia: 'Víctor Larco Herrera', distrito: 'Víctor Larco Herrera', nombre: 'Centro de Salud Buenos Aires' },
    { id: 'CS-LAM-001', region: 'Lambayeque', provincia: 'Chiclayo', distrito: 'Chiclayo', nombre: 'Centro de Salud Chiclayo' },
    { id: 'CS-LAM-002', region: 'Lambayeque', provincia: 'Chiclayo', distrito: 'José Leonardo Ortiz', nombre: 'Centro de Salud Leonardo Ortiz' },
    { id: 'CS-LAM-003', region: 'Lambayeque', provincia: 'Ferreñafe', distrito: 'Ferreñafe', nombre: 'Centro de Salud Ferreñafe' },
    { id: 'CS-PIU-001', region: 'Piura', provincia: 'Piura', distrito: 'Piura', nombre: 'Centro de Salud San Martín' },
    { id: 'CS-PIU-002', region: 'Piura', provincia: 'Piura', distrito: 'Castilla', nombre: 'Centro de Salud Castilla' },
    { id: 'CS-PIU-003', region: 'Piura', provincia: 'Sullana', distrito: 'Sullana', nombre: 'Centro de Salud Sullana' },
    { id: 'CS-ICA-001', region: 'Ica', provincia: 'Ica', distrito: 'Ica', nombre: 'Centro de Salud San Juan Bautista' },
    { id: 'CS-ICA-002', region: 'Ica', provincia: 'Chincha', distrito: 'Chincha Alta', nombre: 'Centro de Salud Chincha' },
    { id: 'CS-JUN-001', region: 'Junín', provincia: 'Huancayo', distrito: 'El Tambo', nombre: 'Centro de Salud El Tambo' },
    { id: 'CS-JUN-002', region: 'Junín', provincia: 'Huancayo', distrito: 'Chilca', nombre: 'Centro de Salud Chilca' },
    { id: 'CS-JUN-003', region: 'Junín', provincia: 'Tarma', distrito: 'Tarma', nombre: 'Centro de Salud Tarma' },
    { id: 'CS-PUN-001', region: 'Puno', provincia: 'Puno', distrito: 'Puno', nombre: 'Centro de Salud Puno' },
    { id: 'CS-PUN-002', region: 'Puno', provincia: 'San Román', distrito: 'Juliaca', nombre: 'Centro de Salud Juliaca' },
    { id: 'CS-ANC-001', region: 'Áncash', provincia: 'Huaraz', distrito: 'Huaraz', nombre: 'Centro de Salud Huaraz' },
    { id: 'CS-ANC-002', region: 'Áncash', provincia: 'Santa', distrito: 'Chimbote', nombre: 'Centro de Salud Chimbote' },
    { id: 'CS-CAJ-001', region: 'Cajamarca', provincia: 'Cajamarca', distrito: 'Cajamarca', nombre: 'Centro de Salud Cajamarca' },
    { id: 'CS-CAJ-002', region: 'Cajamarca', provincia: 'Jaén', distrito: 'Jaén', nombre: 'Centro de Salud Jaén' },
    { id: 'CS-LOR-001', region: 'Loreto', provincia: 'Maynas', distrito: 'San Juan Bautista', nombre: 'Centro de Salud San Juan Bautista Iquitos' },
    { id: 'CS-SMR-001', region: 'San Martín', provincia: 'San Martín', distrito: 'Tarapoto', nombre: 'Centro de Salud Tarapoto' },
    { id: 'CS-SMR-002', region: 'San Martín', provincia: 'Moyobamba', distrito: 'Moyobamba', nombre: 'Centro de Salud Moyobamba' },
    { id: 'CS-TAC-001', region: 'Tacna', provincia: 'Tacna', distrito: 'Ciudad Nueva', nombre: 'Centro de Salud Ciudad Nueva' },
    { id: 'CS-TAC-002', region: 'Tacna', provincia: 'Tacna', distrito: 'Tacna', nombre: 'Centro de Salud Tacna' },
    { id: 'CS-TUM-001', region: 'Tumbes', provincia: 'Tumbes', distrito: 'Tumbes', nombre: 'Centro de Salud Tumbes' },
    { id: 'CS-UCA-001', region: 'Ucayali', provincia: 'Coronel Portillo', distrito: 'Callería', nombre: 'Centro de Salud Pucallpa' },
    { id: 'CS-AYA-001', region: 'Ayacucho', provincia: 'Huamanga', distrito: 'San Juan Bautista', nombre: 'Centro de Salud San Juan Bautista Ayacucho' },
    { id: 'CS-APU-001', region: 'Apurímac', provincia: 'Abancay', distrito: 'Abancay', nombre: 'Centro de Salud Abancay' },
    { id: 'CS-APU-002', region: 'Apurímac', provincia: 'Andahuaylas', distrito: 'Andahuaylas', nombre: 'Centro de Salud Andahuaylas' },
    { id: 'CS-HUA-001', region: 'Huánuco', provincia: 'Huánuco', distrito: 'Huánuco', nombre: 'Centro de Salud Huánuco' },
    { id: 'CS-HVC-001', region: 'Huancavelica', provincia: 'Huancavelica', distrito: 'Huancavelica', nombre: 'Centro de Salud Huancavelica' },
    { id: 'CS-PAS-001', region: 'Pasco', provincia: 'Pasco', distrito: 'Yanacancha', nombre: 'Centro de Salud Cerro de Pasco' },
    { id: 'CS-MOQ-001', region: 'Moquegua', provincia: 'Mariscal Nieto', distrito: 'Moquegua', nombre: 'Centro de Salud Moquegua' },
    { id: 'CS-MDD-001', region: 'Madre de Dios', provincia: 'Tambopata', distrito: 'Tambopata', nombre: 'Centro de Salud Puerto Maldonado' },
    { id: 'CS-AMA-001', region: 'Amazonas', provincia: 'Chachapoyas', distrito: 'Chachapoyas', nombre: 'Centro de Salud Chachapoyas' },
    { id: 'CS-AMA-002', region: 'Amazonas', provincia: 'Bagua', distrito: 'Bagua', nombre: 'Centro de Salud Bagua' },
  ],
  campanas: [
    {
      id: 'CAM-026',
      nombre: 'Prevención Integral 2026',
      tipo: 'Campaña de salud',
      cecoCodigo: '803',
      cecoProyecto: 'ASPERSUD',
      visibleApp: true,
      form: 'ADULT',
      intervenciones: ['SCREENING', 'AWARENESS'],
      screenings: {
        CUELLO_UTERINO: ['pap', 'prueba_vph'],
        MAMA: ['examen_clínico', 'mamografía'],
      },
      freeTextScreenings: {},
      surveyIds: ['ENC-001', 'ENC-002'],
      region: 'Lima',
      provincia: 'Lima',
      distrito: 'San Juan de Lurigancho',
      centroPoblado: null,
      centroSalud: { id: 'CS-LIM-001', nombre: 'Centro de Salud San Juan de Lurigancho', distrito: 'San Juan de Lurigancho' },
      fechaInicio: '2026-09-01',
      fechaFin: '2026-09-30',
      estado: 'Activa',
      participantesHistoricos: 1482,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [],
    },
    {
      id: 'CAM-025',
      nombre: 'Nutrición Familiar',
      tipo: 'Sensibilización y Charlas',
      cecoCodigo: '802',
      cecoProyecto: 'MSD',
      visibleApp: false,
      form: 'AWARENESS',
      intervenciones: ['AWARENESS'],
      screenings: {},
      freeTextScreenings: {},
      surveyIds: ['ENC-003'],
      region: 'Arequipa',
      provincia: 'Arequipa',
      distrito: 'Paucarpata',
      centroPoblado: null,
      centroSalud: { id: 'CS-ARE-001', nombre: 'Centro de Salud Ampliación Paucarpata', distrito: 'Paucarpata' },
      fechaInicio: '2026-08-01',
      fechaFin: '2026-08-31',
      estado: 'Cerrada',
      participantesHistoricos: 864,
      registroBeneficiarios: true,
      consentimiento: false,
      resultados: false,
      actividades: [],
    },
    {
      id: 'CAM-024',
      nombre: 'Educación y Prevención',
      tipo: 'Sensibilización y Charlas',
      cecoCodigo: '803',
      cecoProyecto: 'ASPERSUD',
      visibleApp: true,
      form: 'AWARENESS',
      intervenciones: ['AWARENESS'],
      screenings: {},
      freeTextScreenings: {},
      surveyIds: ['ENC-002'],
      region: 'Cusco',
      provincia: 'Cusco',
      distrito: 'Cusco',
      centroPoblado: null,
      centroSalud: { id: 'CS-CUS-001', nombre: 'Centro de Salud Cusco', distrito: 'Cusco' },
      fechaInicio: '2026-08-15',
      fechaFin: '2026-10-15',
      estado: 'Activa',
      participantesHistoricos: 1126,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: false,
      actividades: [],
    },
    {
      id: 'CAM-023',
      nombre: 'Caravana Norte',
      tipo: 'Caravanas',
      cecoCodigo: '802',
      cecoProyecto: 'MSD',
      visibleApp: true,
      form: 'ADULT',
      intervenciones: ['SCREENING', 'AWARENESS'],
      screenings: {
        MAMA: ['examen_clínico'],
        PROSTATA: ['psa'],
      },
      freeTextScreenings: {},
      surveyIds: ['ENC-001', 'ENC-002'],
      region: 'Piura',
      provincia: 'Piura',
      distrito: 'Piura',
      centroPoblado: null,
      centroSalud: { id: 'CS-PIU-001', nombre: 'Centro de Salud San Martín', distrito: 'Piura' },
      fechaInicio: '2026-09-10',
      fechaFin: '2026-09-20',
      estado: 'Activa',
      participantesHistoricos: 420,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [
        {
          id: 'ACT-023-1',
          dia: 1,
          nombre: 'Campaña médica',
          intervenciones: ['SCREENING'],
          screenings: { MAMA: ['examen_clínico'], PROSTATA: ['psa'] },
          surveyIds: [],
          region: 'Piura',
          provincia: 'Piura',
          distrito: 'Piura',
          centroSalud: { id: 'CS-PIU-001', nombre: 'Centro de Salud San Martín', distrito: 'Piura' },
          fechaInicio: '2026-09-10',
          fechaFin: '2026-09-12',
          registroBeneficiarios: true,
          consentimiento: true,
          resultados: true,
        },
        {
          id: 'ACT-023-2',
          dia: 2,
          nombre: 'Campaña de sensibilización',
          intervenciones: ['AWARENESS'],
          screenings: {},
          surveyIds: ['ENC-002'],
          region: 'Piura',
          provincia: 'Piura',
          distrito: 'Castilla',
          centroSalud: { id: 'CS-PIU-001', nombre: 'Centro de Salud San Martín', distrito: 'Piura' },
          fechaInicio: '2026-09-13',
          fechaFin: '2026-09-15',
          registroBeneficiarios: true,
          consentimiento: false,
          resultados: false,
        },
        {
          id: 'ACT-023-3',
          dia: 3,
          nombre: 'Charla sobre cáncer de mama',
          intervenciones: ['AWARENESS'],
          screenings: {},
          surveyIds: ['ENC-001'],
          region: 'Piura',
          provincia: 'Piura',
          distrito: 'Catacaos',
          centroSalud: { id: 'CS-PIU-001', nombre: 'Centro de Salud San Martín', distrito: 'Piura' },
          fechaInicio: '2026-09-16',
          fechaFin: '2026-09-18',
          registroBeneficiarios: true,
          consentimiento: false,
          resultados: false,
        },
        {
          id: 'ACT-023-4',
          dia: 4,
          nombre: 'Promoción de la salud',
          intervenciones: ['AWARENESS'],
          screenings: {},
          surveyIds: ['ENC-003'],
          region: 'Piura',
          provincia: 'Piura',
          distrito: 'Piura',
          centroSalud: { id: 'CS-PIU-001', nombre: 'Centro de Salud San Martín', distrito: 'Piura' },
          fechaInicio: '2026-09-19',
          fechaFin: '2026-09-20',
          registroBeneficiarios: true,
          consentimiento: false,
          resultados: false,
        },
      ],
    },
    {
      id: 'CAM-022',
      nombre: 'Feria Salud Callao',
      tipo: 'Ferias multisectoriales',
      cecoCodigo: '801',
      cecoProyecto: 'FPC',
      visibleApp: true,
      form: 'ADULT',
      intervenciones: ['SCREENING', 'AWARENESS'],
      screenings: {
        COLON: ['fit'],
      },
      freeTextScreenings: {},
      surveyIds: ['ENC-002'],
      region: 'Callao',
      provincia: 'Callao',
      distrito: 'Ventanilla',
      centroPoblado: null,
      centroSalud: { id: 'CS-CAL-001', nombre: 'Centro de Salud Ventanilla', distrito: 'Ventanilla' },
      fechaInicio: '2026-09-05',
      fechaFin: '2026-09-12',
      estado: 'Activa',
      participantesHistoricos: 510,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [],
    },
    {
      id: 'CAM-021',
      nombre: 'Tamizaje Mama SJL',
      tipo: 'Campaña de salud',
      cecoCodigo: '803',
      cecoProyecto: 'ASPERSUD',
      visibleApp: true,
      form: 'ADULT',
      intervenciones: ['SCREENING'],
      screenings: {
        MAMA: ['examen_clínico', 'ecografía_de_mama', 'mamografía'],
      },
      freeTextScreenings: {},
      surveyIds: [],
      region: 'Lima',
      provincia: 'Lima',
      distrito: 'San Juan de Lurigancho',
      centroPoblado: 'Huáscar',
      centroSalud: { id: 'CS-LIM-002', nombre: 'Centro de Salud Huáscar', distrito: 'San Juan de Lurigancho' },
      fechaInicio: '2026-10-01',
      fechaFin: '2026-10-15',
      estado: 'Activa',
      participantesHistoricos: 380,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [],
    },
    {
      id: 'CAM-020',
      nombre: 'Charlas Comunitarias',
      tipo: 'Sensibilización y Charlas',
      cecoCodigo: '802',
      cecoProyecto: 'MSD',
      visibleApp: true,
      form: 'AWARENESS',
      intervenciones: ['AWARENESS'],
      screenings: {},
      freeTextScreenings: {},
      surveyIds: ['ENC-001', 'ENC-003'],
      region: 'La Libertad',
      provincia: 'Trujillo',
      distrito: 'La Esperanza',
      centroPoblado: null,
      centroSalud: { id: 'CS-LAL-001', nombre: 'Centro de Salud La Esperanza', distrito: 'La Esperanza' },
      fechaInicio: '2026-09-01',
      fechaFin: '2026-11-30',
      estado: 'Activa',
      participantesHistoricos: 615,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: false,
      actividades: [],
    },
    {
      id: 'CAM-019',
      nombre: 'Caravana Sur',
      tipo: 'Caravanas',
      cecoCodigo: '803',
      cecoProyecto: 'ASPERSUD',
      visibleApp: true,
      form: 'CHILD',
      intervenciones: ['SCREENING'],
      screenings: {
        INFANTIL: ['control_de_crecimiento', 'signos_de_alarma'],
      },
      freeTextScreenings: {},
      surveyIds: [],
      region: 'Tacna',
      provincia: 'Tacna',
      distrito: 'Ciudad Nueva',
      centroPoblado: null,
      centroSalud: { id: 'CS-TAC-001', nombre: 'Centro de Salud Ciudad Nueva', distrito: 'Ciudad Nueva' },
      fechaInicio: '2026-10-05',
      fechaFin: '2026-10-18',
      estado: 'Activa',
      participantesHistoricos: 295,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [
        {
          id: 'ACT-019-1',
          dia: 1,
          nombre: 'Evaluación Pediátrica Ciudad Nueva',
          intervenciones: ['SCREENING'],
          screenings: { INFANTIL: ['control_de_crecimiento', 'signos_de_alarma'] },
          surveyIds: [],
          region: 'Tacna',
          provincia: 'Tacna',
          distrito: 'Ciudad Nueva',
          centroSalud: { id: 'CS-TAC-001', nombre: 'Centro de Salud Ciudad Nueva', distrito: 'Ciudad Nueva' },
          fechaInicio: '2026-10-05',
          fechaFin: '2026-10-18',
          registroBeneficiarios: true,
          consentimiento: true,
          resultados: true,
        },
      ],
    },
    {
      id: 'CAM-018',
      nombre: 'Campaña Piel Verano',
      tipo: 'Campaña de salud',
      cecoCodigo: '801',
      cecoProyecto: 'FPC',
      visibleApp: false,
      form: 'ADULT',
      intervenciones: ['SCREENING'],
      screenings: {
        PIEL: ['inspeccion_de_lunares', 'dermatoscopia'],
      },
      freeTextScreenings: {},
      surveyIds: [],
      region: 'Ica',
      provincia: 'Ica',
      distrito: 'Ica',
      centroPoblado: null,
      centroSalud: { id: 'CS-ICA-001', nombre: 'Centro de Salud San Juan Bautista', distrito: 'Ica' },
      fechaInicio: '2026-02-01',
      fechaFin: '2026-03-15',
      estado: 'Cerrada',
      participantesHistoricos: 290,
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [],
    },
    {
      id: 'CAM-017',
      nombre: 'Feria Multisectorial Junín',
      tipo: 'Ferias multisectoriales',
      cecoCodigo: '802',
      cecoProyecto: 'MSD',
      visibleApp: true,
      form: 'AWARENESS',
      intervenciones: ['AWARENESS'],
      screenings: {},
      freeTextScreenings: {},
      surveyIds: ['ENC-002'],
      region: 'Junín',
      provincia: 'Huancayo',
      distrito: 'El Tambo',
      centroPoblado: null,
      centroSalud: { id: 'CS-JUN-001', nombre: 'Centro de Salud El Tambo', distrito: 'El Tambo' },
      fechaInicio: '2026-09-20',
      fechaFin: '2026-09-22',
      estado: 'Activa',
      participantesHistoricos: 361,
      registroBeneficiarios: true,
      consentimiento: false,
      resultados: false,
      actividades: [],
    },
  ],
  records: [
    {
      clientId: 'rec-001',
      campaignId: 'CAM-026',
      workdayId: 'wd-001',
      form: 'ADULT',
      dni: '41892031',
      fullName: 'María López',
      phone: '987654321',
      sex: 'FEMALE',
      age: 44,
      weightKg: 64.5,
      heightCm: 158,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'SUSPECTED',
      medicalIndication: 'Colposcopía de control en CS San Juan de Lurigancho',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['pap', 'mamografía'],
      examResults: { pap: 'SUSPECTED', mamografía: 'NEGATIVE' },
      observationText: 'Paciente refiere dolor pélvico ocasional.',
      surveyAnswers: { 'ENC-001-1': ['Sí'], 'ENC-001-2': ['A veces'], 'ENC-001-3': ['Algunos'], 'ENC-001-4': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'María López',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-12T09:30:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: 14000,
      transcription: 'Paciente de 44 años con resultado PAP sospechoso, acepta seguimiento telefónico SEPA.',
      sepaStatus: 'PENDING_SEND',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-12T09:25:00Z',
      updatedAt: '2026-09-12T09:30:00Z',
    },
    {
      clientId: 'rec-002',
      campaignId: 'CAM-026',
      workdayId: 'wd-001',
      form: 'ADULT',
      dni: '45219874',
      fullName: 'Rosa Quispe',
      phone: '981234567',
      sex: 'FEMALE',
      age: 52,
      weightKg: 68.0,
      heightCm: 155,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'POSITIVE',
      medicalIndication: 'Derivación prioritaria a mastología',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['examen_clínico', 'mamografía'],
      examResults: { examen_clínico: 'SUSPECTED', mamografía: 'POSITIVE' },
      observationText: 'BI-RADS 4 en mamografía bilateral.',
      surveyAnswers: { 'ENC-001-1': ['Sí'], 'ENC-001-4': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Rosa Quispe',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-12T10:15:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'ENROLLED',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-12T10:10:00Z',
      updatedAt: '2026-09-12T10:15:00Z',
    },
    {
      clientId: 'rec-003',
      campaignId: 'CAM-026',
      workdayId: 'wd-001',
      form: 'ADULT',
      dni: '09384712',
      fullName: 'Pedro Huamán',
      phone: '994512369',
      sex: 'MALE',
      age: 58,
      weightKg: 75.0,
      heightCm: 168,
      insurance: 'ESSALUD',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'NEGATIVE',
      medicalIndication: 'Control anual preventivo',
      followUp: false,
      appliesSepa: false,
      examsTaken: ['pap'],
      examResults: { pap: 'NEGATIVE' },
      observationText: null,
      surveyAnswers: { 'ENC-002-1': ['Sí'], 'ENC-002-2': ['Sí'], 'ENC-002-3': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Pedro Huamán',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-12T11:00:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-12T11:00:00Z',
      updatedAt: '2026-09-12T11:00:00Z',
    },
    {
      clientId: 'rec-004',
      campaignId: 'CAM-026',
      workdayId: 'wd-001',
      form: 'ADULT',
      dni: '40192837',
      fullName: 'Lucía Vargas',
      phone: '976543218',
      sex: 'FEMALE',
      age: 39,
      weightKg: 60.0,
      heightCm: 161,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'SUSPECTED',
      medicalIndication: 'Prueba molecular VPH reactiva',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['prueba_vph'],
      examResults: { prueba_vph: 'SUSPECTED' },
      observationText: null,
      surveyAnswers: { 'ENC-001-1': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Lucía Vargas',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-13T09:20:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'SENT',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-13T09:20:00Z',
      updatedAt: '2026-09-13T09:20:00Z',
    },
    {
      clientId: 'rec-005',
      campaignId: 'CAM-026',
      workdayId: 'wd-001',
      form: 'ADULT',
      dni: '47829103',
      fullName: 'Sofía Mendoza',
      phone: '965432187',
      sex: 'FEMALE',
      age: 48,
      weightKg: 63.0,
      heightCm: 159,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'POSITIVE',
      medicalIndication: 'Biopsia guiada por ecografía',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['examen_clínico', 'mamografía'],
      examResults: { examen_clínico: 'POSITIVE', mamografía: 'POSITIVE' },
      observationText: 'Nódulo palpable en cuadrante superior externo.',
      surveyAnswers: {},
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Sofía Mendoza',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-14T11:10:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'PENDING_SEND',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-14T11:10:00Z',
      updatedAt: '2026-09-14T11:10:00Z',
    },
    {
      clientId: 'rec-006',
      campaignId: 'CAM-025',
      workdayId: 'wd-002',
      form: 'AWARENESS',
      dni: '29481726',
      fullName: 'Juan Pérez',
      phone: '954123687',
      sex: 'MALE',
      age: 50,
      weightKg: null,
      heightCm: null,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: false,
      screeningResult: null,
      medicalIndication: null,
      followUp: false,
      appliesSepa: false,
      examsTaken: [],
      examResults: {},
      observationText: 'Participó en charla de nutrición familiar.',
      surveyAnswers: { 'ENC-003-1': ['Sí'], 'ENC-003-2': ['A veces'], 'ENC-003-3': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Juan Pérez',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-08-10T10:00:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-08-10T10:00:00Z',
      updatedAt: '2026-08-10T10:00:00Z',
    },
    {
      clientId: 'rec-007',
      campaignId: 'CAM-025',
      workdayId: 'wd-002',
      form: 'AWARENESS',
      dni: '29837465',
      fullName: 'Carmen Díaz',
      phone: '951263487',
      sex: 'FEMALE',
      age: 36,
      weightKg: null,
      heightCm: null,
      insurance: 'ESSALUD',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: false,
      screeningResult: null,
      medicalIndication: null,
      followUp: false,
      appliesSepa: false,
      examsTaken: [],
      examResults: {},
      observationText: null,
      surveyAnswers: { 'ENC-003-1': ['A veces'], 'ENC-003-2': ['No'], 'ENC-003-3': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Carmen Díaz',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-08-10T10:30:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-08-10T10:30:00Z',
      updatedAt: '2026-08-10T10:30:00Z',
    },
    {
      clientId: 'rec-008',
      campaignId: 'CAM-025',
      workdayId: 'wd-002',
      form: 'AWARENESS',
      dni: '29102938',
      fullName: 'Héctor Ramos',
      phone: '958741236',
      sex: 'MALE',
      age: 41,
      weightKg: null,
      heightCm: null,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: false,
      screeningResult: null,
      medicalIndication: null,
      followUp: false,
      appliesSepa: false,
      examsTaken: [],
      examResults: {},
      observationText: null,
      surveyAnswers: { 'ENC-003-1': ['Sí'], 'ENC-003-2': ['Sí'], 'ENC-003-3': ['No aplica'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Héctor Ramos',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-08-11T09:15:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-08-11T09:15:00Z',
      updatedAt: '2026-08-11T09:15:00Z',
    },
    {
      clientId: 'rec-009',
      campaignId: 'CAM-023',
      workdayId: 'wd-003',
      form: 'ADULT',
      dni: '02837461',
      fullName: 'Ricardo Salas',
      phone: '968574123',
      sex: 'MALE',
      age: 63,
      weightKg: 78.0,
      heightCm: 170,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'SUSPECTED',
      medicalIndication: 'Evaluación urológica por PSA elevado',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['psa'],
      examResults: { psa: 'SUSPECTED' },
      observationText: 'PSA > 4.0 ng/mL en Día 1 de Caravana Norte.',
      surveyAnswers: {},
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Ricardo Salas',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-10T11:45:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'PENDING_SEND',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-10T11:45:00Z',
      updatedAt: '2026-09-10T11:45:00Z',
    },
    {
      clientId: 'rec-010',
      campaignId: 'CAM-022',
      workdayId: 'wd-003',
      form: 'ADULT',
      dni: '43920184',
      fullName: 'Paola Ríos',
      phone: '945612378',
      sex: 'FEMALE',
      age: 55,
      weightKg: 66.0,
      heightCm: 160,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'POSITIVE',
      medicalIndication: 'Colonoscopía diagnóstica por FIT positivo',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['fit'],
      examResults: { fit: 'POSITIVE' },
      observationText: null,
      surveyAnswers: { 'ENC-002-1': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Paola Ríos',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-07T14:10:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'ENROLLED',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-07T14:10:00Z',
      updatedAt: '2026-09-07T14:10:00Z',
    },
    {
      clientId: 'rec-011',
      campaignId: 'CAM-021',
      workdayId: 'wd-003',
      form: 'ADULT',
      dni: '41203948',
      fullName: 'Nora Chávez',
      phone: '932165487',
      sex: 'FEMALE',
      age: 49,
      weightKg: 61.5,
      heightCm: 156,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'SUSPECTED',
      medicalIndication: 'Ecografía mamaria complementaria',
      followUp: true,
      appliesSepa: true,
      examsTaken: ['examen_clínico', 'ecografía_de_mama'],
      examResults: { examen_clínico: 'SUSPECTED', ecografía_de_mama: 'SUSPECTED' },
      observationText: null,
      surveyAnswers: {},
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Nora Chávez',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-10-03T10:05:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'SENT',
      origen: 'APP_MOVIL',
      createdAt: '2026-10-03T10:05:00Z',
      updatedAt: '2026-10-03T10:05:00Z',
    },
    {
      clientId: 'rec-012',
      campaignId: 'CAM-020',
      workdayId: 'wd-004',
      form: 'AWARENESS',
      dni: '18293049',
      fullName: 'Ana Torres',
      phone: '921354687',
      sex: 'FEMALE',
      age: 33,
      weightKg: null,
      heightCm: null,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: false,
      screeningResult: null,
      medicalIndication: null,
      followUp: false,
      appliesSepa: false,
      examsTaken: [],
      examResults: {},
      observationText: null,
      surveyAnswers: { 'ENC-001-1': ['Sí'], 'ENC-001-2': ['Sí, cada mes'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Ana Torres',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-15T16:00:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-15T16:00:00Z',
      updatedAt: '2026-09-15T16:00:00Z',
    },
    {
      clientId: 'rec-013',
      campaignId: 'CAM-020',
      workdayId: 'wd-004',
      form: 'AWARENESS',
      dni: '18920314',
      fullName: 'Miguel Soto',
      phone: '912345678',
      sex: 'MALE',
      age: 45,
      weightKg: null,
      heightCm: null,
      insurance: 'ESSALUD',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: false,
      screeningResult: null,
      medicalIndication: null,
      followUp: false,
      appliesSepa: false,
      examsTaken: [],
      examResults: {},
      observationText: null,
      surveyAnswers: { 'ENC-003-1': ['Sí'] },
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Miguel Soto',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-09-15T16:20:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-09-15T16:20:00Z',
      updatedAt: '2026-09-15T16:20:00Z',
    },
    {
      clientId: 'rec-014',
      campaignId: 'CAM-018',
      workdayId: 'wd-005',
      form: 'ADULT',
      dni: '21459872',
      fullName: 'Luis Quispe',
      phone: '956789123',
      sex: 'MALE',
      age: 61,
      weightKg: 72.0,
      heightCm: 165,
      insurance: 'SIS',
      guardianName: null,
      extraContactName: null,
      extraPhone: null,
      priorSymptoms: null,
      testTaken: true,
      screeningResult: 'NEGATIVE',
      medicalIndication: 'Uso de fotoprotector solar FPS 50+',
      followUp: false,
      appliesSepa: false,
      examsTaken: ['inspeccion_de_lunares', 'dermatoscopia'],
      examResults: { inspeccion_de_lunares: 'NEGATIVE', dermatoscopia: 'NEGATIVE' },
      observationText: null,
      surveyAnswers: {},
      consentStatus: 'SIGNED',
      consentTemplateId: 'CONSENT-ADULT',
      consentTemplateVersion: '2026.1',
      consentSignerName: 'Luis Quispe',
      consentSignerRole: 'SELF',
      consentDecidedAt: '2026-02-20T10:30:00Z',
      signatureBase64: null,
      audioBase64: null,
      audioDurationMs: null,
      transcription: null,
      sepaStatus: 'NOT_ELIGIBLE',
      origen: 'APP_MOVIL',
      createdAt: '2026-02-20T10:30:00Z',
      updatedAt: '2026-02-20T10:30:00Z',
    },
  ],
  workdays: [
    {
      clientId: 'wd-001',
      deviceId: 'android-fpc-sjl-01',
      openedAt: '2026-09-12T08:00:00Z',
      closedAt: '2026-09-12T17:00:00Z',
    },
  ],
};
