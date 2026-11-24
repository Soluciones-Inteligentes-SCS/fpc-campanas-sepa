-- =============================================================================
-- FPC - SISTEMA DE GESTIÓN DE CAMPAÑAS, APP MÓVIL Y DERIVACIÓN PROGRAMA SEPA
-- Esquema PostgreSQL Unificado (Portal Web + APK pe.fpc.campanas)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. USUARIOS Y AUTENTICACIÓN (Web + Login OTP de 2 pasos de la App Móvil)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(30) UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    username VARCHAR(80) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(30) NOT NULL CHECK (rol IN ('ADMINISTRADOR', 'COORDINADOR', 'PROMOTOR')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_otp_challenges (
    challenge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    email VARCHAR(150) NOT NULL,
    masked_email VARCHAR(150) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    resend_after_sec INT NOT NULL DEFAULT 30,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. CATÁLOGOS MAESTROS (Módulo Mantenimiento Web + SyncResponseDto del APK)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cat_tipos_campana (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    es_caravana BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cat_cecos (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,         -- CostCenterDto.code ('804', '802', '801')
    proyecto VARCHAR(100) NOT NULL,             -- CostCenterDto.name ('ASPERSUD', 'MSD', 'FPC')
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cat_tipos_tamizaje (
    id VARCHAR(40) PRIMARY KEY,                 -- CancerTypeDto.id ('MAMA', 'CUELLO_UTERINO', 'INFANTIL', 'PROSTATA', 'COLON', 'PIEL')
    nombre VARCHAR(100) UNIQUE NOT NULL,        -- CancerTypeDto.name
    color_hex VARCHAR(10) NOT NULL,             -- CancerTypeDto.color ('#E30613', '#C9552E', etc.)
    posicion INT NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cat_tamizaje_examenes (
    id VARCHAR(60) PRIMARY KEY,                 -- ExamDto.id ('pap', 'prueba_vph', 'ivaa', 'mamografía', etc.)
    tipo_tamizaje_id VARCHAR(40) NOT NULL REFERENCES cat_tipos_tamizaje(id) ON DELETE CASCADE,
    nombre VARCHAR(120) NOT NULL,               -- ExamDto.name ('PAP', 'Prueba VPH', 'IVAA', 'Mamografía', etc.)
    posicion INT NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cat_encuestas (
    id VARCHAR(20) PRIMARY KEY,                 -- SurveyDto.id ('ENC-001', 'ENC-002', 'ENC-003')
    nombre VARCHAR(180) NOT NULL,               -- SurveyDto.name
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cat_encuesta_preguntas (
    id VARCHAR(30) PRIMARY KEY,                 -- QuestionDto.id ('ENC-001-1', 'ENC-001-2', ...)
    encuesta_id VARCHAR(20) NOT NULL REFERENCES cat_encuestas(id) ON DELETE CASCADE,
    orden INT NOT NULL DEFAULT 1,
    texto TEXT NOT NULL,                        -- QuestionDto.text
    tipo VARCHAR(20) NOT NULL DEFAULT 'SINGLE'  -- QuestionDto.type ('SINGLE', 'MULTIPLE')
        CHECK (tipo IN ('SINGLE', 'MULTIPLE')),
    opciones JSONB NOT NULL DEFAULT '[]'        -- QuestionDto.options (["Sí", "No", ...])
);

CREATE TABLE IF NOT EXISTS cat_plantillas_consentimiento (
    id VARCHAR(40) PRIMARY KEY,                 -- ConsentTemplateDto.id ('CONSENT-ADULT', 'CONSENT-GUARDIAN')
    version VARCHAR(20) NOT NULL,               -- ConsentTemplateDto.version ('2026.1')
    tipo VARCHAR(20) NOT NULL                   -- ConsentTemplateDto.type ('SELF', 'GUARDIAN')
        CHECK (tipo IN ('SELF', 'GUARDIAN')),
    texto_legal TEXT NOT NULL,                  -- ConsentTemplateDto.legalText
    texto_simple TEXT NOT NULL,                 -- ConsentTemplateDto.plainText
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cat_centros_salud (
    id VARCHAR(30) PRIMARY KEY,                 -- 'CS-LIM-001', etc.
    nombre VARCHAR(200) NOT NULL,
    region VARCHAR(80) NOT NULL,
    provincia VARCHAR(80) NOT NULL,
    distrito VARCHAR(80) NOT NULL,
    latitud NUMERIC(10, 7),
    longitud NUMERIC(10, 7),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- -----------------------------------------------------------------------------
-- 3. CAMPAÑAS Y ACTIVIDADES (Estándar y Caravanas por Día)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campanas (
    id VARCHAR(30) PRIMARY KEY,                 -- CampaignDto.id ('CAM-026', 'CAM-025', ...)
    nombre VARCHAR(200) NOT NULL,               -- CampaignDto.name
    tipo_campana_id INT NOT NULL REFERENCES cat_tipos_campana(id),
    ceco_id INT NOT NULL REFERENCES cat_cecos(id),
    visible_app BOOLEAN NOT NULL DEFAULT TRUE,
    form VARCHAR(20) NOT NULL DEFAULT 'ADULT'   -- CampaignDto.form ('ADULT', 'CHILD', 'AWARENESS')
        CHECK (form IN ('ADULT', 'CHILD', 'AWARENESS')),
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVA'
        CHECK (estado IN ('ACTIVA', 'CERRADA')),
    region VARCHAR(80) NOT NULL,
    provincia VARCHAR(80) NOT NULL,
    distrito VARCHAR(80) NOT NULL,
    centro_poblado VARCHAR(150),
    centro_salud_id VARCHAR(30) REFERENCES cat_centros_salud(id),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    intervenciones JSONB NOT NULL DEFAULT '[]',       -- ["SCREENING", "AWARENESS"]
    screenings JSONB NOT NULL DEFAULT '{}',           -- Map<CancerTypeId, List<ExamId>>
    free_text_screenings JSONB NOT NULL DEFAULT '{}', -- Map<CancerTypeId, String>
    survey_ids JSONB NOT NULL DEFAULT '[]',           -- List<SurveyId>
    req_registro_beneficiarios BOOLEAN NOT NULL DEFAULT TRUE,
    req_consentimiento BOOLEAN NOT NULL DEFAULT TRUE,
    req_resultados BOOLEAN NOT NULL DEFAULT TRUE,
    posicion INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campana_actividades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campana_id VARCHAR(30) NOT NULL REFERENCES campanas(id) ON DELETE CASCADE,
    dia_numero INT NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    intervenciones JSONB NOT NULL DEFAULT '[]',
    screenings JSONB NOT NULL DEFAULT '{}',
    survey_ids JSONB NOT NULL DEFAULT '[]',
    region VARCHAR(80) NOT NULL,
    provincia VARCHAR(80) NOT NULL,
    distrito VARCHAR(80) NOT NULL,
    centro_poblado VARCHAR(150),
    centro_salud_id VARCHAR(30) REFERENCES cat_centros_salud(id),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    req_registro_beneficiarios BOOLEAN NOT NULL DEFAULT TRUE,
    req_consentimiento BOOLEAN NOT NULL DEFAULT FALSE,
    req_resultados BOOLEAN NOT NULL DEFAULT FALSE
);

-- -----------------------------------------------------------------------------
-- 4. JORNADAS DE CAMPO (WorkdayDto) Y REGISTROS DE BENEFICIARIOS (RecordDto)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS workdays (
    client_id VARCHAR(64) PRIMARY KEY,          -- WorkdayDto.clientId
    device_id VARCHAR(100) NOT NULL,            -- WorkdayDto.deviceId
    usuario_id UUID REFERENCES usuarios(id),
    opened_at TIMESTAMPTZ NOT NULL,             -- WorkdayDto.openedAt
    closed_at TIMESTAMPTZ,                      -- WorkdayDto.closedAt
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registros_beneficiarios (
    client_id VARCHAR(64) PRIMARY KEY,          -- RecordDto.clientId
    campana_id VARCHAR(30) NOT NULL REFERENCES campanas(id) ON DELETE CASCADE,
    workday_id VARCHAR(64),                     -- RecordDto.workdayId
    usuario_id UUID REFERENCES usuarios(id),
    form VARCHAR(20) NOT NULL DEFAULT 'ADULT'   -- RecordDto.form ('ADULT', 'CHILD', 'AWARENESS')
        CHECK (form IN ('ADULT', 'CHILD', 'AWARENESS')),
    dni VARCHAR(20) NOT NULL,                   -- RecordDto.dni
    full_name VARCHAR(200) NOT NULL,            -- RecordDto.fullName
    phone VARCHAR(30) NOT NULL,                 -- RecordDto.phone
    sex VARCHAR(15) CHECK (sex IN ('FEMALE', 'MALE')),
    age INT,
    weight_kg DOUBLE PRECISION,
    height_cm INT,
    insurance VARCHAR(20) CHECK (insurance IN ('SIS', 'ESSALUD', 'OTHER')),
    guardian_name VARCHAR(200),
    extra_contact_name VARCHAR(200),
    extra_phone VARCHAR(30),
    prior_symptoms TEXT,
    test_taken BOOLEAN,
    screening_result VARCHAR(20)                -- RecordDto.screeningResult ('NEGATIVE', 'SUSPECTED', 'POSITIVE')
        CHECK (screening_result IN ('NEGATIVE', 'SUSPECTED', 'POSITIVE')),
    medical_indication TEXT,
    follow_up BOOLEAN NOT NULL DEFAULT FALSE,
    applies_sepa BOOLEAN NOT NULL DEFAULT FALSE,
    exams_taken JSONB NOT NULL DEFAULT '[]',    -- RecordDto.examsTaken (List<ExamId>)
    exam_results JSONB NOT NULL DEFAULT '{}',   -- Resultado detallado por examen para Portal Web
    observation_text TEXT,
    survey_answers JSONB NOT NULL DEFAULT '{}', -- RecordDto.surveyAnswers (Map<QuestionId, List<String>>)
    consent_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (consent_status IN ('PENDING', 'SIGNED', 'REFUSED')),
    consent_template_id VARCHAR(40),
    consent_template_version VARCHAR(20),
    consent_signer_name VARCHAR(200),
    consent_signer_role VARCHAR(20) CHECK (consent_signer_role IN ('SELF', 'GUARDIAN')),
    consent_decided_at TIMESTAMPTZ,
    signature_base64 TEXT,                      -- Firma PNG subida por putSignature
    audio_base64 TEXT,                          -- Nota de voz subida por putAudio
    audio_duration_ms BIGINT,
    transcription TEXT,                         -- RecordStatusDto.transcription devuelta en pull
    sepa_status VARCHAR(25) NOT NULL DEFAULT 'PENDING_SEND'
        CHECK (sepa_status IN ('NOT_ELIGIBLE', 'PENDING_SEND', 'SENT', 'ENROLLED', 'REJECTED')),
    origen VARCHAR(20) NOT NULL DEFAULT 'APP_MOVIL'
        CHECK (origen IN ('APP_MOVIL', 'WEB_MANUAL', 'IMPORTACION_EXCEL')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_registros_campana_dni ON registros_beneficiarios(campana_id, dni);
CREATE INDEX IF NOT EXISTS idx_registros_sepa_status ON registros_beneficiarios(sepa_status);
