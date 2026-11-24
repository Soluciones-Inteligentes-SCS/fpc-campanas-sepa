# Manual Técnico y de Arquitectura
**Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA**  
**Fundación Peruana de Cáncer**  
**Versión:** 1.0  

---

## 1. Alcance del Documento

Este documento detalla la arquitectura de software, el modelo de datos relacional, las reglas de negocio y el catálogo de servicios REST que conforman el **Módulo Web de Gestión de Campañas y Derivación al Programa SEPA**, así como su capa de interoperabilidad con el aplicativo móvil Android utilizado en campo (`pe.fpc.campanas`).

---

## 2. Arquitectura de la Solución

La plataforma está construida bajo un esquema desacoplado en tres niveles: presentación web, capa de servicios REST con contratos tipados compartidos y persistencia relacional.

```mermaid
flowchart LR
    subgraph Clientes["Canales de Operación"]
        WEB["Portal Web de Gestión\n(Next.js 14 / React 18 / TypeScript)"]
        APP["Aplicativo Móvil de Campo\n(Android / Room SQLite)"]
    end

    subgraph Servicios["Capa de Servicios y Reglas de Negocio"]
        API["Servidor API REST\n(Node.js / Express / TypeScript)"]
        CONTRATOS["Contratos de Datos Compartidos\n(shared/mobile-dtos.ts)"]
        GEO["Catálogo Territorial RENIPRESS\n(25 Regiones / 16,623 IPRESS)"]
    end

    subgraph Datos["Persistencia"]
        PG[("Base de Datos PostgreSQL\n(database/schema.sql)")]
    end

    WEB <-->|"HTTPS / JSON\n(/api/web/*)"| API
    APP <-->|"HTTPS / JSON & Binarios\n(/api/mobile/*)"| API
    API --- CONTRATOS
    API --- GEO
    API <--> PG
```

### 2.1 Componentes Tecnológicos

| Componente | Tecnología | Ruta Principal | Descripción Funcional |
| :--- | :--- | :--- | :--- |
| **Frontend Web** | Next.js 14.2, React 18, TypeScript 5, SheetJS (`xlsx`) | `frontend/src/app/` | Interfaz de usuario para monitoreo del embudo SEPA, gestión de campañas y caravanas, administración del padrón de beneficiarios, visor cartográfico y mantenimiento de catálogos. |
| **Backend API** | Node.js 22 LTS, Express 4, TypeScript 5 | `backend/src/server.ts` | Motor de reglas de negocio, consolidación de actividades de caravanas, cálculo de elegibilidad SEPA, procesamiento de importaciones y exposición de servicios para web y móvil. |
| **Catálogo Territorial** | GeoJSON / JSON indexado | `backend/src/map-establecimientos.json` | Base territorial sincronizada con el visor cartográfico nacional (25 departamentos, 196 provincias, 1,874 distritos y 16,623 establecimientos de salud registrados en RENIPRESS/SUSALUD). |
| **Contratos de Interfaz** | TypeScript Interfaces | `shared/mobile-dtos.ts` | Definición formal de las 14 estructuras de intercambio de datos entre el servidor central y la aplicación móvil Android. |
| **Esquema de Base de Datos** | PostgreSQL 15+ | `database/schema.sql` | Definición DDL de tablas maestras, planificación territorial, cronograma de caravanas, jornadas móviles, padrón clínico y auditoría de derivación SEPA. |
| **Especificación OpenAPI** | OpenAPI 3.0.3 / Swagger UI | `backend/src/openapi.ts` | Documentación técnica ejecutable de los servicios REST, disponible en el servidor backend bajo la ruta `/api-docs`. |

---

## 3. Estructura del Repositorio

```text
campañas SEPA/
├── database/
│   └── schema.sql                       # Script DDL PostgreSQL (esquema relacional completo)
├── shared/
│   └── mobile-dtos.ts                   # Contratos de transferencia de datos (Web <-> API <-> Android)
├── backend/
│   ├── package.json                     # Dependencias y scripts del servidor REST
│   ├── tsconfig.json                    # Configuración del compilador TypeScript
│   └── src/
│       ├── server.ts                    # Controladores REST y lógica de negocio
│       ├── openapi.ts                   # Definición OpenAPI 3.0.3 para Swagger UI (/api-docs)
│       ├── seed-data.ts                 # Datos maestros iniciales y estado base
│       └── map-establecimientos.json    # Catálogo nacional de ubigeos y 16,623 establecimientos
├── frontend/
│   ├── package.json                     # Dependencias Next.js, React y SheetJS (xlsx)
│   ├── public/
│   │   └── logo-fundacion.png           # Activo gráfico institucional
│   └── src/app/
│       ├── layout.tsx                   # Estructura raíz y carga tipográfica
│       ├── globals.css                  # Hoja de estilos y variables del sistema visual
│       └── page.tsx                     # Implementación de las 5 vistas operativas y modales
└── 02-DOCS/
    ├── MANUAL_TECNICO_SISTEMA.md        # Copia versionada del presente manual técnico
    └── MANUAL_USUARIO_FUNCIONALIDADES.md# Copia versionada del manual de usuario
```

