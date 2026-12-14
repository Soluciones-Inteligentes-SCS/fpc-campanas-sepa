# Fundación Peruana de Cáncer — Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA

[Integración y decisiones pendientes con SEPA](02-DOCS/INTEGRACION_SEPA.md) · [OpenAPI externo v1.0.0](02-DOCS/campanas.openapi.yaml) · [Migración PostgreSQL](database/POSTGRES.md)

Los PDF originales describen la versión previa del sistema. Para derivaciones y persistencia consulte los documentos anteriores.

![Fundación Peruana de Cáncer](./logo-fundacion.png)

Plataforma integral para la planificación territorial de campañas preventivas y caravanas regionales, gestión del padrón clínico de beneficiarios, derivación trazable al **Programa SEPA** y sincronización bidireccional con el aplicativo móvil Android utilizado en campo (`pe.fpc.campanas`).

---

## Tabla de Contenidos

1. [Descripción General](#1-descripción-general)
2. [Módulos del Portal Web](#2-módulos-del-portal-web)
3. [Arquitectura y Stack Tecnológico](#3-arquitectura-y-stack-tecnológico)
4. [Estructura del Repositorio](#4-estructura-del-repositorio)
5. [Documentación Oficial (PDF y Markdown)](#5-documentación-oficial-pdf-y-markdown)
6. [Requisitos e Instalación Local](#6-requisitos-e-instalación-local)
7. [Catálogo de APIs REST y Swagger UI](#7-catálogo-de-apis-rest-y-swagger-ui)

---

## 1. Descripción General

El sistema unifica la operación en sede de la **Fundación Peruana de Cáncer (FPC)** con el trabajo offline-first de los promotores en campo:

- **Planificación de Campañas Estándar y Caravanas Multidía**: Configuración de vínculo financiero (CECO / Proyecto), visibilidad en aplicativo móvil, intervenciones (*Tamizaje* y *Sensibilización y Concientización*), exámenes por línea de cáncer, cuestionarios y ubicación territorial sincronizada con los **16,623 establecimientos de salud** a nivel nacional (25 regiones, 196 provincias y 1,874 distritos).
- **Clasificación Automática de Ficha Clínica**: Identificación dinámica del público objetivo (*Adulto*, *Pediátrico*, *Adulto y Pediátrico* o *Sensibilización*) e inferencia de contratos para el aplicativo móvil.
- **Embudo Clínico y Derivación al Programa SEPA**: Trazabilidad de extremo a extremo desde el registro de participantes y evaluación clínica hasta la detección de casos con sospecha o diagnóstico positivo, envío a la cola de contacto del Call Center SEPA y confirmación de enrolamiento.
- **Interoperabilidad 100% Compatible con el Aplicativo Móvil (`pe.fpc.campanas`)**: Implementa los 14 contratos DTO de `kotlinx.serialization` y se sincroniza con las 6 tablas locales Room SQLite (`campanas.db`) del APK Android.

---

## 2. Módulos del Portal Web

| Módulo | Funcionalidades Principales |
| :--- | :--- |
| **1. Panorama y embudo SEPA** | Seis etapas desde la captación hasta los pacientes activos, contacto efectivo, pérdidas y atribución por campaña. |
| **2. Campañas** | Creación y edición de campañas estándar y caravanas organizadas con detalle propio por cada día (intervenciones, pruebas de tamizaje, encuestas, región, provincia, distrito, centro poblado, establecimiento de salud y fechas), buscador con botón de limpieza de filtros e impresión de formatos oficiales de encuestas. |
| **3. Padrón y derivación SEPA** | Validación de evidencia, envío por lotes, seguimiento y enrolamiento confirmado por SEPA. |
| **4. Cobertura territorial** | Visor cartográfico integrado con cobertura sobre los 16,623 establecimientos de salud registrados en RENIPRESS / SUSALUD. |
| **5. Catálogos y mantenimiento** | Administración de usuarios (Administradores, Coordinadores y Promotores), tipos de campaña, líneas de tamizaje y subdetalles, vínculos financieros (CECO) y cuestionarios de sensibilización. |

---

## 3. Arquitectura y Stack Tecnológico

```mermaid
flowchart LR
    subgraph Campo["Operación en Campo"]
        APK["App Móvil Android\n(pe.fpc.campanas)\nRoom SQLite (campanas.db)"]
    end

    subgraph Backend["Servidor Central API REST"]
        API["Node.js + Express + TypeScript\nSwagger OpenAPI 3.0 (/api-docs)"]
        DTO["Contratos Tipados\n(shared/mobile-dtos.ts)"]
        GEO["Catálogo Territorial\n(25 Regiones / 16,623 IPRESS)"]
    end

    subgraph Web["Sede Central FPC & SEPA"]
        NEXT["Portal Web de Gestión\nVite + React 19 + shadcn (Base UI)"]
        DB[("PostgreSQL 16\n(backend/src/db/001.sql)")]
    end

    APK <-->|"/api/mobile/*"| API
    NEXT <-->|"/api/web/*"| API
    API --- DTO
    API --- GEO
    API <--> DB
    API <-->|HTTPS y credencial de servicio| SEPA[Prospectos en SEPA]
```

- **Frontend**: Vite, React 19, TypeScript, Tailwind CSS 4, shadcn sobre Base UI, TanStack Query y Table, React Router 7, SheetJS (`xlsx`). Comparte el sistema de diseño «Síntesis» (tokens, tipografía Onest y componentes `components/ds`) con el repositorio hermano `fpc-front`.
- **Backend**: Node.js 22 LTS, Express 4, TypeScript 5, `swagger-ui-express` (OpenAPI 3.0.3).
- **Base de datos** · PostgreSQL 16 para la integración, JSON para la demostración local.

---

## 4. Estructura del Repositorio

```text
fpc-campanas-sepa/
├── database/
│   └── schema.sql                              # DDL PostgreSQL (13 tablas relacionales e índices)
├── shared/
│   └── mobile-dtos.ts                          # 14 interfaces DTO compartidas con el APK Android
├── backend/
│   ├── package.json                            # Scripts y dependencias del servidor API
│   ├── tsconfig.json                           # Configuración TypeScript estricta
│   └── src/
│       ├── server.ts                           # Controladores REST (/api/web/* y /api/mobile/*)
│       ├── openapi.ts                          # Especificación OpenAPI 3.0.3 para Swagger UI
│       ├── seed-data.ts                        # Datos iniciales de campañas, catálogos y padrón
│       └── map-establecimientos.json           # 25 regiones, 196 provincias, 1,874 distritos y 16,623 IPRESS
├── frontend/
│   ├── package.json                            # Scripts y dependencias (Vite, React 19, shadcn/Base UI, SheetJS)
│   ├── Dockerfile · nginx.conf                 # Compilación estática servida por nginx en el puerto 3000
│   ├── public/                                 # Logotipos de la Fundación Peruana de Cáncer
│   └── src/
│       ├── api/                                # Cliente HTTP, tipos y endpoints de /api/web
│       ├── components/ds/ · components/ui/     # Sistema de diseño «Síntesis» y primitivos shadcn (copiados de fpc-front)
│       ├── components/                         # Barra de navegación, filtros, embudo, menú «Agregar prueba», derivación
│       ├── lib/                                # Formatos, reglas de dominio, derivados y lectura de Excel
│       ├── pages/                              # Una pantalla por ruta (P-01 a P-22)
│       └── router.tsx                          # Rutas por rol, con carga diferida por pantalla
├── 02-DOCS/                                    # Documentación técnica, funcional y diagramas en Markdown y PDF
├── Manual_Usuario_Campanas_SEPA.pdf            # Manual de Usuario en formato PDF listo para impresión
├── Manual_Tecnico_Campanas_SEPA.pdf            # Manual Técnico y de Arquitectura en formato PDF
└── Diagrama_Base_Datos_Campanas_SEPA.pdf       # Diagrama Entidad-Relación (PostgreSQL + Room SQLite) en PDF
```

---

## 5. Documentación Oficial (PDF y Markdown)

El repositorio incluye los manuales ejecutivos y diagramas de arquitectura tanto en formato **PDF** como en **Markdown**:

- **Manual de Usuario y Guía de Funcionalidades**:
  - [Manual_Usuario_Campanas_SEPA.pdf](./Manual_Usuario_Campanas_SEPA.pdf) | [Versión Markdown](./02-DOCS/MANUAL_USUARIO_FUNCIONALIDADES.md)
- **Manual Técnico y de Arquitectura del Sistema**:
  - [Manual_Tecnico_Campanas_SEPA.pdf](./Manual_Tecnico_Campanas_SEPA.pdf) | [Versión Markdown](./02-DOCS/MANUAL_TECNICO_SISTEMA.md)
- **Diagrama de Base de Datos y Modelo Entidad-Relación (Backend PostgreSQL + APK Room SQLite)**:
  - [Diagrama_Base_Datos_Campanas_SEPA.pdf](./Diagrama_Base_Datos_Campanas_SEPA.pdf) | [Versión Markdown](./02-DOCS/DIAGRAMA_BASE_DATOS.md)

---

## 6. Requisitos e Instalación Local

### Requisitos Previos
- **Node.js**: `v20.x` o `v22.x` LTS
- **npm**: `v10+`

### 1. Iniciar el Servidor Backend (`http://localhost:4000`)

```bash
cd backend
npm install
npm run dev
```

- **API Base**: `http://localhost:4000`
- **Documentación Interactiva Swagger UI**: `http://localhost:4000/api-docs`
- **Especificación OpenAPI JSON**: `http://localhost:4000/api-docs.json`

### 2. Iniciar el Portal Web Frontend (`http://localhost:3000`)

En una segunda terminal:

```bash
cd frontend
npm install
npm run dev
```

- **Portal Web**: `http://localhost:3000` (sin `VITE_API_URL`, Vite reenvía `/api` al backend local en el puerto 4000)

### 3. Compilación para Producción

```bash
# Compilar Backend
cd backend
npm run build
npm run start

# Compilar Frontend (sitio estático en dist/; VITE_API_URL o NEXT_PUBLIC_API_URL fijan la URL del backend)
cd ../frontend
npm run build
npm run preview
```

---

## 7. Catálogo de APIs REST y Swagger UI

Con el backend en ejecución, ingrese a **`http://localhost:4000/api-docs`** para visualizar y probar todos los servicios divididos en cuatro dominios:

1. **App Móvil — Autenticación OTP (`pe.fpc.campanas`)**:
   - `POST /api/mobile/auth/login`
   - `POST /api/mobile/auth/verify-otp`
   - `POST /api/mobile/auth/resend-otp`
   - `POST /api/mobile/auth/logout`
2. **App Móvil — Sincronización Pull & Push (`pe.fpc.campanas`)**:
   - `GET /api/mobile/sync/pull`
   - `PUT /api/mobile/workdays/{clientId}`
   - `PUT /api/mobile/records/{clientId}`
   - `PUT /api/mobile/records/{clientId}/signature`
   - `PUT /api/mobile/records/{clientId}/audio`
   - `POST /api/mobile/records/{clientId}/sepa-referral`
3. **Portal Web — Campañas, Beneficiarios y Derivación SEPA**:
   - `GET /api/web/bootstrap`
   - `GET /api/web/establecimientos`
   - `POST /api/web/campanas`
   - `PUT /api/web/campanas/{id}`
   - `PUT /api/web/beneficiarios/{clientId}`
   - `POST /api/web/beneficiarios/import`
   - `POST /api/web/sepa/derivar`
4. **Portal Web — Catálogos de Mantenimiento**:
   - `POST` & `PATCH` `/api/web/catalogos/usuarios`
   - `POST` & `PATCH` `/api/web/catalogos/tipos-campana`
   - `POST` & `PATCH` `/api/web/catalogos/tamizajes`
   - `POST /api/web/catalogos/cecos`
   - `POST /api/web/catalogos/encuestas`
