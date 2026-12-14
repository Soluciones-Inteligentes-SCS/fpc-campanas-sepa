---
tags: [ux, actores, necesidades, hipotesis]
---

# 03 — Actores, interesados y necesidades

← [[00 - Índice de la exploración UX]]

> [!warning] Todo aquí es hipótesis
> Lo derivé del código (`mobile-dtos.ts`, roles de usuario, vistas), del manual de usuario y del brief. **Nadie de la FPC lo ha validado todavía.** Son *proto-personas*: un punto de partida para entrevistar, no una conclusión. Cada necesidad tiene un nivel de confianza.

## Mapa de interesados

Los ejes son la influencia sobre el proyecto y la frecuencia de uso del sistema. La ubicación es una estimación.

```mermaid
quadrantChart
  title Interesados por influencia y uso
  x-axis Uso ocasional --> Uso diario
  y-axis Poca influencia --> Mucha influencia
  quadrant-1 Usuarios clave
  quadrant-2 Patrocinadores
  quadrant-3 Mantener informados
  quadrant-4 Usuarios operativos
  Dirección FPC: [0.15, 0.9]
  Financiadores CECO: [0.08, 0.7]
  Jefatura de programas: [0.4, 0.78]
  Coordinador de campañas: [0.8, 0.65]
  Administrador del sistema: [0.35, 0.45]
  Promotor de campo: [0.9, 0.3]
  Call center SEPA: [0.7, 0.4]
  Persona atendida: [0.2, 0.12]
  Establecimiento de salud: [0.12, 0.25]
```

**Lectura:** el **promotor** es quien más usa el sistema y el que menos influye en su definición. Es el patrón clásico que produce herramientas de campo difíciles de usar. Los **Principios de Desarrollo Digital** piden incluir a todos los grupos de usuarios en la planificación.

## Proto-personas

### Promotor/a de campo — *usuario de la app*
- **Contexto:** de pie, en exteriores o en un local comunal, con fila de personas, señal intermitente, batería limitada y quizá un dispositivo compartido.
- **Lo que hace:** abre la jornada, registra a cada persona (DNI, nombre, teléfono, sexo, edad, peso, talla, seguro, tutor si es menor), pide el consentimiento con firma, marca los exámenes, aplica encuestas y cierra la jornada.
- **Tensión principal:** **velocidad frente a calidad del dato**. Cada minuto extra por persona alarga la fila; cada dato mal escrito rompe la derivación (por ejemplo, un teléfono equivocado hace imposible el contacto SEPA).
- **Rol en el sistema:** `PROMOTER`.

### Coordinador/a de campañas — *usuario principal de la web*
- **Lo que hace:** planifica campañas y caravanas, revisa el padrón, corrige resultados, deriva casos a SEPA e importa listas en Excel.
- **Tensión principal:** **tiene trabajos muy distintos según el momento**: planificar (semanas antes), monitorear (durante la campaña) y cerrar y derivar (después). Hoy la web le muestra todo a la vez.
- **Rol en el sistema:** `COORDINADOR`.

### Jefatura / Dirección — *observa*
- **Lo que hace:** quiere saber si se cumplen las metas, dónde hay brechas y qué reportar a los financiadores.
- **Tensión principal:** necesita **pocas cifras confiables**, no un detalle operativo.

### Call center SEPA — *¿usuario?*
- **Lo que hace:** contacta a los casos derivados y confirma el enrolamiento o el rechazo.
- **Incógnita:** el DTO tiene `RemoteSepaStatusType = SENT | ENROLLED | REJECTED`, pero en la web es el coordinador quien marca «Enrolado». **¿Quién registra realmente el resultado del contacto?**

### Administrador/a
- **Lo que hace:** usuarios, catálogos (tipos de campaña, tamizajes, CECO, encuestas).
- **Tensión:** catálogos cerrados («sin Otros») frente a la realidad de campo, que siempre trae casos nuevos.

### Persona atendida — *no usa el sistema, pero lo vive*
- Da sus datos y firma el consentimiento. Su experiencia es la **velocidad de la fila**, la **claridad del consentimiento** y **si la llaman después**. El sistema existe para ella.

## Necesidades por actor

```mermaid
mindmap
  root((Necesidades))
    Promotor
      Registrar rápido sin perder datos
      Saber que lo guardado está a salvo
      No volver a escribir a quien ya vino
      Corregir un error al instante
      Trabajar sin señal
      Consentimiento claro para leer en voz alta
    Coordinador
      Saber qué requiere acción hoy
      Planificar sin olvidar nada
      Ver avance de la campaña en curso
      Corregir datos de campo
      Derivar sin perder casos
    Jefatura
      Pocas cifras confiables
      Comparar campañas y regiones
      Reportar a financiadores
    Call center SEPA
      Lista de a quién llamar
      Teléfono correcto y contexto clínico
      Registrar resultado del contacto
    Persona atendida
      Atención rápida
      Entender qué firma
      Ser contactada si sale sospechoso
```

## Job stories (hipótesis)

| # | Actor | Cuando… | quiero… | para… | Confianza |
|---|---|---|---|---|---|
| J1 | Promotor | hay una fila de personas esperando | registrar a cada una en el menor tiempo posible | atender a todos en la jornada | Alta |
| J2 | Promotor | estoy en una zona sin señal | registrar igual y saber qué falta enviar | no perder el trabajo del día | Alta |
| J3 | Promotor | me doy cuenta de que escribí mal un dato | corregirlo sin rehacer el registro | que la persona pueda ser contactada | Media |
| J4 | Promotor | vuelve alguien que ya registré (otra prueba u otro día) | encontrarlo y completar su registro | no duplicar personas | Media |
| J5 | Coordinador | llego por la mañana | ver solo lo que necesita mi acción | no revisar todo el padrón | Media |
| J6 | Coordinador | planifico una caravana de varios días | configurar cada día sin repetir lo común | no cometer errores en campo | Media |
| J7 | Coordinador | una campaña está en curso | ver cuántas personas van y si hay problemas | intervenir a tiempo | Baja |
| J8 | Coordinador | aparecen casos sospechosos | derivarlos con los datos completos | que SEPA pueda contactarlos | Alta |
| J9 | Jefatura | cierro el mes o el trimestre | ver avance frente a la meta por financiador | reportar y decidir | Baja |
| J10 | Call center | empiezo mi turno | tener la lista priorizada con teléfono y contexto | contactar a quien más urge | Baja |

> [!tip] Cómo subir la confianza
> Cada fila de confianza **Baja** es una pregunta para la entrevista. Ver el plan en [[08 - Puntos clave, riesgos y preguntas abiertas]].

## Matriz actor × módulo actual

Muestra quién usa (probablemente) cada sección de la web hoy. Un módulo que sirve a muchos actores con trabajos distintos suele terminar saturado.

| Módulo web | Promotor | Coordinador | Jefatura | Call center | Admin |
|---|---|---|---|---|---|
| Panorama y embudo | — | ● | ● | ◐ | — |
| Campañas | — | ● | ◐ | — | — |
| Padrón y derivación | — | ● | — | ● ? | — |
| Cobertura territorial | — | ◐ | ◐ | — | — |
| Catálogos | — | — | — | — | ● |

● uso principal · ◐ uso ocasional · ? por confirmar

**Observación:** el **Panorama** es la pantalla con más actores distintos y es la que más saturada se siente. No parece casualidad.
