---
tags: [ux, requerimientos, trazabilidad, validacion, metricas]
---

# 07 — Trazabilidad, priorización y validación

← [[00 - Índice de requerimientos UX-UI]]

## Preguntas abiertas

Son las de [[08 - Puntos clave, riesgos y preguntas abiertas#Preguntas abiertas para la FPC]], numeradas, más las que surgieron al escribir los requerimientos. **Estado al 14/12/2026.**

| ID | Pregunta | Estado | Bloquea |
|---|---|---|---|
| Q-01 | ¿Quién registra los resultados diferidos? | **Resuelta:** el médico del establecimiento los envía; fase 1 con plantilla y fase 2 con acceso propio | — |
| Q-02 | ¿El call center usa este portal? | **Resuelta:** SEPA es un sistema propio conectado por API | — |
| Q-03 | ¿Existe un flujo en papel o Excel paralelo a la app? ¿Por qué se usa? | Abierta | RW-58 |
| Q-04 | ¿Qué reportes piden los financiadores y con qué frecuencia? | Abierta | RW-97 |
| Q-05 | ¿Cuál es la meta de una campaña? | **Parcial:** abordados y enrolados en SEPA, todavía sin medir | RW-38, RW-43 |
| Q-06 | ¿Cuántos promotores hay y qué vínculo tienen con la FPC? | Abierta | Tamaño de la prueba con prototipo |
| Q-07 | ¿Qué dispositivo usan? | **Parcial:** promotores con tabletas (según el manual); coordinadores y jefatura con **computadora y también celular** (14/12). Falta modelo y si las tabletas se comparten | RM-92, RM-93 |
| Q-08 | ¿Cuántos participantes registra un promotor por jornada? | Abierta | RM-94, DEC-04 |
| Q-09 | ¿Qué herramientas usan ya (WhatsApp, HIS-MINSA, SIHCE)? ¿Y los médicos? | Abierta | RW-68 |
| Q-10 | ¿Quién mira los indicadores y qué decide después? | **Parcial:** la jefatura quiere ver el **flujo de participantes**, de abordados a pacientes activos en SEPA (14/12). Falta qué decide con eso | DEC-01, DEC-02, RW-90, RW-91 |
| Q-11 | ¿Qué campos del registro son imprescindibles y cuáles se piden por si acaso? | Abierta | RT-16, RT-17, RW-39 |
| Q-12 | ¿Hay convenio o intención de consultar RENIEC? | Abierta | RM-73 |
| Q-13 | ¿Qué dice el consentimiento sobre el almacenamiento en la tableta y el audio? | Abierta | DEC-07, DEC-09, RM-71, RM-80 |
| Q-14 | ¿Cuánto puede durar una sesión sin conexión? | Abierta | DEC-08, RM-01 |
| Q-15 | ¿Hay zonas donde el consentimiento deba darse en quechua o aimara? | Abierta | RT-63, RM-45 |
| Q-16 | ¿Se atiende a personas sin DNI (extranjeros, indocumentados)? | Nueva | RT-11 |
| Q-17 | ¿Cuál es la edad límite de la ficha pediátrica y del tutor? | Nueva | RT-15, RM-21 |
| Q-18 | ¿En cuántos días debería llegar el resultado de cada prueba? (para marcar *atrasado*) | Nueva | RW-11, RW-60 |
| Q-19 | ¿Cada establecimiento tiene un médico responsable identificado y con correo? | Nueva | RW-61, RW-68 |
| Q-20 | ¿Qué pide y qué devuelve la API de SEPA? Campos obligatorios del prospecto, estados, motivos, frecuencia y si acepta actualizar el celular | Nueva, **crítica** | RT-17, RW-55, RW-71, RW-74, RW-77 |
| Q-21 | ¿Cada campaña tiene un coordinador responsable? | **Resuelta:** no; **todos los coordinadores ven todo** y comparten las bandejas (14/12) | — |
| Q-22 | ¿La jefatura y la dirección entrarán al sistema? ¿Con qué rol? | **Resuelta:** sí, solo consulta. El administrador es una persona aparte. Los financiadores no entran (14/12) | — |
| Q-23 | ¿Quién edita la configuración (financiadores, tipos, pruebas, encuestas): solo el administrador o también algunos coordinadores? **Propuesta:** edita el administrador y los coordinadores consultan | Nueva (14/12) | RW-117 |
| Q-24 | Si se publica una versión nueva de una encuesta usada en una campaña en curso, ¿la campaña la recibe o conserva su versión? **Propuesta:** la conserva hasta cerrarse | Nueva (14/12) | RW-122 |
| Q-25 | ¿La intervención se puede deducir siempre de lo que se ofrece (pruebas → tamizaje, encuestas → sensibilización)? ¿Existe una campaña de tamizaje sin pruebas o de sensibilización sin encuesta? | Nueva (14/12) | RT-87, RW-32 |

## Brechas de datos y de contrato

Lo que la experiencia necesita y el modelo actual no tiene. No son tareas de código ahora: son **restricciones que el diseño debe conocer** para no prometer lo que no existe.

| ID | Brecha | Dónde | Afecta | Tipo de cambio |
|---|---|---|---|---|
| BD-01 | `CampaignDto` no trae fechas ni días de caravana, aunque la base de datos sí los tiene (`campana_actividades`) | `shared/mobile-dtos.ts` | RM-11 | **Contrato** (nueva versión del APK) |
| BD-02 | La app maneja **un resultado por registro** (`screeningResult`); la web, **un resultado por prueba** (`exam_results`). Hay que definir cuál manda y cómo se resumen | DTO y BD | RW-53, RW-63, RM-28 | Regla de negocio |
| BD-03 | Las campañas no tienen **responsable**. *Ya no es necesario:* todos ven todo (Q-21). Basta con saber quién hizo la última acción | `campanas` | RW-16 | Base de datos (auditoría) |
| BD-04 | Solo hay tres roles (administrador, coordinador, promotor). Faltan **jefatura** (solo lectura) y **médico del establecimiento** (fase 2) | `usuarios.rol`, `UserDto.role` | RW-03, RW-68, RW-116 | Base de datos (y contrato si el rol llega a la app) |
| BD-05 | `sepa_status` tiene **`DEFAULT 'PENDING_SEND'`**: un registro sin valor explícito queda "Por derivar" aunque sea negativo | `database/schema.sql` | RT-04, RW-11, embudo | Base de datos |
| BD-06 | Solo existe `dni`; no hay tipo de documento | DTO y BD | RT-11 | Contrato |
| BD-07 | `sepa_status` no modela el seguimiento de SEPA: prospecto recibido, intentos, en contacto, motivo de no enrolamiento, fechas ni errores de envío. La **API de SEPA** no está especificada | BD y API externa | RT-07, RW-41, RW-70 a RW-78, RW-92, RW-98 | Base de datos + integración |
| BD-08 | No hay **metas** por campaña | `campanas` | RW-38, RW-43, DEC-11 | Base de datos |
| BD-09 | No hay **fuente ni fecha de recepción** del resultado, ni el establecimiento que lo emitió | `registros_beneficiarios` | RW-67, RW-98 | Base de datos |
| BD-10 | Hay que confirmar si existe un **historial de cambios** por registro (quién cambió qué y cuándo) | Backend | RT-05, RW-54 | Verificar |
| BD-11 | `InterventionType` es cerrado (`SCREENING`, `AWARENESS`): una intervención nueva necesita una versión nueva del APK | `shared/mobile-dtos.ts` | RW-124 | **Contrato** |
| BD-12 | `QuestionType` solo admite `SINGLE` y `MULTIPLE`, también como `CHECK` en `cat_encuesta_preguntas`. «Sí o no» se guarda como `SINGLE`; número, fecha o texto libre necesitan contrato | `shared/mobile-dtos.ts`, `cat_encuesta_preguntas` | RW-123, RW-124 | **Contrato** |
| BD-13 | Las encuestas no tienen estado ni versión (`cat_encuestas` solo tiene `activo`), y las campañas no guardan con qué versión se crearon. Las respuestas apuntan a ids de pregunta (`ENC-001-1`) que cambiarían de significado al editar | `cat_encuestas`, `SurveyDto`, `campanas` | RW-122, Q-24 | Base de datos y **contrato** |
| BD-14 | La ficha pediátrica se deduce del id `INFANTIL`; falta un atributo en el tipo de cáncer | `cat_tipos_tamizaje`, `FormType` | RW-121 | Base de datos |
| BD-15 | `CampaignDto.type` viaja como texto. Hay que verificar que `campanas` guarde el id del tipo y no su nombre, para que renombrar no rompa campañas | `campanas`, `CampaignDto` | RW-120 | Verificar |

## Trazabilidad

### Job stories → requerimientos

| Job story | Requerimientos principales |
|---|---|
| J1 Registrar rápido con fila | RM-20, RM-22, RM-26, RM-30, RM-31, RM-90 |
| J2 Trabajar sin señal | RM-01, RM-04, RM-60 a RM-66, PR-06 |
| J3 Corregir un dato | RM-30, RM-70, RW-54 |
| J4 No duplicar a quien vuelve | RM-71, RM-72, RW-56 |
| J5 Ver lo que necesita mi acción | RW-10 a RW-15, RW-06 |
| J6 Planificar una caravana | RW-30 a RW-37, RM-11 |
| J7 Ver el avance de la campaña | RW-41 a RW-43 |
| J8 Derivar con datos completos | RT-17, RW-70 a RW-74 |
| J9 Avance frente a la meta | RW-90 a RW-98 |
| J10 Lista priorizada del call center | *Sale del alcance:* la cubre SEPA (DEC-06) |
| J11 Médico envía resultados sin reescribir | RW-61, RW-62, RW-68 |
| J12 Cargar resultados de una vez | RW-60, RW-63 a RW-67 |

### Puntos de dolor → requerimientos

| Dolor ([[04 - Servicio de punta a punta#Puntos de dolor probables (marcados en el blueprint)]]) | Requerimientos |
|---|---|
| D1 Registro lento | DEC-04, RM-20 a RM-31, RM-94 |
| D2 Fallo silencioso del envío | RM-60 a RM-66, PR-01 |
| D3 Resultados que tardan días | DEC-05, RW-60 a RW-69, RM-28 |
| D4 Celular equivocado | RT-12, RT-13, RT-17, RM-24, RM-25, RW-71 |
| D5 Quién registra el resultado SEPA | DEC-06, RW-75, RW-76, RW-92 |
| D6 Campaña de 35 campos en un modal | DEC-03, RW-30 a RW-39 |

### Heurísticas de Nielsen → requerimientos

| Heurística ([[05 - Diagnóstico del portal web actual#Evaluación con las 10 heurísticas de Nielsen]]) | Requerimientos |
|---|---|
| N1 Visibilidad del estado | RT-05, RW-21, RW-36, RW-37, RW-53 |
| N2 Lenguaje del mundo real | Glosario, RT-60 |
| N3 Control y libertad | RT-25, RW-01, RW-31, RM-26 |
| N4 Consistencia | RT-04, RW-51 |
| N5 Prevención de errores | RT-01, RT-10 a RT-17, RW-34 |
| N6 Reconocer antes que recordar | RW-20, RW-50 |
| N7 Flexibilidad y eficiencia | RW-04, RW-06 |
| N8 Diseño minimalista | RW-05, RW-96, RW-110, RT-62 |
| N9 Recuperarse de errores | RT-24, RW-58, RW-59, RW-63 |
| N10 Ayuda | RT-62 |

### Riesgos → requerimientos que los mitigan

| Riesgo ([[08 - Puntos clave, riesgos y preguntas abiertas#Riesgos]]) | Mitigación |
|---|---|
| Casos SEPA perdidos en traspasos | PR-02, RW-11, RW-70 a RW-78, RW-98 |
| Registros no sincronizados sin aviso | PR-01, RM-60 a RM-66 |
| Teléfonos mal escritos | RT-12, RM-24, RW-71 |
| Promotor bloqueado por OTP sin señal | DEC-08, RM-01 |
| Rediseño sin investigar necesidades | Plan de validación con prototipos (abajo) |
| Duplicados | RW-56, RM-72 |
| Catálogos sin «Otros» desactualizados | RW-111, RW-115 |
| Baja adopción y regreso al papel | RW-58, prueba en campo, RM-94 |
| Exposición de datos de salud | PR-11, RT-40 a RT-42, DEC-09 |

## Fases

Ordenadas por **confianza** y **dependencias**, no por fechas. Una fase puede empezar el diseño mientras la anterior se prueba.

```mermaid
flowchart LR
  F0["Fase 0 · Fundamentos<br/>sin dependencias<br/>glosario, tokens y roles del color,<br/>componentes base, cifras reales"]
  F1["Fase 1 · Web: estructura y traspasos<br/>navegación con URL, Pendientes,<br/>Participantes, Resultados con plantilla,<br/>Derivación SEPA por API"]
  F2["Fase 2 · App de campo<br/>registro por bloques, envío visible,<br/>consentimiento, edición"]
  F3["Fase 3 · Impacto<br/>Indicadores, seguimiento de campaña,<br/>metas, reportes por financiador"]
  F4["Fase 4 · Médico del establecimiento<br/>acceso propio para resultados"]
  F0 --> F1 --> F3
  F0 --> F2
  F1 --> F4
  Q20{{Q-20 API SEPA}} -.bloquea.-> F1
  BD01{{BD-01 contrato}} -.limita.-> F2
  Q10{{Q-10 quién decide}} -.bloquea.-> F3
```

| Fase | Incluye | Condición para empezar a diseñar |
|---|---|---|
| **0. Fundamentos** | Glosario aplicado, UI-01 a UI-13, RT-01 a RT-06, RT-20 a RT-25, componentes del inventario | Ninguna |
| **1. Web: estructura y traspasos** | RW-01 a RW-15, RW-50 a RW-78, RW-110 a RW-114, RW-117 a RW-124, RT-70 a RT-88 | Prueba de árbol de DEC-01; borrador de la API de SEPA (Q-20) |
| **2. App de campo** | RM-01 a RM-72, RM-90 a RM-95 | Decisión de DEC-08 (sesión); acceso a quien mantiene el APK |
| **3. Impacto** | RW-20 a RW-45, RW-90 a RW-101 | Q-10 y datos de SEPA llegando (BD-07) |
| **4. Médico del establecimiento** | RW-68, RW-69, RW-116 | Uso real de la plantilla durante la fase 1; Q-09 y Q-19 |

## Plan de validación con prototipos

No habrá investigación antes de diseñar. La validación se hace **con prototipos**, en ciclos cortos: diseñar, probar con 5 personas por rol, corregir. Cinco participantes por ronda encuentran la mayoría de los problemas graves de usabilidad (Nielsen); varias rondas pequeñas rinden más que una grande.

```mermaid
flowchart LR
  D[Diseñar a partir de los requerimientos] --> P[Prototipo navegable]
  P --> T[Prueba con 5 personas del rol]
  T --> M[Medir: éxito, tiempo, errores, SUS]
  M --> A{¿Cumple los criterios?}
  A -->|No| D
  A -->|Sí| S[Requerimiento validado<br/>sube la confianza]
```

| Qué se valida | Método | Con quién | Qué confirma |
|---|---|---|---|
| Navegación (DEC-01) | **Prueba de árbol** con las tareas J5–J12, sin diseño visual | 5 coordinadores + 2 de jefatura | Que encuentran cada tarea en su primer intento |
| Pendientes y Derivación SEPA | Prueba de usabilidad moderada con prototipo navegable | 5 coordinadores | RW-10 a RW-14, RW-70 a RW-73 |
| Crear una caravana | Prueba de tarea: crear una caravana de 3 días | 5 coordinadores | RW-30 a RW-37, tiempo frente a hoy |
| Importar resultados | Prueba con una plantilla llena con errores a propósito | 3–5 coordinadores | RW-63 a RW-65 |
| Plantilla de resultados | Entregar la plantilla a 2–3 establecimientos reales y observar qué devuelven | Médicos del establecimiento | RW-61, RW-62 y la viabilidad de la fase 4 |
| Registro en la app (DEC-04) | **Dos prototipos** (pasos frente a página única) en una jornada real o simulada, con cronómetro | 5 promotores | RM-20 a RM-31, tiempo por registro |
| Envío sin conexión | Prueba en modo avión: registrar, volver a tener señal, confirmar | 5 promotores | RM-60 a RM-66: ¿saben sin dudar qué se envió? |
| Indicadores | Prueba de 5 segundos y entrevista corta: «¿Qué decidiría con esta pantalla?» | Jefatura y dirección | RW-90 a RW-92, y responde Q-10 |

> [!tip] Cada prueba es también una entrevista
> Al terminar cada sesión, unos minutos con el guion de [[08 - Puntos clave, riesgos y preguntas abiertas#Guion base para entrevistas]] permiten responder las preguntas abiertas sin una etapa de investigación aparte.

## Métricas de éxito

Se miden en la primera ronda de prototipo (línea base) y después del lanzamiento. Los valores objetivo se fijan **después** de la línea base, salvo los que vienen de un estándar.

| Métrica | Cómo se mide | Objetivo |
|---|---|---|
| Tiempo por registro en la app | Cronómetro, desde "Nuevo registro" hasta guardar | Fijar después de la línea base; no empeorar en ninguna versión |
| Celulares inválidos que llegan a sede | Proporción de registros con celular inválido | Tender a 0 (la validación lo impide) |
| Registros que no se envían sin que el promotor lo sepa | Registros creados en la tableta frente a recibidos, sin aviso de error | 0 |
| Tiempo de prueba a resultado | Días desde la toma de la prueba hasta el resultado recibido | Fijar con Q-18 |
| Tiempo de resultado a derivación | Días desde el resultado sospechoso o positivo hasta la derivación | Fijar después de la línea base |
| Derivaciones fallidas sin resolver | Cantidad en "No se pudo derivar" con más de 48 h | 0 |
| Éxito en el primer intento (prueba de árbol) | Proporción de tareas encontradas al primer intento | Igual o mayor a 80 % |
| Usabilidad percibida | Cuestionario SUS por rol | 75 o más (referencia de eNav, "aceptable") |
| Confianza en el envío | Pregunta en la prueba: "¿Sabe si todo lo que registró se envió?" | Todos los promotores responden sin dudar |

## Definición de listo para diseñar

Un requerimiento pasa a diseño de alta fidelidad cuando:

- [ ] Tiene prioridad **Debe** o **Debería**.
- [ ] No tiene preguntas abiertas que lo **bloqueen** (o se aceptó un supuesto explícito y anotado).
- [ ] Sus términos están en el [[02 - Glosario y vocabulario de interfaz|glosario]].
- [ ] Los componentes que usa están en el [[06 - Requerimientos del sistema de diseño#Inventario de componentes|inventario]].
- [ ] Se sabe **cómo se va a validar** (tabla anterior).

## Definición de terminado para la UX

Una pantalla o flujo se da por terminado cuando:

- [ ] Cumple los requerimientos que cubre y los transversales (RT).
- [ ] Usa solo términos del glosario y tokens del sistema de diseño.
- [ ] Define sus cuatro estados (cargando, vacío, error, sin permiso).
- [ ] Pasó una ronda de prueba con prototipo con 5 personas del rol y se corrigieron los problemas graves.
- [ ] Cumple WCAG 2.2 AA (contraste, teclado, tamaños táctiles, zoom).
- [ ] Los requerimientos validados cambiaron su confianza en este documento.
