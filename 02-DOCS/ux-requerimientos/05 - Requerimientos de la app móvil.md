---
tags: [ux, requerimientos, movil, campo, offline]
---

# 05 — Requerimientos de la app móvil

← [[00 - Índice de requerimientos UX-UI]]

> [!info] Alcance y límites
> El repositorio **no tiene el código de la app**: solo el contrato `shared/mobile-dtos.ts` y las rutas `/api/mobile/*`. Por eso cada requerimiento indica su **viabilidad**:
> - **App**: solo cambia la interfaz de la app; el contrato alcanza.
> - **Servidor**: cambia el servidor sin tocar el contrato.
> - **Contrato**: exige cambiar `mobile-dtos.ts` y publicar una versión nueva del APK, de forma coordinada (`REVIEW.md`, constitución §1.3).
>
> **Supuesto de dispositivo:** tableta Android institucional (según el manual), con la interfaz preparada también para teléfono.

## Quién la usa y en qué condiciones

El **promotor**, de pie o en un local comunal, con una fila de participantes, señal intermitente y batería limitada ([[03 - Actores, interesados y necesidades#Promotor/a de campo — *usuario de la app*]]). La tensión es **velocidad frente a calidad del dato**: los requerimientos buscan que el camino rápido sea también el correcto.

## Estructura propuesta de la app

```mermaid
flowchart TD
  L[Ingreso · correo, contraseña y OTP] --> H
  H[Inicio<br/>campañas de hoy + estado de envío] --> J[Jornada abierta]
  H --> LC[Lista para campo<br/>verificación antes de salir]
  J --> NR[Nuevo registro]
  J --> MR[Mis registros<br/>buscar, editar, estado SEPA]
  J --> PE[Por enviar<br/>pendientes y errores]
  J --> CJ[Cerrar jornada<br/>resumen]
  NR --> B1[1. Identidad y contacto]
  B1 --> B2[2. Consentimiento]
  B2 -->|no acepta| FIN[Registro cerrado:<br/>no aceptó participar]
  B2 -->|firma| B3[3. Pruebas]
  B2 -->|ficha de sensibilización| B4
  B3 --> B4[4. Encuesta]
  B4 --> B5[5. Revisar y guardar]
  B5 --> J
```

El orden de los bloques sigue **DEC-04** y se valida con dos prototipos.

## 1. Acceso y sesión

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-01 | **Nunca** se pide OTP con una jornada abierta. Si la sesión debe protegerse, se usa un desbloqueo local (PIN o biometría) | Debe | Alta | App + Servidor | R-bloqueo por OTP, DEC-08 | Q-14 |
| RM-02 | Si el OTP no llega: el mensaje dice a qué correo se envió (`maskedEmail`), cuánto falta para reenviar (`resendAfterSec`) y qué hacer si no llega | Debe | Alta | App | N9 | — |
| RM-03 | **Cerrar sesión** avisa si hay registros sin enviar y no los borra | Debe | Alta | App | PR-01 | — |
| RM-04 | Pantalla **«Lista para campo»**: confirma, con conexión, que las campañas, encuestas y plantillas de consentimiento del día están descargadas, con la fecha de la última actualización | Debería | Media | App | PR-06, DHIS2 | — |

## 2. Jornada

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-10 | Abrir la jornada en **2 toques** desde el inicio. Si hay una sola campaña ese día, queda preseleccionada | Debería | Media | App | DHIS2 (menos pasos) | — |
| RM-11 | En las caravanas, la app sabe **qué día y qué lugar** corresponden a la fecha y muestra solo las pruebas y encuestas de ese día | Debería | Media | **Contrato** | J6, D6 | BD-01 |
| RM-12 | Durante la jornada, un contador siempre visible: registrados hoy y cuántos faltan enviar | Debería | Media | App | PR-01 | — |
| RM-13 | **Cerrar jornada** muestra un resumen: registrados, no aceptaron, por enviar y con pruebas tomadas | Debería | Media | App | Viaje del promotor | — |

## 3. Registro del participante

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-20 | El registro avanza **por bloques** (DEC-04), con el avance visible («Paso 2 de 5») y la posibilidad de volver a un bloque anterior sin perder datos | Debe | Media | App | J1, D1 | — |
| RM-21 | Solo se muestran los campos de la **ficha aplicable**. Los datos del tutor aparecen solo en la ficha pediátrica o si la edad es menor al límite | Debe | Alta | App | RT-15, NN/g | Q-17 |
| RM-22 | **Teclado adecuado** para cada campo: numérico para DNI, celular, edad, peso y talla | Debe | Alta | App | Fitts | — |
| RM-23 | Validación al salir de cada campo, con el mensaje del glosario (RT-10 a RT-14) | Debe | Alta | App | PR-07 | — |
| RM-24 | **Confirmación del celular**: antes de pasar del bloque de contacto, el número se muestra grande y agrupado para leerlo en voz alta con el participante | Debe | Media | App | D4, R-teléfonos mal escritos | — |
| RM-25 | **Contacto adicional** (nombre y celular) visible y sugerido cuando el participante no tiene celular propio | Debería | Media | App | D4 | — |
| RM-26 | **Guardado automático** de cada bloque. Un registro interrumpido queda en **Borradores** y se retoma donde quedó | Debe | Alta | App | N3, abandono | — |
| RM-27 | Las pruebas se eligen con casillas grandes, agrupadas por tipo de cáncer, con el nombre corto y el color del catálogo **más el texto** | Debería | Media | App | RT-32 | — |
| RM-28 | El **resultado no es obligatorio** en campo. Si no se conoce, el registro queda en *Resultado pendiente* (`testTaken = true`, `screeningResult = null`) | Debe | Alta | App | D3, DEC-05 | — |
| RM-29 | Si se ingresa un resultado sospechoso o positivo, *Aplica SEPA* se marca solo y se avisa que el caso pasará a la sede | Debería | Media | App | PR-02 | — |
| RM-30 | **Revisar y guardar** muestra un resumen de una pantalla con los datos clave (nombre, DNI, celular, pruebas, consentimiento), editable con un toque en cada uno | Debe | Media | App | J3, N5 | — |
| RM-31 | Tras guardar, la acción principal es **Nuevo registro**, para encadenar la fila sin volver al inicio | Debe | Media | App | J1 | — |

## 4. Consentimiento

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-40 | Se muestra primero el **texto en lenguaje simple** (`plainText`) y el texto legal completo (`legalText`) a un toque | Debe | Alta | App | Alfabetización, OHS | — |
| RM-41 | El texto se presenta en letra grande, pensado para **leerlo en voz alta** al participante | Debería | Media | App | Restricciones de campo | — |
| RM-42 | Quién firma queda explícito (el participante o su tutor, con su nombre). La firma ocupa un área amplia y tiene **Borrar y repetir** | Debe | Alta | App | Contrato `SignerRoleType` | — |
| RM-43 | Si el participante **no acepta**, el registro se cierra sin pedir más datos, con un mensaje respetuoso y en tono neutro | Debe | Alta | App | Glosario | — |
| RM-44 | La versión de la plantilla queda guardada sin que el promotor intervenga | Debe | Alta | App | RT-44 | — |
| RM-45 | Audio de consentimiento en **quechua o aimara** donde haga falta | Podría | Baja | App + Contrato | RT-63 | Q-15 |

## 5. Encuesta

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-50 | Una pregunta por pantalla (o un grupo corto) con respuestas como **botones grandes**. Respuesta única y múltiple se distinguen a simple vista y por el texto («Elija una» / «Puede elegir varias») | Debería | Media | App | GOV.UK, Fitts | — |
| RM-51 | Avance visible («Pregunta 3 de 8») y posibilidad de volver | Debería | Alta | App | N1 | — |

## 6. Envío y sincronización

Es la contramedida al **fallo silencioso** (D2, PR-01). Los estados y sus etiquetas están en el [[02 - Glosario y vocabulario de interfaz#Envío desde la app|glosario]].

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-60 | Cada registro muestra su **estado de envío** con ícono y texto | Debe | Alta | App | D2, OHS | — |
| RM-61 | Pantalla **Por enviar** con los registros pendientes y los que fallaron, el motivo en lenguaje simple y **Reintentar** (uno o todos) | Debe | Alta | App | D2, web.dev | — |
| RM-62 | El envío ocurre **solo** al detectar conexión, en segundo plano, sin interrumpir el registro en curso | Debe | Alta | App | PR-06 | — |
| RM-63 | La falta de conexión se indica de forma **discreta y permanente**, nunca como error ni con ventanas que interrumpen | Debe | Alta | App | PR-06, OHS | — |
| RM-64 | Cuando todo está enviado, confirmación positiva con la hora: «Todo enviado · 14:32» | Debe | Alta | App | Confianza | — |
| RM-65 | Un registro se muestra como **Enviado** solo cuando el servidor confirmó el registro **y** su firma (y el audio, si hay) | Debe | Alta | App | PR-01 (firma y audio van en llamadas separadas) | — |
| RM-66 | Aviso cuando hay registros sin enviar por más de 24 h o al cerrar la jornada con pendientes, indicando dónde buscar señal o a quién avisar | Debería | Media | App | R-registros no sincronizados | — |
| RM-67 | El envío agrupa los datos para no gastar batería ni datos móviles (sin consultas constantes) | Debería | Media | App | Restricciones de campo | — |

## 7. Corregir y encontrar registros

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-70 | **Editar un registro guardado**, aunque ya se haya enviado, mientras la jornada esté abierta. El cambio se vuelve a enviar | Debe | Media | App (verificar que el servidor actualiza por `clientId`) | J3 | — |
| RM-71 | **Buscar en Mis registros** por DNI o nombre, sin conexión | Debería | Media | App | J4 | DEC-09, Q-13 |
| RM-72 | Si el DNI ya existe en la tableta para la misma campaña, avisar y ofrecer **abrir el registro existente** en lugar de crear otro | Debería | Media | App | J4, R-duplicados | DEC-09 |
| RM-73 | Autocompletar datos por DNI (RENIEC) | Podría | Baja | Servidor + Contrato | SIHCE | Q-12 |

## 8. Retroalimentación al promotor

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-80 | En Mis registros, ver si un participante fue derivado o se volvió paciente activo en SEPA (sin detalle clínico) | Podría | Baja | App (`recordStatuses` ya llega) | DEC-07, CommCare | Q-13 |
| RM-81 | Resumen de mi semana: participantes registrados, con prueba y derivados | Podría | Baja | App | CommCare | — |

## 9. Condiciones físicas de campo

| ID | Requerimiento | Prioridad | Confianza | Viabilidad | Origen | Depende de |
|---|---|---|---|---|---|---|
| RM-90 | Objetivos táctiles de **48 dp** como mínimo; la acción principal de cada paso está **abajo**, al alcance del pulgar, y no se mueve entre pasos | Debe | Alta | App | Fitts, RT-31 | — |
| RM-91 | Texto base de **18 sp** como mínimo en los formularios y contraste alto (RT-33) para uso al sol | Debe | Media | App | PR-10 | — |
| RM-92 | Funciona en orientación vertical y horizontal de la tableta sin perder lo escrito | Debería | Media | App | Supuesto de tableta | Q-07 |
| RM-93 | **Tableta compartida**: cambiar de promotor no mezcla jornadas ni registros, y cada uno ve solo lo suyo | Podría | Baja | App + Servidor | Restricciones de campo | Q-07 |
| RM-94 | Se fija el **tiempo objetivo por registro** después de medir la línea base en la prueba de prototipo; hasta entonces, cada cambio se compara con la versión anterior | Debe | Alta | — | Punto clave 5 | — |
| RM-95 | La app sigue los componentes de un **perfil de campo** del sistema de diseño (UI-07), no los de la web | Debe | Alta | App | PR-09, DHIS2 | — |
