# Campañas y SEPA · propuesta para cerrar el contrato

Revisión del 14 de diciembre de 2026. [OpenAPI v1.0.0 acordado con SEPA](campanas.openapi.yaml) · [Referencia de SEPA en d751ef4](https://github.com/Alvarordev/fpc-backend/blob/d751ef4fe715ce5d3d3350ec3ac09c4584928ed4/docs/prospectos-y-campanas.md) · [Controlador externo](https://github.com/Alvarordev/fpc-backend/blob/d751ef4fe715ce5d3d3350ec3ac09c4584928ed4/src/modules/prospects/campaigns.controller.ts).

## Resultado que debe poder reproducir SEPA

Se registró a una misma persona ficticia en dos campañas distintas. El portal generó dos derivaciones con un mismo identificador de participante. SEPA devolvió un único prospecto. Después del enrolamiento de la derivación seleccionada, la siguiente lectura incremental produjo estos resultados.

| Campo | Campaña elegida | Segunda campaña |
|---|---|---|
| status | ENROLLED | ALREADY_ENROLLED |
| activePatient | true | true |
| enrolledAt | Con fecha | null |
| firstContactAt | null | null |
| Conversión atribuida | 1 | 0 |

Se usó el enrolamiento con seguimiento de tipo CALL sin interacción previa en Prospectos. El indicador de contacto se calcula con `firstContactAt`. Un enrolamiento no acredita por sí solo un primer contacto en el contrato actual. El portal divide los activos atribuidos entre las derivaciones recibidas. Definir si SEPA debe incluir la llamada de enrolamiento en el primer contacto.

## Frontera y operaciones

Campañas conserva la ficha, la evidencia y la atribución por campaña. SEPA mantiene prospectos, contactos, llamadas, orientaciones y pacientes. El navegador solo utiliza la sesión de Campañas. El servidor usa HTTPS y Bearer de servicio bajo `/api/v1/integrations/campaigns`. La especificación externa se mantiene separada del Swagger web y móvil.

| Operación de SEPA | Comportamiento en Campañas |
|---|---|
| POST /referrals y /referrals/batch | El coordinador o administrador confirma de 1 a 1000 fichas. Campañas devuelve 202 con el resultado local por ficha. El procesador reclama hasta 50 envíos y resuelve cada índice por separado. |
| POST /referrals/validate | Disponible para verificación del contrato. El portal valida localmente para admitir solicitudes durante una caída. La identidad la resuelve SEPA al enviar. |
| GET /referrals/changes | Desde el cursor textual 0, cada cinco minutos. Procesa todas las páginas de hasta 100 elementos. Confirma filas, historial y cursor en la misma transacción. |
| GET /referrals/{id} | Consulta por UUID de derivación de SEPA. Se usa al actualizar y antes de cada modificación. |
| PATCH /referrals/{id}/contact | Solo corrige el teléfono en SEPA. El teléfono del padrón se edita por separado. |
| POST /referrals/{id}/reopen y /cancel | Motivo obligatorio. La reapertura requiere INVALID_DATA y corrección posterior. Se compara la revisión de pantalla con la vigente. SEPA decide la admisibilidad. |
| GET /health y /catalogs | Verificación del servicio y los catálogos en pruebas. El aviso del portal usa el resultado de sincronización, la antigüedad de 24 h y fallos de entrega. |

En Campañas se usa `POST /api/web/sepa/derivar` con `clientIds`, `POST /api/web/beneficiarios/{clientId}/consent` para la evidencia y `POST /api/web/sepa/{id}/{action}` para refresh, contact, reopen y cancel. El padrón y los indicadores están en `GET /api/web/bootstrap`. El resultado de la cola se consulta en el padrón.

### Identidad, evidencia y reintentos

- `clientId` identifica una ficha. El UUID de participante se asocia a tipo y número de documento. Nunca se vincula por celular. El UUID de derivación de Campañas es `externalReferralId`. El recibo contiene `referralId` y `prospectId` de SEPA.
- Campañas exige nombre, documento, celular peruano, resultado sospechoso o positivo y evidencia. Conserva PNG y metadatos. Envía únicamente `granted`, `version`, `signedAt` con zona y `evidenceId`. La validación técnica de la imagen no acredita la autoría de la firma.
- Al importar Excel se deja pendiente la evidencia salvo negativa expresa. La importación omite fichas repetidas en la misma campaña. Las firmas históricas requieren revisión y nueva vinculación. Los estados anteriores SENT, REJECTED y ENROLLED quedan bloqueados para conciliación. No existe un enlace automático con casos históricos.
- El trabajador usa una reserva de 90 segundos y reintentos de 5 segundos a 15 minutos ante red, 429 y fallos temporales. Repite clave y contenido. Un 400 VALIDATION_ERROR permite corregir el contenido rechazado. Ante 401 revisar credencial. Ante 404 o 409 revisar el vínculo, la identidad y la revisión. No fabricar una clave para eludir un conflicto.
- Android conserva el DTO. RECEIVED e IN_CONTACT se proyectan a SENT, ENROLLED y ALREADY_ENROLLED a ENROLLED, NOT_ENROLLED y CANCELLED a REJECTED. El endpoint de campo devuelve 202 PENDING_REVIEW mientras la sede debe confirmar. Verificar este cambio en el APK antes del corte.

## Decisiones para la mesa de trabajo

| Tema | Implementación provisional | Confirmación solicitada |
|---|---|---|
| Identidad | DNI de 8 dígitos, CE y CPP de 9 en web. El móvil conserva dni. | ¿Se admiten casos sin documento? ¿Quién reconcilia documentos corregidos, ingresos manuales e históricos? |
| Unidad de derivación | Una por ficha, con las pruebas que coinciden con el resultado global más grave. Si faltan nombres se envía Tamizaje. | ¿Una por ficha o por hallazgo? Acordar catálogo, prioridad, fecha de prueba y rederivación tras anulación. |
| Consentimiento | Plantilla vigente, firmante y evidencia local. En pediatría firma el tutor. | Confirmar si basta la constancia o se requiere documento completo, vigencia, revocación y campos de tercero o tutor. |
| Contactos | Se envía el celular principal. Una corrección en SEPA no sobrescribe la ficha de origen. | Definir contacto del menor, cambios verificados localmente, no llamar y sincronización del teléfono. |
| Impacto | Se cuentan fichas en captación y prospectos distintos ENROLLED para conversión. Se excluye ALREADY_ENROLLED de conversiones nuevas. | Confirmar denominadores, caso de primer contacto nulo y cambios de actividad posteriores al enrolamiento. ¿Se necesita enrollmentId para distinguir reenrolamientos? |
| Sincronización | Revisión y cursor como texto decimal de hasta 19 dígitos (bigint de PostgreSQL en SEPA). Se auditan referencias externas desconocidas. | Política de retención, recuperación desde 0, frecuencia (SEPA propone 5 minutos) y plazo para alertar por caso sin cambios. |
| Acceso y operación | Un CRM, credencial por entorno y roles Administrador o Coordinador. | Acordar sedes, alcance de cada rol, rotación, URL web y API por entorno y responsables de incidentes. |

## Respuesta de SEPA (14 dic 2026)

El contrato vigente es `campanas.openapi.yaml` v1.0.0, fijado en fpc-backend y adoptado aquí en lugar del borrador. SEPA marca con ⚠ lo que propone y aún no está decidido ni en su código ni en sus documentos.

| Tema | Posición de SEPA | Estado |
|---|---|---|
| Identidad | El documento es opcional (`documentType` y `documentNumber` van juntos o ninguno). Sin documento identifica por `participant.id`, global y estable entre campañas. Un teléfono compartido nunca basta para unir personas; sin identificador común concilia con revisión humana. | Campañas hoy exige documento; decisión nuestra. |
| Tamizajes | ⚠ Una derivación por cada hallazgo positivo, con su propio `externalReferralId`. | Por confirmar. |
| Catálogos | `screening.type`, `result` y `priority` son texto libre. `GET /catalogs` solo publica estados y motivos de cierre. | Pendiente del equipo clínico de ambas partes. |
| Consentimiento | SEPA recibe `granted`, `version`, `signedAt` y `evidenceId`, y verifica la constancia, no la firma. ⚠ La revocación se comunicaría con `POST /referrals/{id}/cancel`. | Vigencia por definir. |
| Pediatría | No está en el contrato. | Debemos definir tutor y teléfono en `phone`. |
| Indicadores | `firstContactAt` queda vacío sin comunicación registrada; la llamada del enrolamiento no cuenta como contacto efectivo. ⚠ No ven necesario un `enrollmentId`: cada derivación enrolada es una conversión. Aceptan que el portal calcule la tasa final sobre los derivados. | Aceptado por ambas partes, salvo el ⚠. |
| Sincronización | Cursor de hasta 19 dígitos, guardado como texto. ⚠ Frecuencia de 5 minutos. | Cursor ya ajustado a 19 en Campañas. Retención pendiente. |
| Permisos | Acceso por sede y responsabilidades por perfil. | Pendiente. |
| Producción | `CAMPAIGNS_API_TOKEN` en SEPA (aleatorio, 32 o más caracteres, distinto del JWT). `SEPA_BASE_URL` solo en el backend de Campañas. | La integración responde 401 en prod hasta acordar el token. Rotación y responsables de incidentes pendientes. |

## Decisiones de Campañas (14 dic 2026)

| Tema | Decisión | Implementación |
|---|---|---|
| Sincronización | Cada 5 minutos y bajo demanda. | Temporizador existente y botón «Sincronizar ahora» (`POST /api/web/sepa/sync`). Ambos comparten una sola ejecución. |
| Permisos | Prospectos y derivaciones no contienen datos sensibles: acceso para todos los roles. | Derivar, sincronizar y gestionar casos ya no exigen Administrador o Coordinador. Editar fichas, importar y firmar siguen restringidos. |
| Identidad | El documento es obligatorio en Campañas. Sin documento solo entra a SEPA cuando ellos buscan al prospecto o este los llama. | Sin cambios. |
| Menores | El tutor es el acompañante. Es obligatorio para menores de 18 años (o ficha infantil) y su celular viaja en `phone`. | `missing()` exige acompañante y celular del acompañante. El contrato v1.0.0 no tiene campo para el nombre del acompañante; no se envía. La app móvil se ajustará a esta definición. |
| Tamizajes | Una derivación por cada hallazgo positivo o sospechoso, cada una con su `externalReferralId`. | Migración `002.sql` (clave única por ficha y examen). El embudo cuenta derivaciones y una conversión por prospecto. |
| Consentimiento | Sin cambios por ahora: no se implementan revocación ni vigencia. | Sin cambios. |
| Conciliación | Proyecto nuevo: no hay datos históricos que conciliar. | Sin cambios. |
| Token | SEPA activará `CAMPAIGNS_API_TOKEN`. | Pendiente de SEPA. |

## Estado del despliegue en SEPA (fpc-backend y fpc-front)

Los cambios del lado SEPA están fusionados y en producción: fpc-backend #17 y #18, y fpc-front #19 (14 dic 2026).

| Verificación | Resultado |
|---|---|
| Workflow «Deploy production» del backend | Verde. Un task nuevo en ejecución, los anteriores apagados, y el log confirma el arranque de Nest. |
| `/health` | OK, con la base disponible. |
| `/api/v1/integrations/campaigns/health` | Responde 401 sin credenciales, como se espera con API key. |
| Frontend | Task nuevo en ejecución y el sitio responde 200. Antes del merge pasaron `tsc` y `vitest` (16 pruebas) y `schema.d.ts` coincide con el OpenAPI del backend. |
| API de prospectos en producción con un administrador | Login, `GET /prospects` y `GET /prospects/{id}` responden 200. |

No verificado o pendiente:

- La pantalla de prospectos no se abrió en un navegador. Falta recorrer ficha, comunicaciones y agenda de captación con un administrador.
- ESLint reporta 7 errores y el chequeo de referencias legacy marca una violación (`clinical-drafts.ts:140`). Todos son anteriores a estos PR.
- El frontend no tiene CI, solo despliegue.
- Swagger y `docs-json` siguen apagados en producción (404).
- Este estado cubre solo SEPA. La migración y el despliegue de Campañas en producción siguen pendientes.

## Puesta en marcha y pruebas

1. Preparar bases separadas. Ejecutar la migración de Prospectos en SEPA y la [migración de Campañas](../database/POSTGRES.md). Para producción indicar explícitamente `FPC_IMPORT_FILE` en la primera importación. La base de demostración y sus cuentas no deben usarse para el corte.
2. Configurar en el backend `DATABASE_URL`, `FPC_JWT_SECRET`, correo SMTP funcional para OTP y `CORS_ORIGINS`. Añadir `SEPA_BASE_URL` con la ruta completa y `CAMPAIGNS_API_TOKEN` compartido con SEPA, aleatorio de al menos 32 caracteres y distinto del JWT. Sin configuración se bloquean los envíos. La credencial nunca se compila en Next.
3. En el build web configurar `NEXT_PUBLIC_API_URL` y opcionalmente `NEXT_PUBLIC_SEPA_WEB_URL`. Validar el enlace con un usuario autorizado del CRM.
4. En backend ejecutar `npm ci`, `npm run build` y `npm test`. El modo normal valida ambas especificaciones, evidencia y métricas. Con dos bases desechables locales en 127.0.0.1, integración configurada, Campañas migrado y SEPA iniciado, usar `SEPA_TEST_LOCAL=yes npm test`. Detener otros trabajadores de Campañas durante la prueba. Solo en este entorno habilitar `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` de prueba para el enrolamiento completo con catálogo y agente. El test crea registros y simula una petición inválida en la cola. Mantener desactivadas las salidas externas del entorno.
5. Verificar la suite independiente `scripts/test-prospects.mjs` en SEPA local y `npm run build` en frontend. Validar con el APK real, correo y datos de ensayo en staging antes de activar la operación. No se han realizado migraciones ni envíos de Campañas contra producción.

El responsable de SEPA debe revisar el YAML y los casos descritos. Proponemos fijar una versión común en ambos repositorios una vez acordadas las decisiones y ejecutar las pruebas ante cambios incompatibles.
