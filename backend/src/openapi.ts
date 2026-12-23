export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Fundación Peruana de Cáncer — API de Campañas, Programa SEPA y Sincronización Móvil',
    version: '1.1.0',
    description:
      'Especificación OpenAPI 3.0 completa de la API REST que unifica el Portal Web de Gestión de Campañas / Derivación al Programa SEPA (`/api/web/*`) y los contratos de sincronización bidireccional extraídos del aplicativo Android `pe.fpc.campanas` (`/api/mobile/*`).',
    contact: {
      name: 'Coordinación Tecnológica FPC · Programa SEPA',
    },
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Servidor Local de Desarrollo (Puerto 4000)',
    },
  ],
  tags: [
    {
      name: '1. App Móvil — Autenticación OTP (pe.fpc.campanas)',
      description:
        'Flujo de login en 2 pasos con desafío OTP (`AuthRemoteDataSource` en `app-debug.apk`). En PostgreSQL utiliza contraseña institucional y OTP por correo.',
    },
    {
      name: '2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)',
      description:
        'Contratos Kotlinx Serialization (`SyncRemoteDataSource` y `RecordRemoteDataSource`) para descarga de catálogos (`SyncResponseDto`) y envío de jornadas (`WorkdayDto`), fichas clínicas (`RecordDto`), firmas PNG, notas de voz y derivaciones SEPA.',
    },
    {
      name: '3. Portal Web — Campañas, Beneficiarios y Derivación SEPA',
      description:
        'Endpoints del módulo web para el dashboard, embudo clínico SEPA, gestión de campañas estándar y caravanas por días, padrón de beneficiarios e importación masiva.',
    },
    {
      name: '4. Portal Web — Catálogos de Mantenimiento',
      description:
        'Administración de usuarios, tipos de campaña, tipos de tamizaje (`CancerTypeDto` + `ExamDto`), centros de costo (`CostCenterDto`) y encuestas (`SurveyDto`).',
    },
  ],
  components: {
    securitySchemes: { session: {type:'http',scheme:'bearer',bearerFormat:'JWT'} },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'efarfan@fpc.pe' },
          password: { type: 'string', example: 'sepa2026' },
        },
      },
      LoginResponseDto: {
        type: 'object',
        required: ['challengeId', 'maskedEmail', 'expiresInSec', 'resendAfterSec'],
        properties: {
          challengeId: { type: 'string', format: 'uuid', example: '8f14e45f-ceea-467f-a8f7-001122334455' },
          maskedEmail: { type: 'string', example: 'ef•••@fpc.pe' },
          expiresInSec: { type: 'integer', example: 300 },
          resendAfterSec: { type: 'integer', example: 30 },
        },
      },
      VerifyOtpRequest: {
        type: 'object',
        required: ['challengeId', 'otp'],
        properties: {
          challengeId: { type: 'string', example: '8f14e45f-ceea-467f-a8f7-001122334455' },
          otp: { type: 'string', example: '482910' },
        },
      },
      UserDto: {
        type: 'object',
        required: ['id', 'name', 'email', 'role'],
        properties: {
          id: { type: 'string', example: 'u-003' },
          name: { type: 'string', example: 'Elena Farfán' },
          email: { type: 'string', example: 'efarfan@fpc.pe' },
          role: { type: 'string', example: 'PROMOTER' },
        },
      },
      VerifyOtpResponseDto: {
        type: 'object',
        required: ['accessToken', 'refreshToken', 'user'],
        properties: {
          accessToken: { type: 'string', example: 'fpc-access-9d8c7b6a' },
          refreshToken: { type: 'string', example: 'fpc-refresh-1a2b3c4d' },
          user: { $ref: '#/components/schemas/UserDto' },
        },
      },
      CostCenterDto: {
        type: 'object',
        required: ['code', 'name'],
        properties: {
          code: { type: 'string', example: '804' },
          name: { type: 'string', example: 'PROYECTO SEPA' },
        },
      },
      CampaignDto: {
        type: 'object',
        required: [
          'id',
          'name',
          'type',
          'form',
          'costCenter',
          'region',
          'province',
          'district',
          'interventions',
          'screenings',
          'surveyIds',
        ],
        properties: {
          id: { type: 'string', example: 'CAM-026' },
          name: { type: 'string', example: 'Campaña Preventiva SJL 2026' },
          type: { type: 'string', example: 'Campaña de salud' },
          form: { type: 'string', enum: ['ADULT', 'CHILD', 'AWARENESS'], example: 'ADULT' },
          costCenter: { $ref: '#/components/schemas/CostCenterDto' },
          region: { type: 'string', example: 'Lima' },
          province: { type: 'string', example: 'Lima' },
          district: { type: 'string', example: 'San Juan de Lurigancho' },
          populatedCenter: { type: 'string', nullable: true, example: 'Canto Grande' },
          interventions: {
            type: 'array',
            items: { type: 'string', enum: ['SCREENING', 'AWARENESS'] },
            example: ['SCREENING', 'AWARENESS'],
          },
          screenings: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: { type: 'string' },
            },
            example: { MAMA: ['examen_clinico', 'mamografia'], CUELLO_UTERINO: ['pap', 'ivaa'] },
          },
          freeTextScreenings: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
          surveyIds: {
            type: 'array',
            items: { type: 'string' },
            example: ['ENC-001'],
          },
        },
      },
      ExamDto: {
        type: 'object',
        required: ['id', 'name'],
        properties: {
          id: { type: 'string', example: 'mamografia' },
          name: { type: 'string', example: 'Mamografía' },
        },
      },
      CancerTypeDto: {
        type: 'object',
        required: ['id', 'name', 'exams'],
        properties: {
          id: { type: 'string', example: 'MAMA' },
          name: { type: 'string', example: 'Mama' },
          color: { type: 'string', nullable: true, example: '#E1254B' },
          exams: {
            type: 'array',
            items: { $ref: '#/components/schemas/ExamDto' },
          },
        },
      },
      QuestionDto: {
        type: 'object',
        required: ['id', 'text', 'type', 'options'],
        properties: {
          id: { type: 'string', example: 'ENC-001-1' },
          text: { type: 'string', example: '¿Se ha realizado un chequeo preventivo en los últimos 12 meses?' },
          type: { type: 'string', enum: ['SINGLE', 'MULTIPLE'], example: 'SINGLE' },
          options: {
            type: 'array',
            items: { type: 'string' },
            example: ['Sí', 'No'],
          },
        },
      },
      SurveyDto: {
        type: 'object',
        required: ['id', 'name', 'questions'],
        properties: {
          id: { type: 'string', example: 'ENC-001' },
          name: { type: 'string', example: 'Sensibilización en Prevención de Cáncer' },
          questions: {
            type: 'array',
            items: { $ref: '#/components/schemas/QuestionDto' },
          },
        },
      },
      ConsentTemplateDto: {
        type: 'object',
        required: ['id', 'version', 'role', 'title', 'bodyMarkdown'],
        properties: {
          id: { type: 'string', example: 'CONSENT-ADULT' },
          version: { type: 'string', example: '2026.1' },
          role: { type: 'string', enum: ['SELF', 'GUARDIAN'], example: 'SELF' },
          title: { type: 'string', example: 'Consentimiento Informado para Tamizaje y Derivación SEPA' },
          bodyMarkdown: { type: 'string', example: 'Autorizo a la Fundación Peruana de Cáncer...' },
        },
      },
      RecordStatusDto: {
        type: 'object',
        required: ['clientId'],
        properties: {
          clientId: { type: 'string', example: 'rec-001' },
          sepaStatus: {
            type: 'string',
            nullable: true,
            enum: ['SENT', 'ENROLLED', 'REJECTED'],
            example: 'ENROLLED',
          },
          transcription: {
            type: 'string',
            nullable: true,
            example: 'Paciente refiere antecedente materno y nódulo palpable en cuadrante superior.',
          },
        },
      },
      SyncResponseDto: {
        type: 'object',
        required: [
          'serverTime',
          'campaigns',
          'cancerTypes',
          'surveys',
          'consentTemplates',
          'recordStatuses',
        ],
        properties: {
          serverTime: { type: 'string', format: 'date-time' },
          campaigns: {
            type: 'array',
            items: { $ref: '#/components/schemas/CampaignDto' },
          },
          cancerTypes: {
            type: 'array',
            items: { $ref: '#/components/schemas/CancerTypeDto' },
          },
          surveys: {
            type: 'array',
            items: { $ref: '#/components/schemas/SurveyDto' },
          },
          consentTemplates: {
            type: 'array',
            items: { $ref: '#/components/schemas/ConsentTemplateDto' },
          },
          recordStatuses: {
            type: 'array',
            items: { $ref: '#/components/schemas/RecordStatusDto' },
          },
        },
      },
      WorkdayDto: {
        type: 'object',
        required: ['clientId', 'deviceId', 'openedAt'],
        properties: {
          clientId: { type: 'string', example: 'wd-2026-001' },
          deviceId: { type: 'string', example: 'android-tablet-fpc-01' },
          openedAt: { type: 'string', format: 'date-time' },
          closedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      RecordDto: {
        type: 'object',
        required: [
          'clientId',
          'campaignId',
          'workdayId',
          'form',
          'dni',
          'fullName',
          'phone',
          'followUp',
          'appliesSepa',
          'examsTaken',
          'surveyAnswers',
          'consentStatus',
          'createdAt',
          'updatedAt',
        ],
        properties: {
          clientId: { type: 'string', example: 'apk-901234' },
          campaignId: { type: 'string', example: 'CAM-026' },
          workdayId: { type: 'string', example: 'wd-2026-001' },
          form: { type: 'string', enum: ['ADULT', 'CHILD', 'AWARENESS'], example: 'ADULT' },
          dni: { type: 'string', example: '44981203' },
          fullName: { type: 'string', example: 'Valeria Huamán Quispe' },
          phone: { type: 'string', example: '991827364' },
          sex: { type: 'string', enum: ['FEMALE', 'MALE'], nullable: true, example: 'FEMALE' },
          age: { type: 'integer', nullable: true, example: 46 },
          weightKg: { type: 'number', nullable: true, example: 64.0 },
          heightCm: { type: 'number', nullable: true, example: 160 },
          insurance: { type: 'string', enum: ['SIS', 'ESSALUD', 'OTHER'], nullable: true, example: 'SIS' },
          guardianName: { type: 'string', nullable: true, example: null },
          extraContactName: { type: 'string', nullable: true, example: null },
          extraPhone: { type: 'string', nullable: true, example: null },
          priorSymptoms: { type: 'string', nullable: true, example: null },
          testTaken: { type: 'boolean', nullable: true, example: true },
          screeningResult: {
            type: 'string',
            enum: ['NEGATIVE', 'SUSPECTED', 'POSITIVE'],
            nullable: true,
            example: 'SUSPECTED',
          },
          medicalIndication: { type: 'string', nullable: true, example: 'Solicitar mamografía bilateral.' },
          followUp: { type: 'boolean', example: true },
          appliesSepa: { type: 'boolean', example: true },
          examsTaken: {
            type: 'array',
            items: { type: 'string' },
            example: ['examen_clinico', 'mamografia'],
          },
          observationText: { type: 'string', nullable: true, example: 'Evaluada en jornada SJL.' },
          surveyAnswers: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: { type: 'string' },
            },
            example: { 'ENC-001-1': ['Sí'] },
          },
          consentStatus: {
            type: 'string',
            enum: ['PENDING', 'SIGNED', 'REFUSED'],
            example: 'SIGNED',
          },
          consentTemplateId: { type: 'string', nullable: true, example: 'CONSENT-ADULT' },
          consentTemplateVersion: { type: 'string', nullable: true, example: '2026.1' },
          consentSignerName: { type: 'string', nullable: true, example: 'Valeria Huamán Quispe' },
          consentSignerRole: { type: 'string', enum: ['SELF', 'GUARDIAN'], nullable: true, example: 'SELF' },
          consentDecidedAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/api/mobile/auth/login': {
      post: {
        tags: ['1. App Móvil — Autenticación OTP (pe.fpc.campanas)'],
        summary: 'Paso 1: Iniciar sesión con correo y contraseña para generar desafío OTP',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Desafío OTP emitido (`LoginResponseDto`)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginResponseDto' },
              },
            },
          },
          '401': { description: 'Credenciales inválidas (`INVALID_CREDENTIALS`)' },
        },
      },
    },
    '/api/mobile/auth/verify-otp': {
      post: {
        tags: ['1. App Móvil — Autenticación OTP (pe.fpc.campanas)'],
        summary: 'Paso 2: Verificar código OTP de 6 dígitos (`482910`) y obtener tokens',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VerifyOtpRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Sesión iniciada (`VerifyOtpResponseDto`)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/VerifyOtpResponseDto' },
              },
            },
          },
          '400': { description: 'OTP inválido o expirado (`OTP_INVALID` / `OTP_EXPIRED`)' },
        },
      },
    },
    '/api/mobile/auth/resend-otp': {
      post: {
        tags: ['1. App Móvil — Autenticación OTP (pe.fpc.campanas)'],
        summary: 'Reenviar código OTP para un challengeId activo',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  challengeId: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Nuevo desafío OTP generado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginResponseDto' },
              },
            },
          },
        },
      },
    },
    '/api/mobile/auth/logout': {
      post: {
        tags: ['1. App Móvil — Autenticación OTP (pe.fpc.campanas)'],
        summary: 'Cerrar sesión del dispositivo móvil',
        responses: {
          '204': { description: 'Sesión cerrada sin contenido' },
        },
      },
    },
    '/api/mobile/auth/refresh': {
      post: {
        tags: ['1. App Móvil — Autenticación OTP (pe.fpc.campanas)'],
        summary: 'Renovar la sesión sin OTP (rota el token de renovación)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } },
            },
          },
        },
        responses: {
          '200': { description: 'Sesión nueva (`VerifyOtpResponseDto`)' },
          '401': { description: '`SESSION_REVOKED`: token vencido, revocado o cuenta desactivada' },
        },
      },
    },
    '/api/mobile/participants': {
      get: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Padrón de las campañas publicadas en la app (`ParticipantsResponseDto`), sin firmas ni audios',
        parameters: [
          { name: 'campaignIds', in: 'query', required: false, description: 'IDs separados por coma', schema: { type: 'string' } },
          { name: 'since', in: 'query', required: false, description: 'Solo fichas cambiadas desde esa fecha (más las que tienen derivaciones)', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: {
          '200': { description: 'Participantes con secciones, versiones, bloqueos, hallazgos y faltantes para SEPA' },
        },
      },
    },
    '/api/mobile/sync/pull': {
      get: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Descargar campañas activas, tamizajes, encuestas, plantillas de consentimiento y estados SEPA',
        parameters: [
          {
            name: 'since',
            in: 'query',
            required: false,
            description: 'Timestamp ISO-8601 de la última sincronización (opcional)',
            schema: { type: 'string', format: 'date-time' },
          },
        ],
        responses: {
          '200': {
            description: 'Payload completo de sincronización (`SyncResponseDto`)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SyncResponseDto' },
              },
            },
          },
        },
      },
    },
    '/api/mobile/workdays/{clientId}': {
      put: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Sincronizar apertura o cierre de jornada de trabajo (`WorkdayDto`)',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'wd-2026-001' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/WorkdayDto' },
            },
          },
        },
        responses: {
          '200': { description: 'Jornada sincronizada (`status: SYNCED`)' },
        },
      },
    },
    '/api/mobile/records/{clientId}': {
      put: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Sincronizar ficha de beneficiario registrada en la App (`RecordDto`)',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'apk-901234' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecordDto' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Ficha sincronizada y clasificada automáticamente para el embudo SEPA',
          },
        },
      },
      patch: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Editar una sola sección de una ficha (`RecordPatchDto`), de cualquier origen',
        parameters: [{ name: 'clientId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['section', 'baseVersion', 'values'],
                properties: {
                  section: { type: 'string', enum: ['document', 'identity', 'contact', 'companion', 'consent', 'exams', 'survey', 'observation'] },
                  baseVersion: { type: 'integer' },
                  values: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Ficha actualizada (`ParticipantDto`)' },
          '400': { description: 'Valores inválidos (`INVALID_PHONE`, `INVALID_DOCUMENT`, `INVALID_NAME`)' },
          '409': { description: '`SECTION_CONFLICT` con la ficha vigente, o `DUPLICATE_DOCUMENT`' },
          '423': { description: '`SECTION_LOCKED` o `FINDING_ALREADY_SENT`: ya enviado a SEPA' },
        },
      },
    },
    '/api/mobile/records/{clientId}/signature': {
      put: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Subir firma digital manuscrita del consentimiento informado (PNG binario o Base64)',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'rec-001' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  signatureBase64: {
                    type: 'string',
                    example: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA...',
                  },
                },
              },
            },
            'image/png': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        responses: {
          '200': { description: 'Firma almacenada y consentimiento marcado como SIGNED' },
          '404': { description: 'Ficha no encontrada (`RECORD_NOT_FOUND`)' },
        },
      },
    },
    '/api/mobile/records/{clientId}/audio': {
      put: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Subir nota de voz clínica y generar transcripción para `RecordStatusDto`',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'rec-001' },
          },
          {
            name: 'durationMs',
            in: 'query',
            required: false,
            schema: { type: 'integer', example: 12000 },
          },
        ],
        responses: {
          '200': { description: 'Audio procesado con transcripción generada' },
          '404': { description: 'Ficha no encontrada (`RECORD_NOT_FOUND`)' },
        },
      },
    },
    '/api/mobile/records/{clientId}/sepa-referral': {
      post: {
        security: [{session:[]}],
        tags: ['2. App Móvil — Sincronización Pull & Push (pe.fpc.campanas)'],
        summary: 'Consultar la aceptación o solicitar revisión en sede',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'rec-001' },
          },
        ],
        responses: {
          '200': {description:'Derivación recibida previamente en SEPA'},
          '202': {description:'PENDING_REVIEW. Requiere confirmación desde sede'},
          '422': {description:'Faltan resultado elegible o evidencia'},
          '404': { description: 'Ficha no encontrada (`RECORD_NOT_FOUND`)' },
        },
      },
    },
    '/api/web/bootstrap': {
      get: {
        security: [{session:[]}],
        tags: ['3. Portal Web — Campañas, Beneficiarios y Derivación SEPA'],
        summary: 'Obtener KPIs, métricas del embudo clínico SEPA y estado completo de campañas, padrón y catálogos',
        responses: {
          '200': {
            description: 'Estado consolidado del Portal Web (`kpis`, `embudo`, `store`)',
          },
        },
      },
    },
    '/api/web/campanas': {
      post: {
        security: [{session:[]}],
        tags: ['3. Portal Web — Campañas, Beneficiarios y Derivación SEPA'],
        summary: 'Crear una nueva campaña (Estándar o Caravana organizada por días)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre', 'tipo', 'cecoCodigo', 'region', 'provincia', 'distrito'],
                properties: {
                  nombre: { type: 'string', example: 'Campaña Preventiva Comas 2026' },
                  tipo: { type: 'string', example: 'Campaña de salud' },
                  cecoCodigo: { type: 'string', example: '804' },
                  visibleApp: { type: 'boolean', example: true },
                  intervenciones: {
                    type: 'array',
                    items: { type: 'string', enum: ['SCREENING', 'AWARENESS'] },
                    example: ['SCREENING', 'AWARENESS'],
                  },
                  screenings: {
                    type: 'object',
                    example: { MAMA: ['examen_clinico', 'mamografia'] },
                  },
                  surveyIds: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['ENC-001'],
                  },
                  region: { type: 'string', example: 'Lima' },
                  provincia: { type: 'string', example: 'Lima' },
                  distrito: { type: 'string', example: 'Comas' },
                  fechaInicio: { type: 'string', example: '2026-11-01' },
                  fechaFin: { type: 'string', example: '2026-11-15' },
                  estado: { type: 'string', enum: ['Activa', 'Cerrada'], example: 'Activa' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Campaña creada e inferido su formulario móvil (`ADULT`, `CHILD` o `AWARENESS`)' },
        },
      },
    },
    '/api/web/campanas/{id}': {
      put: {
        security: [{session:[]}],
        tags: ['3. Portal Web — Campañas, Beneficiarios y Derivación SEPA'],
        summary: 'Actualizar configuración, territorio, tamizajes o actividades de una campaña existente',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'CAM-026' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object' },
            },
          },
        },
        responses: {
          '200': { description: 'Campaña actualizada' },
          '404': { description: 'Campaña no encontrada (`CAMPANA_NOT_FOUND`)' },
        },
      },
    },
    '/api/web/beneficiarios/{clientId}': {
      put: {
        security: [{session:[]}],
        tags: ['3. Portal Web — Campañas, Beneficiarios y Derivación SEPA'],
        summary: 'Actualizar resultados por examen, requerimiento de seguimiento o estado de consentimiento de un beneficiario',
        parameters: [
          {
            name: 'clientId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'rec-001' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  examResults: {
                    type: 'object',
                    example: { examen_clinico: 'SUSPECTED', mamografia: 'POSITIVE' },
                  },
                  followUp: { type: 'boolean', example: true },
                  consentStatus: {type:'string',enum:['REFUSED']},
                  fullName:{type:'string'}, phone:{type:'string'}, dni:{type:'string'},
                  documentType:{type:'string',enum:['DNI','CE','CPP']},
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Beneficiario actualizado y recalculada su elegibilidad SEPA' },
          '404': { description: 'Registro no encontrado (`RECORD_NOT_FOUND`)' },
        },
      },
    },
    '/api/web/beneficiarios/import': {
      post: {
        security: [{session:[]}],
        tags: ['3. Portal Web — Campañas, Beneficiarios y Derivación SEPA'],
        summary: 'Importar lote de beneficiarios desde plantilla Excel / CSV hacia una campaña',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['campaignId', 'rows'],
                properties: {
                  campaignId: { type: 'string', example: 'CAM-026' },
                  rows: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        documento_identidad: { type: 'string', example: '46781234' },
                        nombres: { type: 'string', example: 'Claudia Salazar' },
                        telefono: { type: 'string', example: '987111222' },
                        resultado: { type: 'string', enum: ['Sospecha', 'Positivo', 'Negativo'], example: 'Sospecha' },
                        seguimiento: { type: 'string', enum: ['Sí', 'No'], example: 'Sí' },
                        consentimiento: { type: 'string', enum: ['Sí', 'No'], example: 'Sí' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Lote importado exitosamente' },
        },
      },
    },
    '/api/web/beneficiarios/{clientId}/consent': {
      post: {
        security: [{session:[]}],
        summary:'Conservar evidencia de la plantilla firmada',
        parameters:[{name:'clientId',in:'path',required:true,schema:{type:'string'}}],
        requestBody:{required:true,content:{'application/json':{schema:{
          type:'object',required:['templateId','version','signer','signedAt','signatureBase64'],
          properties:{templateId:{type:'string'},version:{type:'string'},signer:{type:'string'},
            signedAt:{type:'string',format:'date-time'},signatureBase64:{type:'string',description:'PNG base64 de hasta 2 MB'}}
        }}}},
        responses:{'200':{description:'Constancia guardada con evidenceId'},'422':{description:'Firma o metadatos inválidos'}}
      }
    },
    '/api/web/sepa/derivar': {
      post: {
        security: [{session:[]}],
        summary:'Solicitar derivaciones desde sede. El backend procesa en lotes de 50',
        requestBody:{required:true,content:{'application/json':{schema:{
          type:'object',required:['clientIds'],properties:{clientIds:{type:'array',minItems:1,maxItems:1000,items:{type:'string'}}}
        }}}},
        responses:{
          '202':{description:'Resultado local individual. La aceptación remota se consulta en bootstrap.',content:{'application/json':{
            schema:{type:'object',properties:{results:{type:'array',items:{type:'object',properties:{
              clientId:{type:'string'},state:{type:'string',enum:['QUEUED','SENDING','INCOMPLETE','ACCEPTED']},
              reasons:{type:'array',items:{type:'string'}},existing:{type:'boolean'},id:{type:'string',format:'uuid'}
            }}}}}
          }}},
          '400':{description:'Solicitud inválida'},'503':{description:'Integración sin configurar'}
        }
      }
    },
    '/api/web/sepa/{id}/{action}':{
      post:{
        security: [{session:[]}],
        summary:'Consultar o modificar una derivación. El backend agrega el actor autenticado',
        parameters:[
          {name:'id',in:'path',required:true,schema:{type:'string',format:'uuid'}},
          {name:'action',in:'path',required:true,schema:{type:'string',enum:['refresh','contact','reopen','cancel']}}
        ],
        requestBody:{content:{'application/json':{schema:{
          type:'object',description:'Para contact enviar revision y phone. Para reopen o cancel enviar revision y reason.',
          properties:{revision:{type:'string'},phone:{type:'string'},reason:{type:'string'}}
        }}}},
        responses:{'200':{description:'Resumen vigente de SEPA'},'409':{description:'Revisión desactualizada o conflicto de gestión'}}
      }
    },
    '/api/web/catalogos/usuarios': {
      post: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Registrar un nuevo usuario (Administrador, Coordinador o Promotor de App Móvil)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre', 'username'],
                properties: {
                  nombre: { type: 'string', example: 'Dr. Carlos Quispe' },
                  username: { type: 'string', example: 'cquispe@fpc.pe' },
                  rol: { type: 'string', enum: ['Administrador', 'Coordinador', 'Promotor'], example: 'Promotor' },
                  activo: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Usuario creado' },
        },
      },
    },
    '/api/web/catalogos/usuarios/{id}': {
      patch: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Activar o desactivar un usuario',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'u-003' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { activo: { type: 'boolean', example: true } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Estado del usuario actualizado' },
        },
      },
    },
    '/api/web/catalogos/tipos-campana': {
      post: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Agregar un nuevo tipo de campaña',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre'],
                properties: { nombre: { type: 'string', example: 'Jornada Corporativa' } },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Tipo de campaña creado' },
        },
      },
    },
    '/api/web/catalogos/tipos-campana/{id}': {
      patch: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Activar o desactivar un tipo de campaña',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { activo: { type: 'boolean', example: true } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Tipo de campaña actualizado' },
        },
      },
    },
    '/api/web/catalogos/tamizajes': {
      post: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Crear una nueva línea de tamizaje (`CancerTypeDto`) con sus subdetalles (`ExamDto`)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre', 'subdetalles'],
                properties: {
                  nombre: { type: 'string', example: 'Tiroides' },
                  subdetalles: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['Palpación cervical', 'Ecografía tiroidea'],
                  },
                  color: { type: 'string', example: '#0F6E56' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Tamizaje creado y disponible en `GET /api/mobile/sync/pull`' },
        },
      },
    },
    '/api/web/catalogos/tamizajes/{id}': {
      patch: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Activar o desactivar una línea de tamizaje',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'MAMA' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { activo: { type: 'boolean', example: true } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Tamizaje actualizado' },
        },
      },
    },
    '/api/web/catalogos/cecos': {
      post: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Registrar un nuevo centro de costo / vínculo financiero (`CostCenterDto`)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['codigo', 'proyecto'],
                properties: {
                  codigo: { type: 'string', example: '809' },
                  proyecto: { type: 'string', example: 'PREVENCIÓN SUR' },
                  descripcion: { type: 'string', example: 'Campañas regionales macrorregión sur' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Centro de costo creado' },
        },
      },
    },
    '/api/web/catalogos/encuestas': {
      post: {
        security: [{session:[]}],
        tags: ['4. Portal Web — Catálogos de Mantenimiento'],
        summary: 'Crear una nueva encuesta de sensibilización (`SurveyDto` + `QuestionDto`)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre', 'preguntas'],
                properties: {
                  nombre: { type: 'string', example: 'Conocimiento sobre VPH y Vacunación' },
                  preguntas: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        texto: { type: 'string', example: '¿Conoce que la vacuna contra el VPH es gratuita?' },
                        opciones: {
                          type: 'array',
                          items: { type: 'string' },
                          example: ['Sí', 'No'],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Encuesta creada y disponible en `GET /api/mobile/sync/pull`' },
        },
      },
    },
  },
};
