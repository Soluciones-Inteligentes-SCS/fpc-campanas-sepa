# Diagrama de Base de Datos y Modelo Entidad-Relación (Web + APK Móvil)

## Esquema operativo campanas

[DDL desplegable](../backend/src/db/001.sql) · [Guía de migración](../database/POSTGRES.md)

```mermaid
erDiagram
  participantes o|--o{ registros : identifica
  registros ||--o{ consentimientos : documenta
  registros ||--o| derivaciones : origina
  participantes ||--o{ derivaciones : comparte
  consentimientos ||--o| derivaciones : acredita
  derivaciones ||--o| cola : espera
  derivaciones ||--o{ historial : recibe
  derivaciones o|--o{ auditoria : registra
```

La tabla portal conserva configuración y campañas en JSONB. La tabla sync conserva el cursor global de SEPA. Las secciones históricas siguientes describen el diseño de referencia anterior.

**Proyecto:** Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA  
**Institución:** Fundación Peruana de Cáncer (FPC)  
**Archivo Fuente DDL:** [schema.sql](file:///d:/proyectos/campañas%20SEPA/database/schema.sql) | **Contratos DTO:** [mobile-dtos.ts](file:///d:/proyectos/campañas%20SEPA/shared/mobile-dtos.ts)  

---

## 1. Diagrama histórico de referencia

Este diagrama muestra las **13 tablas** del servidor central en PostgreSQL ([schema.sql](file:///d:/proyectos/campañas%20SEPA/database/schema.sql)) que soportan simultáneamente el **Portal Web de Gestión** y la **Sincronización Bidireccional con el APK (`pe.fpc.campanas`)**.

```mermaid
erDiagram
    usuarios ||--o{ auth_otp_challenges : "genera desafio OTP"
    usuarios ||--o{ workdays : "abre jornada"
    usuarios ||--o{ registros_beneficiarios : "registra ficha"

    cat_tipos_campana ||--o{ campanas : "clasifica"
    cat_cecos ||--o{ campanas : "financia (CECO)"
    cat_centros_salud ||--o{ campanas : "es sede referente"
    cat_centros_salud ||--o{ campana_actividades : "es sede por dia"

    campanas ||--o{ campana_actividades : "desglosa dias (Caravana)"
    campanas ||--o{ registros_beneficiarios : "agrupa pacientes"
    workdays ||--o{ registros_beneficiarios : "registra en turno"

    cat_tipos_tamizaje ||--o{ cat_tamizaje_examenes : "contiene examenes"
    cat_encuestas ||--o{ cat_encuesta_preguntas : "contiene preguntas"
    cat_plantillas_consentimiento ||--o{ registros_beneficiarios : "respalda firma"

    usuarios {
        UUID id PK
        VARCHAR codigo UK
        VARCHAR nombre
        VARCHAR username UK
        VARCHAR email UK
        TEXT password_hash
        VARCHAR rol "ADMINISTRADOR | COORDINADOR | PROMOTOR"
        BOOLEAN activo
        TIMESTAMPTZ created_at
    }

    auth_otp_challenges {
        UUID challenge_id PK "LoginResponseDto.challengeId"
        UUID usuario_id FK
        VARCHAR email
        VARCHAR masked_email "LoginResponseDto.maskedEmail"
        VARCHAR otp_code "6 digitos"
        TIMESTAMPTZ expires_at
        INT resend_after_sec
        BOOLEAN verified
    }

    cat_tipos_campana {
        SERIAL id PK
        VARCHAR nombre UK "Campana de salud | Caravanas | ..."
        BOOLEAN es_caravana
        BOOLEAN activo
    }

    cat_cecos {
        SERIAL id PK
        VARCHAR codigo UK "CostCenterDto.code (804, 802, 801)"
        VARCHAR proyecto "CostCenterDto.name (ASPERSUD, MSD, FPC)"
        TEXT descripcion
        BOOLEAN activo
    }

    cat_tipos_tamizaje {
        VARCHAR id PK "CancerTypeDto.id (MAMA, CUELLO_UTERINO...)"
        VARCHAR nombre UK "CancerTypeDto.name"
        VARCHAR color_hex "CancerTypeDto.color"
        INT posicion
        BOOLEAN activo
    }

    cat_tamizaje_examenes {
        VARCHAR id PK "ExamDto.id (pap, mamografia, psa...)"
        VARCHAR tipo_tamizaje_id FK
        VARCHAR nombre "ExamDto.name"
        INT posicion
        BOOLEAN activo
    }

    cat_encuestas {
        VARCHAR id PK "SurveyDto.id (ENC-001...)"
        VARCHAR nombre "SurveyDto.name"
        BOOLEAN activo
    }

    cat_encuesta_preguntas {
        VARCHAR id PK "QuestionDto.id (ENC-001-1...)"
        VARCHAR encuesta_id FK
        INT orden
        TEXT texto "QuestionDto.text"
        VARCHAR tipo "SINGLE | MULTIPLE"
        JSONB opciones "QuestionDto.options"
    }

    cat_plantillas_consentimiento {
        VARCHAR id PK "ConsentTemplateDto.id"
        VARCHAR version "2026.1"
        VARCHAR tipo "SELF | GUARDIAN"
        TEXT texto_legal
        TEXT texto_simple
        BOOLEAN activo
    }

    cat_centros_salud {
        VARCHAR id PK "CS-LIM-001 / RENIPRESS"
        VARCHAR nombre
        VARCHAR region
        VARCHAR provincia
        VARCHAR distrito
        NUMERIC latitud
        NUMERIC longitud
        BOOLEAN activo
    }

    campanas {
        VARCHAR id PK "CampaignDto.id (CAM-026...)"
        VARCHAR nombre "CampaignDto.name"
        INT tipo_campana_id FK
        INT ceco_id FK
        BOOLEAN visible_app "Filtra en GET /api/mobile/sync/pull"
        VARCHAR form "ADULT | CHILD | AWARENESS"
        VARCHAR estado "ACTIVA | CERRADA"
        VARCHAR region
        VARCHAR provincia
        VARCHAR distrito
        VARCHAR centro_poblado
        VARCHAR centro_salud_id FK
        DATE fecha_inicio
        DATE fecha_fin
        JSONB intervenciones "SCREENING, AWARENESS"
        JSONB screenings "Mapa CancerTypeId -> ExamIds"
        JSONB survey_ids "Lista SurveyIds"
        BOOLEAN req_registro_beneficiarios
        BOOLEAN req_consentimiento
        BOOLEAN req_resultados
    }

    campana_actividades {
        UUID id PK
        VARCHAR campana_id FK
        INT dia_numero "Dia 1, Dia 2..."
        VARCHAR nombre
        JSONB intervenciones
        JSONB screenings
        JSONB survey_ids
        VARCHAR region
        VARCHAR provincia
        VARCHAR distrito
        VARCHAR centro_poblado
        VARCHAR centro_salud_id FK
        DATE fecha_inicio
        DATE fecha_fin
    }

    workdays {
        VARCHAR client_id PK "WorkdayDto.clientId"
        VARCHAR device_id "WorkdayDto.deviceId"
        UUID usuario_id FK
        TIMESTAMPTZ opened_at
        TIMESTAMPTZ closed_at
    }

    registros_beneficiarios {
        VARCHAR client_id PK "RecordDto.clientId"
        VARCHAR campana_id FK "RecordDto.campaignId"
        VARCHAR workday_id FK "RecordDto.workdayId"
        UUID usuario_id FK
        VARCHAR form "ADULT | CHILD | AWARENESS"
        VARCHAR dni
        VARCHAR full_name
        VARCHAR phone
        VARCHAR sex "FEMALE | MALE"
        INT age
        FLOAT weight_kg
        INT height_cm
        VARCHAR insurance "SIS | ESSALUD | OTHER"
        VARCHAR guardian_name "Solo en form CHILD"
        VARCHAR extra_contact_name
        VARCHAR extra_phone
        TEXT prior_symptoms
        BOOLEAN test_taken
        VARCHAR screening_result "NEGATIVE | SUSPECTED | POSITIVE"
        TEXT medical_indication
        BOOLEAN follow_up
        BOOLEAN applies_sepa
        JSONB exams_taken "Lista de ExamIds del APK"
        JSONB exam_results "Mapa ExamId -> Resultado en Web"
        TEXT observation_text
        JSONB survey_answers "Mapa QuestionId -> Respuestas"
        VARCHAR consent_status "PENDING | SIGNED | REFUSED"
        VARCHAR consent_template_id FK
        VARCHAR consent_template_version
        VARCHAR consent_signer_name
        VARCHAR consent_signer_role "SELF | GUARDIAN"
        TIMESTAMPTZ consent_decided_at
        TEXT signature_base64 "PNG subido desde APK"
        TEXT audio_base64 "Audio subido desde APK"
        BIGINT audio_duration_ms
        TEXT transcription "Devuelto al APK en RecordStatusDto"
        VARCHAR sepa_status "NOT_ELIGIBLE | PENDING_SEND | SENT | ENROLLED | REJECTED"
        VARCHAR origen "APP_MOVIL | WEB_MANUAL | IMPORTACION_EXCEL"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
```

---

## 2. Diagrama de la Base de Datos Local del APK (`campanas.db` en Room SQLite)

Para el desarrollador de la aplicación móvil Android (`pe.fpc.campanas`), el APK mantiene localmente una base de datos **Room SQLite (`campanas.db`, versión 1)** con **6 tablas**. A continuación se muestra cómo están estructuradas dentro del dispositivo y cómo se sincronizan con el backend:

```mermaid
erDiagram
    campaigns ||--o{ records : "campaignId"
    workdays ||--o{ records : "workdayId"
    consent_templates ||--o{ records : "consentTemplateId"

    campaigns {
        TEXT id PK "CampaignEntity.id"
        TEXT name "CampaignEntity.name"
        TEXT type "CampaignEntity.type"
        TEXT form "ADULT | CHILD | AWARENESS"
        TEXT costCenterCode "CampaignEntity.costCenterCode"
        TEXT costCenterName "CampaignEntity.costCenterName"
        TEXT region "CampaignEntity.region"
        TEXT province "CampaignEntity.province"
        TEXT district "CampaignEntity.district"
        TEXT populatedCenter "CampaignEntity.populatedCenter (nullable)"
        TEXT interventions "JSON List<Intervention>"
        TEXT screenings "JSON Map<String, List<String>>"
        TEXT freeTextScreenings "JSON Map<String, String>"
        TEXT surveyIds "JSON List<String>"
        INTEGER position "CampaignEntity.position"
    }

    cancer_types {
        TEXT id PK "CancerTypeEntity.id"
        TEXT name "CancerTypeEntity.name"
        TEXT colorHex "CancerTypeEntity.colorHex (nullable)"
        TEXT exams "JSON List<ExamColumn>"
        INTEGER position "CancerTypeEntity.position"
    }

    surveys {
        TEXT id PK "SurveyEntity.id"
        TEXT name "SurveyEntity.name"
        TEXT questions "JSON List<QuestionColumn>"
    }

    consent_templates {
        TEXT id PK "ConsentTemplateEntity.id"
        TEXT version "ConsentTemplateEntity.version"
        TEXT role "SELF | GUARDIAN"
        TEXT legalText "ConsentTemplateEntity.legalText"
        TEXT plainText "ConsentTemplateEntity.plainText"
    }

    workdays {
        TEXT id PK "WorkdayEntity.id (enviado como clientId en WorkdayDto)"
        TEXT userId "WorkdayEntity.userId"
        INTEGER openedAtMillis "WorkdayEntity.openedAtMillis"
        INTEGER closedAtMillis "WorkdayEntity.closedAtMillis (nullable)"
        TEXT syncState "PENDING | SYNCED | FAILED"
    }

    records {
        TEXT id PK "RecordEntity.id (enviado como clientId en RecordDto)"
        TEXT userId "RecordEntity.userId"
        TEXT campaignId FK "RecordEntity.campaignId"
        TEXT workdayId FK "RecordEntity.workdayId"
        TEXT form "ADULT | CHILD | AWARENESS"
        TEXT dni "RecordEntity.dni"
        TEXT fullName "RecordEntity.fullName"
        TEXT phone "RecordEntity.phone"
        TEXT sex "FEMALE | MALE (nullable)"
        INTEGER age "RecordEntity.age (nullable)"
        REAL weightKg "RecordEntity.weightKg (nullable)"
        INTEGER heightCm "RecordEntity.heightCm (nullable)"
        TEXT insurance "SIS | ESSALUD | OTHER (nullable)"
        TEXT guardianName "RecordEntity.guardianName (nullable)"
        TEXT extraContactName "RecordEntity.extraContactName (nullable)"
        TEXT extraPhone "RecordEntity.extraPhone (nullable)"
        TEXT priorSymptoms "RecordEntity.priorSymptoms (nullable)"
        INTEGER testTaken "Boolean (nullable)"
        TEXT screeningResult "NEGATIVE | SUSPECTED | POSITIVE (nullable)"
        TEXT medicalIndication "RecordEntity.medicalIndication (nullable)"
        INTEGER followUp "Boolean (0/1)"
        INTEGER appliesSepa "Boolean (0/1)"
        TEXT examsTaken "JSON List<String>"
        TEXT observationText "RecordEntity.observationText (nullable)"
        TEXT audioPath "Ruta local archivo audio (nullable)"
        INTEGER audioDurationMs "Duracion en ms (nullable)"
        INTEGER audioUploaded "Boolean (0/1)"
        TEXT transcription "Actualizado desde RecordStatusDto.transcription"
        TEXT surveyAnswers "JSON Map<String, List<String>>"
        TEXT consentStatus "PENDING | SIGNED | REFUSED"
        TEXT consentTemplateId "RecordEntity.consentTemplateId (nullable)"
        TEXT consentTemplateVersion "RecordEntity.consentTemplateVersion (nullable)"
        TEXT consentSignerName "RecordEntity.consentSignerName (nullable)"
        TEXT consentSignerRole "SELF | GUARDIAN (nullable)"
        TEXT signaturePath "Ruta local archivo PNG (nullable)"
        INTEGER signatureUploaded "Boolean (0/1)"
        INTEGER consentDecidedAtMillis "Epoch millis (nullable)"
        TEXT status "Estado local de la ficha"
        TEXT remoteSepa "Actualizado desde RecordStatusDto.sepaStatus"
        TEXT syncState "PENDING | SYNCED | FAILED"
        INTEGER createdAtMillis "Epoch millis"
        INTEGER updatedAtMillis "Epoch millis"
    }
```

---

## 3. Matriz de Mapeo entre el Backend PostgreSQL, los DTOs JSON y las Tablas del APK

Esta tabla sirve como guía de referencia rápida para el trabajo conjunto entre el equipo Backend/Web y el desarrollador de la App Móvil:

| Tabla en PostgreSQL (`database/schema.sql`) | Tabla en Room SQLite (`app-debug.apk`) | Contrato JSON de Sincronización (`shared/mobile-dtos.ts`) | Dirección y Endpoint REST |
| :--- | :--- | :--- | :--- |
| `campanas` + `campana_actividades` + `cat_cecos` + `cat_tipos_campana` | `campaigns` | `CampaignDto` (dentro de `SyncResponseDto.campaigns`) | **Backend → APK**<br/>`GET /api/mobile/sync/pull` |
| `cat_tipos_tamizaje` + `cat_tamizaje_examenes` | `cancer_types` | `CancerTypeDto` + `ExamDto` (dentro de `SyncResponseDto.cancerTypes`) | **Backend → APK**<br/>`GET /api/mobile/sync/pull` |
| `cat_encuestas` + `cat_encuesta_preguntas` | `surveys` | `SurveyDto` + `QuestionDto` (dentro de `SyncResponseDto.surveys`) | **Backend → APK**<br/>`GET /api/mobile/sync/pull` |
| `cat_plantillas_consentimiento` | `consent_templates` | `ConsentTemplateDto` (dentro de `SyncResponseDto.consentTemplates`) | **Backend → APK**<br/>`GET /api/mobile/sync/pull` |
| `workdays` | `workdays` | `WorkdayDto` | **APK → Backend**<br/>`PUT /api/mobile/workdays/:clientId` |
| `registros_beneficiarios` | `records` | `RecordDto` (envío de ficha)<br/>`RecordStatusDto` (retorno de `sepaStatus` y `transcription`) | **APK ↔ Backend**<br/>`PUT /api/mobile/records/:clientId`<br/>`GET /api/mobile/sync/pull` |
| `registros_beneficiarios.signature_base64` | `records.signaturePath` | Binario `image/png` o JSON `{ signatureBase64 }` | **APK → Backend**<br/>`PUT /api/mobile/records/:clientId/signature` |
| `registros_beneficiarios.audio_base64` y `transcription` | `records.audioPath` y `transcription` | Audio binario + query `?durationMs=` → retorna `transcription` | **APK ↔ Backend**<br/>`PUT /api/mobile/records/:clientId/audio` |

---

## 4. Reglas Críticas de Integración que Ambos Equipos Deben Respetar

1. **Identificadores generados en el cliente (`client_id`)**:
   - Tanto las jornadas (`workdays.client_id`) como las fichas de pacientes (`registros_beneficiarios.client_id`) utilizan el UUID o identificador generado offline por el dispositivo Android.
   - Los endpoints `PUT /api/mobile/workdays/:clientId` y `PUT /api/mobile/records/:clientId` son **idempotentes (UPSERT)**: si la tableta reintenta enviar la misma ficha por corte de señal, el backend actualiza el registro existente sin duplicar al paciente.
2. **Consolidación transparente de Caravanas para el APK**:
   - En PostgreSQL, las campañas de tipo **Caravanas** guardan su detalle diario en la tabla hija `campana_actividades` (donde cada día tiene sus propios tamizajes, encuestas, distrito y centro de salud).
   - Como la tabla `campaigns` del APK es plana, el backend fusiona automáticamente todas las pruebas (`screenings`) y encuestas (`surveyIds`) de los días de la caravana al responder en `GET /api/mobile/sync/pull`. Así el APK recibe todas las pruebas habilitadas sin necesidad de modificar su esquema Room.
3. **Sincronización del Estado SEPA y Transcripciones de Voz**:
   - El backend proyecta las confirmaciones de SEPA y las transcripciones en `recordStatuses`. La cola local no acredita recepción.
   - El método `DefaultCampaignRepository.applyRecordStatuses` del APK lee ese arreglo y actualiza las columnas `sepaStatus` y `transcription` en la tabla local `records` usando `clientId` como llave.
4. **Valores de Enumeración Estrictos**:
   - `form`: `'ADULT'` | `'CHILD'` | `'AWARENESS'`
   - `insurance`: `'SIS'` | `'ESSALUD'` | `'OTHER'`
   - `screening_result`: `'NEGATIVE'` | `'SUSPECTED'` | `'POSITIVE'`
   - `consent_status`: `'PENDING'` | `'SIGNED'` | `'REFUSED'`
   - `sepa_status`: `'NOT_ELIGIBLE'` | `'PENDING_SEND'` | `'SENT'` | `'ENROLLED'` | `'REJECTED'`