---

## 4. Modelo de Datos Relacional ([schema.sql](file:///d:/proyectos/campañas%20SEPA/database/schema.sql))

El diseño de base de datos normaliza la operación web y mantiene correspondencia directa con las tablas locales (`campanas.db`) del aplicativo móvil.

### 4.1 Entidades de Catálogo y Configuración
- **`usuarios`**: Almacena las cuentas de acceso con sus roles (`Administrador`, `Coordinador`, `Promotor`) y estado de vigencia.
- **`desafio_otp_movil`**: Registra los códigos temporales de verificación en dos pasos utilizados por el aplicativo móvil (`challenge_id`, `codigo_otp`, `expira_en`).
- **`tipos_campana`**: Define las modalidades permitidas y el indicador booleano `es_caravana`, que determina si la campaña se estructura en actividades por día.
- **`centros_costo`**: Catálogo de códigos CECO, siglas de proyecto y descripción financiera.
- **`tipos_tamizaje` y `subdetalles_tamizaje`**: Relación maestro-detalle entre líneas oncológicas (por ejemplo, `MAMA`, `CUELLO_UTERINO`, `PROSTATA`, `INFANTIL`) y sus exámenes asociados (`pap`, `prueba_vph`, `mamografia`, `psa`, etc.).
- **`encuestas`, `encuesta_preguntas` y `encuesta_opciones`**: Estructura jerárquica para cuestionarios de sensibilización con preguntas de selección simple o múltiple.
- **`plantillas_consentimiento`**: Versionado de textos legales de consentimiento informado diferenciados por rol del firmante (`SELF` para paciente adulto y `GUARDIAN` para tutor o apoderado).
- **`centros_salud`**: Registro de establecimientos referentes indexados por departamento, provincia, distrito y código RENIPRESS/MINSA.

### 4.2 Entidades de Planificación de Campañas
- **`campanas`**: Tabla principal de campañas. Registra el vínculo financiero, tipo, rango de fechas, ubicación geográfica, establecimiento de salud referente, visibilidad en aplicativo móvil (`visible_app`) y banderas operativas (`registro_beneficiarios`, `consentimiento`, `resultados`).
- **`campana_tamizajes` y `campana_encuestas`**: Tablas asociativas que definen qué exámenes y encuestas están habilitados en una campaña estándar.
- **`campana_actividades`**: Almacena la programación diaria de las campañas de tipo **Caravana** (número de día, denominación de la actividad, intervenciones, tamizajes, encuestas, territorio, centro de salud referente y fechas específicas de cada jornada).

### 4.3 Entidades Clínicas y de Derivación SEPA
- **`jornadas_movil`**: Bitácora de apertura y cierre de turnos de atención por dispositivo móvil (`client_id`, `device_id`, `opened_at`, `closed_at`).
- **`beneficiarios_registros`**: Tabla transaccional del padrón clínico. Consolida:
  - Identificación y demografía: `dni`, `full_name`, `phone`, `sex`, `age`, `insurance` (`SIS`, `ESSALUD`, `OTHER`).
  - Datos antropométricos y pediátricos: `weight_kg`, `height_cm`, `guardian_name`, `extra_contact_name`, `extra_phone`, `prior_symptoms`.
  - Evaluación clínica: `test_taken`, `screening_result` (`NEGATIVE`, `SUSPECTED`, `POSITIVE`), `medical_indication`, `follow_up`, `applies_sepa`, `observation_text`.
  - Respaldo documental y multimedia: `consent_status` (`PENDING`, `SIGNED`, `REFUSED`), `signature_base64`, `audio_base64`, `audio_duration_ms`, `transcription`.
  - Estado de derivación SEPA (`sepa_status`): `NOT_ELIGIBLE`, `PENDING_SEND`, `SENT`, `ENROLLED`, `REJECTED`.
