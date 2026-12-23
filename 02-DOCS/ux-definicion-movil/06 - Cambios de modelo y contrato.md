---
tags: [ux, movil, contrato, api, modelo]
---

# 06 — Cambios de modelo y contrato

← [[00 - Índice de la definición UX móvil]]

Lo que la experiencia de [[05 - Inventario de pantallas de la app]] necesita del servidor. Hoy `shared/mobile-dtos.ts` refleja el APK de noviembre. La web y el backend ya tienen el modelo nuevo (`frontend/src/api/types.ts`), así que la mayoría de los cambios **exponen a la app lo que ya existe**. Todo cambio de contrato se publica de forma coordinada con una versión nueva del APK (`REVIEW.md`, constitución §1.3).

## Brechas encontradas en el código actual

| Hecho | Dónde | Efecto en la app |
|---|---|---|
| `CampaignDto` no trae actividades, fechas ni los interruptores de consentimiento y resultados | `services/campana.service.ts` → `projectToMobileCampaignDto` | No se puede preseleccionar la actividad ni armar los pasos por actividad (P45 de la app) |
| `RecordDto` tiene un solo `screeningResult`; el servidor lo copia a cada prueba sin resultado | `mobilePutRecord` | No se puede cargar un resultado por prueba, que ahora es la unidad de derivación |
| `PUT /records` rechaza registros que no vienen de la app y cambios de documento o campaña | `mobilePutRecord` (400 `INVALID_RECORD`) | No se puede editar el padrón de la web ni corregir un documento mal escrito |
| `sync/pull` no trae participantes, solo `recordStatuses` | `mobileSyncPull` | No hay padrón en el teléfono |
| `RecordStatusDto` reduce SEPA a `SENT`, `ENROLLED`, `REJECTED` por ficha | `mobileSyncPull` | Seguimiento no puede mostrar etapas por hallazgo ni intentos de contacto |
| No hay `/auth/refresh` | `mobile.routes.ts` | Riesgo de pedir OTP en campo (P44, RM-01) |
| `sync/pull` entrega todas las campañas `visibleApp` activas, sin asignación | `mobileSyncPull` | Coherente con QM-02; no requiere cambio si se confirma |

## Cambios propuestos

| ID | Cambio | Para | Prioridad |
|---|---|---|---|
| CM-01 | `CampaignDto` agrega `startDate`, `endDate` y `activities: ActivityDto[]` con `id`, `day`, `name`, `startDate`, `endDate`, ubicación, `healthFacility`, `interventions`, `screenings`, `surveyIds`, `registersParticipants`, `requiresConsent`, `acceptsResults` | FM-10, FM-21, FM-30 | Debe |
| CM-02 | `RecordDto` agrega `activityId`, `documentType` (`DNI`, `CE`, `CPP`), `examResults: Record<examId, Result \| null>` (null = pendiente) y `companion { name, relationship, phone }`. `screeningResult` pasa a ser calculado por el servidor y la app deja de enviarlo | FM-31, FM-32, FM-35, FM-54 | Debe |
| CM-03 | `GET /api/mobile/participants?campaignIds=…&since=…`: padrón incremental de las campañas publicadas, con secciones, `registeredBy`, `updatedBy`, `origin`, versión por sección y resultados cargados por la sede. Sin firmas ni audios de otros | FM-22, FM-50 a FM-52 | Debe |
| CM-04 | Edición por sección: `PATCH /api/mobile/records/{clientId}` con `{ section, baseVersion, values }`. Respuesta `409` con la versión vigente si otro cambió la misma sección. Admite registros de cualquier origen y el cambio de documento, salvo con un hallazgo ya enviado | FM-53, FM-75 | Debe |
| CM-05 | `RecordStatusDto` agrega `referrals[]` por prueba: `exam`, `stage` (las 5 etapas de M-40), `updatedAt`, `contactAttempts`, `closureReason`, y `missingForSepa[]` (lo que hoy calcula `missing()` en la web) | FM-52, FM-60, FM-61 | Debería |
| CM-06 | El registro cuenta para el día con `workdayId` como hoy; el servidor deja de interpretar `closedAt` como bloqueo | FM-11 | Debe |
| CM-07 | Respuesta de `PUT /records` con `problems[]` en lenguaje del glosario (p. ej. documento repetido en la campaña) para mostrarlos en Envíos | FM-71 | Debería |
| CM-08 | La app deja de usar `POST /records/{clientId}/sepa-referral` | FM-62 | Debe |
| CM-09 | `POST /api/mobile/auth/refresh` con el `refreshToken` que ya entrega el login; vigencia larga, revocable desde Usuarios en la web | FM-02 | Debe |

## Modelo de la ficha en la app

```mermaid
classDiagram
  class Participante {
    documentType
    documentNumber
  }
  class Registro {
    clientId
    campaignId
    activityId
    workdayId
    origin
    registeredBy
  }
  class Seccion {
    nombre
    version
    updatedBy
    updatedAt
    syncState
  }
  class Prueba {
    examId
    result : Pendiente|Negativo|Sospechoso|Positivo
    resultOrigin : Campo|Sede
  }
  class Hallazgo {
    examId
    etapa
    contactAttempts
    closureReason
  }
  Participante "1" --> "*" Registro : una por actividad
  Registro "1" --> "7" Seccion : identidad, contacto, acompañante, consentimiento, pruebas, encuesta, observación
  Registro "1" --> "*" Prueba
  Prueba "1" --> "0..1" Hallazgo : si sospechoso o positivo
```

- La **sección** es la unidad de edición, de envío y de conflicto. Una cola de envío por sección permite que corregir un celular no reenvíe la firma.
- El **participante** se identifica por tipo y número de documento, igual que en `campanas.participantes`.

## Privacidad del padrón en el teléfono

- Base cifrada (SQLCipher, D20) y `FLAG_SECURE` en las pantallas con datos personales.
- Solo baja lo necesario para buscar, evitar duplicados y corregir: identidad, contacto, actividad, pruebas y estado. Las firmas y los audios de otros promotores no bajan.
- El padrón de una campaña cerrada se borra del teléfono a los 30 días (QM-06); los registros propios sin enviar nunca se borran.
- Cerrar sesión borra el padrón descargado, pero conserva los registros propios sin enviar (D07).
