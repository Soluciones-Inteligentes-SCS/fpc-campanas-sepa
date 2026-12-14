---
tags: [ux, referentes, benchmark]
---

# 07 — Referentes y proyectos similares

← [[00 - Índice de la exploración UX]]

Estos sistemas resuelven problemas parecidos: **captura de datos de salud en campo, a menudo sin conexión, más una sede que monitorea y da seguimiento**. Interesa qué *aprendieron*, no copiar su interfaz.

## Ubicación de los referentes

```mermaid
quadrantChart
  title Referentes por enfoque y especificidad
  x-axis Captura en campo --> Gestión y análisis en sede
  y-axis Herramienta genérica --> Específico de salud o cáncer
  quadrant-1 Salud y gestión
  quadrant-2 Salud y campo
  quadrant-3 Captura genérica
  quadrant-4 Análisis genérico
  ODK y KoboToolbox: [0.15, 0.2]
  CommCare: [0.3, 0.55]
  CHT Medic: [0.35, 0.75]
  DHIS2 Capture: [0.25, 0.65]
  DHIS2 web y dashboards: [0.8, 0.65]
  Open Health Stack: [0.4, 0.6]
  mSaada Kenia: [0.3, 0.92]
  eNav: [0.65, 0.9]
  MINSA SIHCE: [0.7, 0.8]
  Sistema FPC: [0.5, 0.88]
```

El sistema FPC queda **en el medio**: igual que DHIS2, tiene una mitad de campo y una mitad de sede. Por eso DHIS2 es el referente estructural más cercano, y mSaada el más cercano por dominio.

## Fichas

### DHIS2: Android Capture + web (Universidad de Oslo)
- **Qué es:** sistema de información de salud usado por ministerios de salud en muchos países. Tiene una app Android para capturar y una web con dashboards.
- **Aprendizajes:**
  - Tiene un **sistema de diseño móvil** propio (biblioteca en Figma y componentes) separado del web: reconoce que campo y sede son contextos distintos.
  - En la versión 3.2 **eliminaron una pantalla de resumen** para que el usuario entre directo a capturar al elegir el conjunto de datos: menos pasos hacia la tarea principal.
  - **Íconos y colores configurables** en las opciones, para entornos de baja alfabetización.
  - Un conjunto de datos solo se descarga **con conexión**; después la captura sigue sin conexión. Hay una frontera clara entre lo que necesita red y lo que no.

### CommCare (Dimagi)
- **Qué es:** plataforma de apps para trabajadores comunitarios de salud.
- **Aprendizajes:**
  - **"Design under the mango tree":** diseñar en el lugar de trabajo, con los trabajadores.
  - Imágenes, audio y video para usuarios con baja alfabetización.
  - Recomiendan **definir los objetivos y los datos requeridos antes de escribir preguntas**.
  - En un estudio en India (NordiCHI 2012), las trabajadoras valoraban la herramienta también por el **respeto social** que les daba en su comunidad. La herramienta influye en la identidad del promotor, no solo en su productividad.

### ODK y KoboToolbox
- **Qué es:** captura de formularios genérica y abierta, el estándar de facto en encuestas de campo.
- **Aprendizajes:**
  - En Filipinas, **algunos actores consideraron ODK demasiado complejo**. Aun así, tras usar los formularios móviles unas pocas veces, la preferencia de los encuestadores **subió a 76 %** (25 de 33). La primera impresión no predice la adopción: **probar en campo** cambia la opinión.
  - En Liberia rural, un piloto con ODK para 317 trabajadores **sincronizaba sin red celular**, pasando datos entre dispositivos.

### Community Health Toolkit (Medic)
- **Qué es:** herramientas abiertas para trabajadores comunitarios, offline-first, con **tareas** y **metas**.
- **Aprendizajes (rediseño de la lista de tareas, 2025, con 12 trabajadores y supervisores en Kenia y Zanzíbar):**
  - Asumían que la app debía definir la urgencia; las conversaciones mostraron que **los trabajadores priorizan de otra forma**.
  - **El color comunica prioridad sin generar alarma**, si se usa con mesura.
  - Es el referente más claro para el problema de **"qué requiere acción hoy"** (J5, J10 en [[03 - Actores, interesados y necesidades]]).

### Google Open Health Stack: guías de diseño
- **Qué es:** guías de diseño para apps de salud basadas en FHIR.
- **Aprendizajes:** son las fuentes de los patrones de captura (scroll largo frente a paginado, minimizar el texto libre, validar al instante) y de offline (estados de sync, no tratar offline como error, evitar el fallo silencioso). Ver [[02 - Fundamentos de UX aplicables]].

### mSaada (Kenia): tamizaje de cáncer de cuello uterino
- **Qué es:** app para tamizaje basado en VPH realizado por trabajadores comunitarios, evaluada en un sitio periurbano y otro rural.
- **Por qué es el referente más cercano:** mismo dominio (tamizaje de cáncer), mismo actor (trabajador de campo) y mismo contraste urbano-rural que las caravanas FPC.
- **Aprendizaje:** la **observación del flujo de trabajo** reveló mejoras de flujo, de calidad del dispositivo y de diseño de la app. Los tres factores se cruzan: no todo se resuelve con la interfaz.

### eNav: navegación digital de pacientes (EE. UU.)
- **Qué es:** sitio de navegación para el tamizaje de cáncer colorrectal en centros de salud comunitarios.
- **Aprendizaje:** obtuvo un **SUS ≈ 75** (aceptable). Aun así, **parte de los pacientes no tenía acceso ni habilidades digitales** para usarlo en casa. Una buena usabilidad no garantiza el acceso. Es relevante para SEPA: ¿el contacto con el paciente debe ser digital o humano?

### MINSA SIHCE (Perú)
- **Qué es:** sistema de historia clínica electrónica del MINSA.
- **Aprendizajes:**
  - **Integra RENIEC:** al buscar por DNI trae los datos en solo lectura. Es un precedente nacional del patrón "DNI → datos".
  - **Ley de Jakob:** si coordinadores o promotores ya usan SIHCE o HIS-MINSA, sus convenciones (orden de campos, vocabulario) son **expectativas previas** que conviene conocer.

## Qué aprendizaje responde a qué problema

```mermaid
flowchart LR
  subgraph Problemas FPC
    P1[Web saturada y sin jerarquía]
    P2[Registro de personas lento o con errores]
    P3[Trabajo sin conexión]
    P4[Casos que se pierden entre traspasos]
    P5[Necesidades no definidas]
  end
  subgraph Aprendizajes
    L1[DHIS2: contextos separados y menos pasos]
    L2[CHT: tareas priorizadas con color]
    L3[OHS: captura y estados de sync]
    L4[CommCare: diseñar en el lugar]
    L5[ODK: probar en campo cambia la opinión]
    L6[mSaada: flujo, dispositivo e interfaz se cruzan]
    L7[Few y Shneiderman: un trabajo por pantalla]
  end
  P1 --- L7
  P1 --- L1
  P2 --- L3
  P2 --- L6
  P3 --- L3
  P3 --- L1
  P4 --- L2
  P5 --- L4
  P5 --- L5
```

## Por investigar

- [ ] Revisar el **DHIS2 Mobile Design System** (componentes de formulario y validación).
- [ ] Leer completo el estudio de **mSaada** (ver [[09 - Fuentes]]), en especial los hallazgos del flujo de trabajo.
- [ ] Averiguar si la FPC o los establecimientos ya usan **HIS-MINSA o SIHCE** (ley de Jakob).
- [ ] Revisar el estudio de **Medic** sobre la lista de tareas como referencia de priorización.