- **`beneficiario_examen_resultados`**: Almacena el resultado individual (`NEGATIVE`, `SUSPECTED`, `POSITIVE`) por cada prueba específica practicada al beneficiario.

---

## 5. Reglas de Negocio e Interoperabilidad Móvil

### 5.1 Consolidación de Caravanas y Proyección hacia el Aplicativo Móvil
En el portal web, una campaña de tipo **Caravanas** se compone de múltiples registros en `actividades` (Día 1, Día 2, Día $N$), donde cada día puede desarrollarse en un distrito o establecimiento distinto y con diferentes pruebas de tamizaje.

Al momento de guardar una caravana o cuando el aplicativo móvil solicita el catálogo activo mediante `GET /api/mobile/sync/pull`:
1. El servidor agrega el conjunto de intervenciones (`SCREENING`, `AWARENESS`), la unión de todos los exámenes por tipo de cáncer (`screenings`) y la unión de todas las encuestas (`surveyIds`) declaradas a lo largo de los días de la caravana.
2. Calcula automáticamente la fecha de inicio de la campaña a partir del primer día programado y la fecha de cierre a partir del último día.
3. Proyecta el resultado en la estructura `CampaignDto` que consume la base de datos local Room del dispositivo Android.

### 5.2 Determinación del Público y Tipo de Ficha
- **En el Portal Web**: La función `getCampaignAudienceLabel` inspecciona las líneas de tamizaje activas en la campaña (o en las actividades de la caravana). Si coexisten tamizajes de adultos y el tamizaje `INFANTIL`, la interfaz presenta la clasificación **`Adulto y Pediátrico`**; si solo incluye `INFANTIL`, muestra **`Pediátrico`**; si solo incluye líneas de adultos, muestra **`Adulto`**; y si únicamente comprende charlas o encuestas, muestra **`Sensibilización`**.
- **En el Contrato Móvil (`CampaignDto.form`)**: Mantiene estrictamente los tres valores de enumeración admitidos por el serializador Kotlin del APK (`ADULT`, `CHILD`, `AWARENESS`) para evitar excepciones de deserialización en el cliente Android.

### 5.3 Cálculo Automático de Resultado Global y Elegibilidad SEPA
Cuando un coordinador edita los resultados por examen de un beneficiario (`PUT /api/web/beneficiarios/:clientId`) o cuando se recibe una ficha desde campo (`PUT /api/mobile/records/:clientId`):
1. **Regla de precedencia clínica**:
   - Si al menos un examen tiene resultado `POSITIVE`, el resultado global del paciente se establece en `POSITIVE`.
   - En su defecto, si al menos un examen tiene resultado `SUSPECTED`, el resultado global se establece en `SUSPECTED`.
   - Si todos los exámenes practicados son `NEGATIVE`, el resultado global es `NEGATIVE`.
2. **Transición de estado SEPA**:
   - Todo paciente con resultado global `POSITIVE` o `SUSPECTED` queda marcado con `appliesSepa = true` y, si no había sido enviado previamente, pasa automáticamente al estado `PENDING_SEND` (*Por enviar*).
   - Cuando el coordinador selecciona un grupo de pacientes elegibles y ejecuta la derivación (`POST /api/web/sepa/derivar`), los registros transicionan a `SENT` (*Enviado a cola SEPA*) o `ENROLLED` (*Enrolado en Programa SEPA*).
   - Estos estados se exponen en el arreglo `recordStatuses` del endpoint `GET /api/mobile/sync/pull`, permitiendo que la tableta Android actualice el estado del paciente en su almacenamiento local.

---

## 6. Especificación de Servicios REST

El servidor backend expone su documentación técnica interactiva (Swagger UI) en `http://localhost:4000/api-docs` y el documento JSON OpenAPI 3.0.3 en `http://localhost:4000/api-docs.json`.

