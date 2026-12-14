---
tags: [ux, requerimientos, principios, decisiones]
---

# 01 — Principios y decisiones de diseño

← [[00 - Índice de requerimientos UX-UI]]

Los principios son la **jerarquía de prioridades** que la exploración echó en falta ([[00 - Índice de la exploración UX#Hallazgo central]]). Sirven para desempatar: cuando dos requerimientos chocan, gana el que respeta el principio de número menor.

## Lo que cambió respecto a la exploración

El 13 de diciembre de 2026 el equipo respondió preguntas abiertas de la exploración. Estas respuestas son **hechos del proyecto**, no hipótesis:

| Tema | Hipótesis en la exploración | Respuesta del equipo | Efecto |
|---|---|---|---|
| Call center SEPA (Q-02) | ¿Usa este portal? ¿Quién marca «enrolado»? | **SEPA es un sistema propio, ya implementado e independiente**, con su módulo de prospectos. Campañas le envía prospectos con el detalle de la campaña; SEPA contacta, hace el seguimiento y enrola | El call center **no es usuario** de este portal. La web **deja de marcar «Enrolado» a mano**: el estado llega desde SEPA |
| Integración con SEPA | — | **API entre sistemas.** SEPA devuelve: prospecto recibido, intentos y contacto, enrolado como paciente activo y no enrolado con motivo | El seguimiento SEPA alimenta los **indicadores de impacto** de cada campaña |
| Resultados diferidos (Q-01) | ¿Quién registra los resultados de PAP, VPH y mamografía? | **El médico encargado del establecimiento de salud** envía los resultados a la FPC, hoy en archivos Word o Excel sin formato fijo | Aparece un **actor nuevo**: el médico del establecimiento. Fase 1: plantilla estándar que importa la FPC. Fase 2: acceso propio del médico |
| Metas (Q-05) | ¿Abordados, tamizados o enrolados? | **Hay metas, pero todavía no se miden.** Las candidatas son participantes abordados y enrolados en SEPA | Las metas se pueden configurar por campaña y son opcionales |
| Vocabulario (DEC-10) | Cinco términos para la misma persona | **Participante** | El glosario queda cerrado en ese punto |
| Investigación | Plan de entrevistas y observación antes de diseñar | **No habrá investigación previa.** Se diseña con lo que hay y se prueba con prototipos | Toda necesidad no confirmada se trata como **supuesto** y se valida con pruebas de prototipo (ver [[07 - Trazabilidad, priorización y validación#Plan de validación con prototipos]]) |

> [!note] Dispositivo del promotor
> El manual de usuario dice que las campañas visibles se publican "en las **tabletas** de los promotores". Se toma como supuesto que el dispositivo es una **tableta Android institucional** (Q-07 queda parcialmente respondida). El diseño de la app debe funcionar también en un teléfono, por si acaso.

### Actor nuevo: médico del establecimiento de salud

- **Quién es:** el médico o profesional responsable de las pruebas en la posta o el centro de salud donde se tomó la muestra.
- **Lo que hace hoy:** cuando el resultado está listo, lo envía a la FPC en un Word o un Excel con su propio formato.
- **Tensión principal:** reportar a la FPC es **trabajo extra** fuera de su sistema habitual (probablemente HIS-MINSA o SIHCE). Cuanto más se parezca a lo que ya hace, más probable es que lo haga a tiempo.
- **Job story (supuesto):**
  - **J11.** *Cuando* tengo listos los resultados de una campaña, *quiero* enviarlos a la FPC en un formato que no me obligue a reescribir datos, *para* cumplir sin perder tiempo de atención.
- **Job story de la sede (supuesto):**
  - **J12.** *Cuando* recibo resultados de un establecimiento, *quiero* cargarlos de una vez y ver cuáles no encajan con un participante, *para* que los casos sospechosos lleguen a SEPA sin demora.

### El servicio corregido

```mermaid
flowchart LR
  subgraph Campo
    PR[Promotor · app] --> R[(Registro del participante)]
  end
  subgraph Establecimiento
    MED[Médico del EESS] -->|Fase 1: plantilla Excel| IMP
    MED -.Fase 2: acceso propio.-> PORT[Ingreso de resultados]
  end
  subgraph CFPC["Campañas FPC (este sistema)"]
    R --> COORD[Coordinador · web]
    IMP[Importar resultados] --> COORD
    PORT -.-> COORD
    COORD -->|derivar| API{{API Campañas → SEPA}}
    IND[Indicadores de impacto]
  end
  subgraph SEPAX["SEPA (sistema propio)"]
    API --> PROS[Prospectos]
    PROS --> CC[Contacto y seguimiento]
    CC --> ENR[Paciente activo o no enrolado]
  end
  ENR -->|API: estado, intentos, motivo| IND
  ENR -->|API| COORD
```

## Principios

| ID | Principio | Qué exige en la práctica | Sale de |
|---|---|---|---|
| **PR-01** | **Nada se pierde en silencio** | Todo dato capturado tiene un estado visible hasta que el servidor lo confirma. Todo envío a SEPA tiene una confirmación o un error visible. Todo caso que entra al embudo tiene un responsable y una bandeja donde aparece | D2, R-registros no sincronizados, R-casos SEPA perdidos |
| **PR-02** | **Los traspasos tienen dueño** | Cada paso (médico → FPC → SEPA) tiene un responsable, una lista de pendientes y una antigüedad visible | Punto clave 3, D3, D5, CHT |
| **PR-03** | **Cada cifra se puede comprobar** | Ningún número se calcula sobre constantes. Todo indicador dice su alcance y su fuente (Campañas o SEPA) y lleva a la lista de participantes que lo componen | Punto clave 6, N5 (`const total = 6343`) |
| **PR-04** | **Un concepto, un nombre** | El [[02 - Glosario y vocabulario de interfaz|glosario]] es obligatorio en la web, la app, las plantillas, los manuales y las exportaciones | Punto clave 7, N2, N4 |
| **PR-05** | **Un trabajo por pantalla** | Cada pantalla responde una sola pregunta (operativa, táctica o estratégica) para un actor. Lo demás está a un clic | Few, Shneiderman, Garrett, diagnóstico del Panorama |
| **PR-06** | **Sin conexión es lo normal** | La app nunca trata la falta de señal como error ni bloquea el trabajo por ella. Lo que necesita red se hace antes de salir a campo | Punto clave 4, Osiptel, OHS, DHIS2 |
| **PR-07** | **Validar donde está la persona** | Los errores de DNI o teléfono se detectan al registrar, frente al participante, no días después en sede ni en SEPA | D4, Postel, OHS |
| **PR-08** | **Pedir solo lo que se usa** | Cada campo tiene un uso conocido (derivar, reportar, decidir). Si no lo tiene, se quita o se vuelve opcional | GOV.UK, Dimagi, D6 |
| **PR-09** | **Campo y sede son contextos distintos** | Un mismo conjunto de tokens, pero dos perfiles de interfaz: denso para la web y amplio para la app | DHIS2, Fitts |
| **PR-10** | **Accesible al sol y con una mano** | WCAG 2.2 AA es el piso, no la meta. En la app se apunta más alto en contraste y tamaño | WCAG 2.5.8, restricciones de campo |
| **PR-11** | **Privacidad por defecto** | Se muestra el mínimo de datos personales que la tarea necesita, a quien la necesita. Exportar, descargar y enviar a otro sistema deja rastro | Ley 29733, consentimiento, R-exposición de datos |

## Decisiones de estructura

Cada decisión tiene opciones, una recomendación y su estado: **Decidida** (por respuesta del equipo), **Propuesta** (recomendación que se valida con prototipo) o **Abierta** (falta información).

### DEC-01 — Cómo se organiza la navegación de la web · *Propuesta*

| Opción | A favor | En contra |
|---|---|---|
| A. Por entidad (como hoy: campañas, padrón, catálogos) | Conocida, estable, fácil de mapear a la base de datos | Mezcla trabajos distintos en una pantalla; los catálogos pesan lo mismo que el padrón |
| B. Por tarea (planificar, monitorear, derivar) | Encaja con las job stories J5–J8 | Las entidades se repiten en varias tareas; cuesta encontrar "la campaña X" |
| **C. Híbrida (recomendada)** | Entradas de **trabajo** ("Pendientes", "Resultados", "Derivación SEPA") y de **consulta** por entidad ("Campañas", "Participantes"). La administración sale de la navegación principal | Hay que explicar la diferencia entre "Pendientes" y las listas completas |

La estructura propuesta está en [[04 - Requerimientos del portal web#Arquitectura de información propuesta]]. **Validación:** prueba de árbol (*tree testing*) con las tareas J5–J12 sobre la estructura propuesta, antes de dibujar pantallas.

### DEC-02 — Dónde vive cada tipo de dashboard · *Propuesta*

El Panorama actual mezcla los tres tipos de Few ([[05 - Diagnóstico del portal web actual#Tipos de dashboard mezclados]]). Se separan así:

```mermaid
flowchart LR
  OP["Operativo: ¿qué hago ahora?"] --> P1[Inicio · Pendientes]
  TA["Táctico: ¿cómo va esta campaña?"] --> P2[Campaña · Seguimiento e impacto]
  ES["Estratégico: ¿qué impacto tenemos?"] --> P3[Indicadores]
  P1 -.- A1((Coordinador))
  P2 -.- A1
  P2 -.- A2((Jefatura))
  P3 -.- A2
  SEPA[(SEPA vía API)] -.contacto y enrolamiento.-> P2 & P3
```

Los datos de SEPA (contacto y enrolamiento) se muestran en el nivel **táctico** (por campaña) y en el **estratégico** (impacto acumulado). No se muestran en el inicio, salvo los errores de envío, que son operativos.

### DEC-03 — Cómo se presentan los formularios largos de la web · *Propuesta*

Según el criterio de [[02 - Fundamentos de UX aplicables#Ingresar datos: formularios]], los pasos de "crear campaña" **dependen entre sí**: el tipo decide si hay días de caravana y las pruebas deciden la ficha. Por eso no conviene un wizard estricto.

**Recomendación:** página propia con URL, **secciones** con un índice lateral que marca cuáles están completas, autoguardado de borrador y revelación progresiva de lo que depende del tipo. Los modales quedan solo para confirmaciones y tareas de un paso.

### DEC-04 — Cómo se presenta el registro de un participante en la app · *Propuesta*

**Recomendación:** **pasos por bloque** en el orden del ciclo de vida del registro ([[04 - Servicio de punta a punta#Ciclo de vida de un registro]]): *Identidad y contacto → Consentimiento → Pruebas → Encuesta → Revisar y guardar*. Los bloques son casi independientes, que es el caso en que el formato escalonado funciona. La ficha de sensibilización salta el bloque de pruebas.
**Lo que la cambiaría:** si en la prueba con prototipo el promotor salta entre bloques (por ejemplo, toma la prueba antes de firmar), conviene una sola página con secciones. **Validación:** comparar dos prototipos (pasos frente a página única) con promotores, midiendo el tiempo y los errores.

### DEC-05 — Cómo llegan los resultados de las pruebas diferidas · *Decidida*

El médico del establecimiento envía los resultados. Se resuelve en dos fases:

| Fase | Cómo | Quién opera en el sistema |
|---|---|---|
| **1** | **Plantilla estándar de resultados** (Excel) que la FPC entrega a cada establecimiento, con los participantes de la campaña ya listados. El médico completa el resultado por prueba y la devuelve. La FPC la **importa** con una vista previa que cruza por DNI y campaña | Coordinador |
| 1 (respaldo) | Si llega un Word u otro formato, el coordinador **ingresa los resultados a mano** en una vista de captura rápida en lote, sin abrir participante por participante | Coordinador |
| **2** | **Acceso propio del médico**: ve solo a los participantes de su establecimiento con resultado pendiente e ingresa o sube los resultados | Médico del EESS |

La fase 1 debe diseñarse para que la fase 2 reutilice el mismo modelo (mismos campos, mismos estados).

### DEC-06 — Cómo se deriva a SEPA y cómo vuelve el seguimiento · *Decidida*

- **Derivar** = crear un **prospecto** en SEPA por la API, con los datos del participante y el detalle de la campaña.
- El seguimiento (prospecto recibido, intentos de contacto, contactado, enrolado como paciente activo, no enrolado y motivo) **vuelve por la API** y es de **solo lectura** en Campañas.
- Se elimina la acción manual «Marcar enrolado SEPA».
- La web muestra el estado de la integración: cuándo se envió, si SEPA lo recibió, si falló y por qué, y la fecha de la última actualización recibida.

**Lo que falta definir con el equipo de SEPA** (BD-07): los nombres exactos de los estados y motivos, la frecuencia de actualización y qué hacer si SEPA rechaza un prospecto por datos incompletos.

### DEC-07 — Si el promotor ve el estado SEPA de sus registros · *Propuesta*

El dato ya llega a la app en `recordStatuses` (enviado, enrolado o rechazado). Mostrarlo no cuesta un cambio de contrato y puede motivar (estudio de CommCare). **Recomendación:** *Podría*, en "Mis registros", sin detalle clínico. **Validación:** preguntar en la prueba de prototipo si el promotor lo valora; revisar la privacidad (Q-13).

### DEC-08 — Cómo se mantiene la sesión en campo sin señal · *Abierta*

El OTP por correo necesita conexión. Si la sesión vence a mitad de una jornada sin señal, el promotor queda bloqueado (R-promotor bloqueado).
**Opciones:** sesión larga mientras haya una jornada abierta; desbloqueo local con PIN o biometría y renovación del token cuando vuelva la señal; o ambas.
**Recomendación:** que **nunca se pida OTP con una jornada abierta**. El desbloqueo local protege la tableta; el OTP se pide al abrir la jornada siguiente con conexión. **Falta:** decidir con quien es responsable de seguridad (Q-14).

### DEC-09 — Qué datos de otros participantes guarda la tableta · *Abierta*

Buscar a alguien que ya vino (J4) exige guardar datos personales en la tableta. **Recomendación:** solo los registros creados en esa tableta para campañas abiertas, que se borran cuando el envío está confirmado y la campaña se cierra. **Falta:** revisar el texto del consentimiento (Q-13).

### DEC-10 — Cómo se llama a la persona atendida · *Decidida*

**Participante.** *Paciente* (o *paciente activo en SEPA*) se reserva para quien SEPA enroló. Ver [[02 - Glosario y vocabulario de interfaz]].

### DEC-11 — Metas de campaña · *Propuesta*

Hay metas, pero todavía no se miden. **Recomendación:** dos metas **opcionales** por campaña: *participantes abordados* y *pacientes enrolados en SEPA*. Si una campaña no tiene meta, el indicador muestra el valor y la tendencia, sin barra de avance ni porcentaje inventado. Las metas por financiador se suman a partir de las campañas, y no se cargan aparte, hasta que la FPC diga lo contrario. **Falta:** el dato no existe en la base de datos (BD-08).
