---
tags: [ux, riesgos, preguntas, investigacion]
---

# 08 — Puntos clave, riesgos y preguntas abiertas

← [[00 - Índice de la exploración UX]]

## Puntos clave

1. **La saturación es un síntoma de estrategia, no de estilo.** Mientras no esté decidido *qué necesita cada actor en cada momento*, cualquier rediseño visual volverá a llenarse. ([[02 - Fundamentos de UX aplicables#Los cinco planos de Garrett]])
2. **El usuario más frecuente es el que menos voz tiene.** El promotor usa el sistema a diario y no ha participado en su definición. ([[03 - Actores, interesados y necesidades#Mapa de interesados]])
3. **El valor del sistema está en los traspasos.** Promotor → coordinador → call center → enrolamiento. Los casos se pierden en las uniones, no en las pantallas. ([[04 - Servicio de punta a punta]])
4. **Trabajar sin conexión es el estado normal en campo.** No es un caso extremo. ([[06 - App móvil - alcance y restricciones de campo#El entorno de campo en Perú]])
5. **"Sencillo" tiene que poder medirse.** Hace falta saber el tiempo por registro, los errores, las correcciones y la confianza en la sincronización antes de decidir nada. ([[06 - App móvil - alcance y restricciones de campo#Lo que significa "registrar y editar debe ser sumamente sencillo"]])
6. **La confianza en los datos es la base.** Una sola cifra inconsistente (el total fijo de 6343) hace dudar de todo el panel. ([[05 - Diagnóstico del portal web actual]])
7. **Vocabulario único.** Beneficiario, paciente, participante, persona y ficha: un concepto debe tener un solo nombre en todo el sistema.

## Riesgos

```mermaid
quadrantChart
  title Riesgos por probabilidad e impacto (estimados)
  x-axis Poco probable --> Muy probable
  y-axis Bajo impacto --> Alto impacto
  quadrant-1 Atender ya
  quadrant-2 Vigilar
  quadrant-3 Aceptar
  quadrant-4 Mitigar
  Casos SEPA perdidos en traspasos: [0.7, 0.95]
  Registros no sincronizados sin aviso: [0.6, 0.9]
  Teléfonos mal escritos: [0.8, 0.8]
  Promotor bloqueado por OTP sin señal: [0.45, 0.85]
  Rediseño sin investigar necesidades: [0.65, 0.7]
  Duplicados de personas: [0.6, 0.5]
  Catálogos sin Otros desactualizados: [0.5, 0.4]
  Baja adopción y regreso al papel: [0.4, 0.75]
  Exposición de datos de salud en el dispositivo: [0.3, 0.9]
```

## Preguntas abiertas para la FPC

### Sobre el servicio
- [ ] ¿Quién registra el **resultado** de las pruebas que tardan días (PAP, VPH, mamografía)? ¿Dónde y cuándo?
- [ ] ¿El **call center SEPA** usa este sistema? ¿Quién marca «enrolado» o «rechazado»?
- [ ] ¿Existe hoy un **flujo en papel o Excel** paralelo a la app? ¿Por qué se usa?
- [ ] ¿Qué **reportes** piden los financiadores (MSD, ASPERSUD…) y con qué frecuencia?
- [ ] ¿Cuál es la **meta** de una campaña: personas abordadas, tamizadas o enroladas?

### Sobre los usuarios
- [ ] ¿Cuántos promotores hay? ¿Son personal fijo, voluntarios o personal del establecimiento?
- [ ] ¿Qué **dispositivo** usan? ¿Propio, institucional o compartido?
- [ ] ¿Cuántas personas registra un promotor en una jornada típica? ¿Y en una de alta demanda?
- [ ] ¿Qué herramientas digitales usan ya a diario (WhatsApp, HIS-MINSA, SIHCE)?
- [ ] ¿Quién mira el panorama web, con qué frecuencia y **qué decisión toma** después de mirarlo?

### Sobre los datos
- [ ] ¿Qué campos del registro son **imprescindibles** para SEPA y cuáles se piden "por si acaso"?
- [ ] ¿Hay convenio o intención de consultar **RENIEC**?
- [ ] ¿Qué dice el consentimiento sobre el **almacenamiento en el dispositivo** y el audio?
- [ ] ¿Cuánto tiempo puede trabajar la app **sin conexión** antes de que la sesión expire?

## Plan de investigación sugerido

Es un orden de actividades, no un compromiso de fechas. Las fechas son ilustrativas para ver la secuencia y la duración relativa.

```mermaid
gantt
  title Investigación previa al diseño (ilustrativo)
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Entender
    Entrevistas con jefatura y dirección   :a1, 2026-12-14, 3d
    Entrevistas con coordinadores          :a2, after a1, 4d
    Entrevista con call center SEPA        :a3, after a1, 2d
  section Observar
    Acompañar una jornada de campaña       :b1, after a2, 2d
    Observar a un coordinador en sede      :b2, after a2, 1d
    Revisar planillas y reportes reales    :b3, after a3, 2d
  section Definir
    Validar proto-personas y job stories   :c1, after b1, 2d
    Blueprint validado del servicio        :c2, after c1, 2d
    Priorizar necesidades por actor        :c3, after c2, 2d
  section Medir línea base
    Tiempo y errores por registro          :d1, after b1, 3d
    Cuestionario SUS a usuarios actuales   :d2, after b1, 3d
```

```mermaid
flowchart LR
  I[Entrevistas] --> O[Observación en campo y sede]
  O --> V[Validar personas y job stories]
  V --> B[Blueprint validado]
  B --> P[Prioridades por actor]
  O --> M[Línea base medible]
  P --> D([Recién aquí: explorar diseño])
  M --> D
```

## Guion base para entrevistas

**Para coordinadores:**
1. Cuénteme qué hizo **la última vez** que preparó una campaña, paso a paso.
2. ¿Qué es lo primero que revisa al abrir el sistema? ¿Qué decide con eso?
3. Cuénteme de **un caso que se perdió** o se demoró en llegar a SEPA. ¿Qué pasó?
4. ¿Qué hace fuera del sistema (Excel, WhatsApp, papel)? ¿Por qué?

**Para promotores:**
1. Describa una jornada de principio a fin. ¿Dónde se demora más?
2. ¿Qué pasa cuando no hay señal?
3. ¿Qué dato es el más difícil de obtener o de escribir bien?
4. ¿Alguna vez se le perdió un registro o tuvo que repetirlo?

> [!tip] Regla de oro
> Preguntar por **episodios concretos del pasado** ("la última vez que…"), no por opiniones ni por el futuro ("¿le gustaría…?"). Es la base del enfoque *Jobs to be Done*.