### 6.1 Servicios para el Portal Web (`/api/web/*`)

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/web/bootstrap` | Retorna los indicadores principales (`kpis`), las cinco etapas del embudo (`embudo`), el árbol nacional de ubigeos del mapa (`ubigeoMapa`) y el estado de campañas, padrón y catálogos. |
| `GET` | `/api/web/establecimientos` | Consulta paginada sobre los 16,623 establecimientos de salud del mapa nacional, filtrable por `region`, `provincia`, `distrito` y texto libre `q`. |
| `POST` | `/api/web/campanas` | Registra una nueva campaña estándar o caravana multidía. |
| `PUT` | `/api/web/campanas/:id` | Actualiza los datos generales, tamizajes, territorio o cronograma de actividades de una campaña existente. |
| `PUT` | `/api/web/beneficiarios/:clientId` | Actualiza los resultados por examen, indicador de seguimiento y estado de consentimiento de un beneficiario. |
| `POST` | `/api/web/beneficiarios/import` | Procesa e inserta un lote de beneficiarios validado desde la plantilla oficial Excel (`.xlsx`, `.xls`) o CSV (`.csv`). |
| `POST` | `/api/web/sepa/derivar` | Actualiza en bloque el estado SEPA (`SENT` o `ENROLLED`) de los beneficiarios seleccionados. |
| `POST` / `PATCH` | `/api/web/catalogos/usuarios` | Creación y activación/desactivación de usuarios del sistema. |
| `POST` / `PATCH` | `/api/web/catalogos/tipos-campana` | Creación y activación/desactivación de tipos de campaña. |
| `POST` / `PATCH` | `/api/web/catalogos/tamizajes` | Creación y activación/desactivación de líneas de tamizaje y sus exámenes. |
| `POST` | `/api/web/catalogos/cecos` | Registro de nuevos vínculos financieros (Centro de Costo y Proyecto). |
| `POST` | `/api/web/catalogos/encuestas` | Creación de nuevas encuestas de sensibilización con sus respectivas preguntas y opciones. |

### 6.2 Servicios de Interoperabilidad Móvil (`/api/mobile/*`)

| Método | Endpoint | Contrato Principal | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/mobile/auth/login` | `LoginResponseDto` | Autenticación inicial por correo y contraseña; genera un desafío OTP (`challengeId`). |
| `POST` | `/api/mobile/auth/verify-otp` | `VerifyOtpResponseDto` | Verificación del código OTP de 6 dígitos; emite `accessToken`, `refreshToken` y `UserDto`. |
| `POST` | `/api/mobile/auth/resend-otp` | `LoginResponseDto` | Reenvío de código OTP para una sesión en proceso de verificación. |
| `POST` | `/api/mobile/auth/logout` | HTTP 204 | Cierre de sesión del dispositivo móvil. |
| `GET` | `/api/mobile/sync/pull` | `SyncResponseDto` | Descarga de campañas activas y visibles en móvil, tamizajes, encuestas, plantillas de consentimiento y estados de derivación SEPA. |
| `PUT` | `/api/mobile/workdays/:clientId` | `WorkdayDto` | Sincronización de apertura y cierre de jornada de trabajo del promotor. |
| `PUT` | `/api/mobile/records/:clientId` | `RecordDto` | Recepción de ficha clínica registrada en tableta Android. |
| `PUT` | `/api/mobile/records/:clientId/signature` | `image/png` / Base64 | Recepción de la firma digitalizada del consentimiento informado. |
| `PUT` | `/api/mobile/records/:clientId/audio` | Audio binario | Recepción de nota de voz clínica y generación de transcripción asociada al registro. |
| `POST` | `/api/mobile/records/:clientId/sepa-referral` | `{ status: 'SENT' }` | Solicitud directa de derivación al Programa SEPA enviada desde el aplicativo móvil. |

---

## 7. Procedimiento de Instalación y Despliegue

### 7.1 Requisitos del Entorno
- **Runtime**: Node.js `v20.x` o `v22.x` LTS.
- **Gestor de paquetes**: `npm` `v10+`.
- **Base de datos (entorno productivo)**: PostgreSQL `15` o superior ejecutando el script `database/schema.sql`.

### 7.2 Ejecución en Entorno de Desarrollo

1. **Servicio Backend (`Puerto 4000`)**:
   ```powershell
   cd "d:\proyectos\campañas SEPA\backend"
   npm install
   npm run dev
   ```
   - API base: `http://localhost:4000`
   - Consola técnica Swagger UI: `http://localhost:4000/api-docs`

2. **Aplicación Frontend (`Puerto 3000`)**:
   ```powershell
   cd "d:\proyectos\campañas SEPA\frontend"
   npm install
   npm run dev
   ```
   - Portal Web: `http://localhost:3000`

### 7.3 Compilación para Producción

```powershell
# Compilar Backend TypeScript a JavaScript (backend/dist)
cd "d:\proyectos\campañas SEPA\backend"
npm run build
npm run start

# Compilar Frontend Next.js optimizado (frontend/.next)
cd "d:\proyectos\campañas SEPA\frontend"
npm run build
npm run start
```
