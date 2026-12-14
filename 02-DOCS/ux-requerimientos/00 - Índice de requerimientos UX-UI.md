---
tags: [ux, ui, requerimientos, indice]
fecha: 2026-12-14
version: 0.2
estado: borrador v0, basado en hipótesis sin validar
---

# Requerimientos UX/UI — Campañas FPC y derivación SEPA

> [!info] Qué es este conjunto de notas
> Es el paso de **Descubrir** a **Definir** del doble diamante ([[02 - Fundamentos de UX aplicables#El proceso: doble diamante]]). Convierte la [[00 - Índice de la exploración UX|exploración UX]] en **requerimientos verificables**: qué debe hacer y cumplir la experiencia en la web y en la app. Se trabaja en los planos de **alcance** y **estructura** de Garrett, con algunas reglas de **esqueleto** y **superficie**.
> **No contiene pantallas.** Los wireframes vienen después, cuando cada requerimiento esté *listo para diseño* (ver [[07 - Trazabilidad, priorización y validación#Definición de listo para diseñar]]).

> [!warning] Versión 0: se diseña primero y se valida con prototipos
> No habrá investigación con usuarios antes de diseñar. Las proto-personas y las job stories siguen siendo **supuestos**, salvo las respuestas que dio el equipo el 13/12/2026 (SEPA como sistema propio conectado por API, resultados enviados por el médico del establecimiento, metas, y el término *participante*; ver [[01 - Principios y decisiones de diseño#Lo que cambió respecto a la exploración]]).
> Cada requerimiento lleva la confianza de la necesidad que lo origina y, si corresponde, la pregunta abierta que lo bloquea. La confianza sube con las pruebas de prototipo descritas en [[07 - Trazabilidad, priorización y validación#Plan de validación con prototipos]].

## Cómo se pasa de la exploración a los requerimientos

```mermaid
flowchart LR
  subgraph Exploración
    E1[Job stories J1–J10]
    E2[Puntos de dolor D1–D6]
    E3[Heurísticas de Nielsen]
    E4[Riesgos]
    E5[Referentes]
  end
  subgraph Definir
    P[Principios PR]
    DEC[Decisiones DEC]
    G[Glosario y estados]
  end
  subgraph Requerimientos
    RT[Transversales RT]
    RW[Portal web RW]
    RM[App móvil RM]
    UI[Sistema de diseño UI]
  end
  V[Validación: preguntas Q y métricas]
  E1 & E2 & E3 & E4 & E5 --> P
  P --> DEC --> RT & RW & RM & UI
  G --> RT & RW & RM & UI
  RT & RW & RM & UI --> V
  V -.cambia la confianza.-> P
```

## Notas

1. [[01 - Principios y decisiones de diseño]]: lo que cambió con las respuestas del equipo (SEPA externo, médico del establecimiento, metas), 11 principios y 11 decisiones de estructura con su estado.
2. [[02 - Glosario y vocabulario de interfaz]]: un nombre por concepto, las etiquetas de cada estado y la tabla de reemplazo de los filtros actuales.
3. [[03 - Requerimientos transversales]]: confianza en los datos, validación, estados del sistema, accesibilidad, privacidad, rendimiento y lenguaje. Valen para la web y la app.
4. [[04 - Requerimientos del portal web]]: arquitectura de información propuesta y requerimientos por área de trabajo.
5. [[05 - Requerimientos de la app móvil]]: requerimientos de campo, cada uno clasificado según si cabe en el contrato actual con el APK.
6. [[06 - Requerimientos del sistema de diseño]]: problemas del `MASTER.md` actual, reglas de color y densidad, y el inventario de componentes.
7. [[07 - Trazabilidad, priorización y validación]]: 22 preguntas abiertas, 10 brechas de datos y de contrato, matrices de trazabilidad, fases, plan de validación con prototipos y métricas de éxito.

## Cómo leer un requerimiento

| Campo | Valores | Significado |
|---|---|---|
| **ID** | `PR`, `DEC`, `RT`, `RW`, `RM`, `UI`, `Q`, `BD` + número | Principio, decisión, transversal, web, móvil, interfaz, pregunta abierta, brecha de datos o contrato |
| **Prioridad** | **Debe**, **Debería**, **Podría** | MoSCoW. *Debe*: sin esto el servicio falla o pierde casos. *Debería*: mejora importante. *Podría*: si hay tiempo o evidencia |
| **Confianza** | Alta, Media, Baja | Cuánto sabemos de la necesidad que lo origina (heredada de [[03 - Actores, interesados y necesidades#Job stories (hipótesis)]]) |
| **Origen** | J#, D#, N#, R-…, PR-# | Job story, punto de dolor, heurística de Nielsen, riesgo o principio del que sale |
| **Depende de** | Q-#, DEC-#, BD-# | Lo que hay que resolver antes de diseñarlo |
| **Viabilidad** (solo móvil) | App, Servidor, Contrato | Dónde hay que cambiar algo. *Contrato* significa tocar `shared/mobile-dtos.ts` y coordinar una nueva versión del APK |

Los requerimientos se escriben como **qué** debe lograr la interfaz, no **cómo** se ve. Cuando una frase propone una forma concreta (por ejemplo, "página con secciones"), es porque ya hay un criterio en la exploración que la justifica; aun así se valida con usuarios.

## Resumen

| Grupo | Debe | Debería | Podría | Total |
|---|---|---|---|---|
| Transversales (RT) | 43 | 13 | 3 | 59 |
| Portal web (RW) | 55 | 29 | 6 | 90 |
| App móvil (RM) | 27 | 16 | 5 | 48 |
| Sistema de diseño (UI) | 10 | 3 | 0 | 13 |
| **Total** | **135** | **61** | **14** | **210** |

> [!note] Muchos *Debe*
> Casi dos de cada tres requerimientos son *Debe* porque incluyen pisos que no se negocian (accesibilidad, privacidad, no perder datos). Lo que ordena el trabajo son las [[07 - Trazabilidad, priorización y validación#Fases|fases]], no solo la prioridad.

> [!important] Por dónde empezar
> Una parte de los requerimientos tiene confianza **alta** y **ninguna dependencia**: corregir cifras con totales fijos, unificar el vocabulario, dar URL propia a cada vista, no perder formularios, separar el color de marca del color de estado y mostrar el estado de envío en la app. Es la **fase 0** y se puede diseñar ya.
> El bloqueo más importante es externo: **cómo es la API de SEPA** (Q-20, BD-07). Sin ella no se puede diseñar con certeza la derivación ni los indicadores de impacto. Ver [[07 - Trazabilidad, priorización y validación#Fases]].
