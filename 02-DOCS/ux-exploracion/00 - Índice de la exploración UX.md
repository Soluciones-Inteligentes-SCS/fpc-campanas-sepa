---
tags: [ux, exploracion, indice]
fecha: 2026-12-09
estado: borrador para análisis
---

# Exploración UX — Campañas FPC y derivación SEPA

> [!info] Alcance
> Esto es una **exploración**: no contiene propuestas de diseño, pantallas ni soluciones.
> Reúne conceptos de UX con fuentes, el contexto del proyecto, los actores y sus necesidades (como hipótesis por validar), un diagnóstico del estado actual, referentes de proyectos parecidos y las preguntas abiertas.
> Los diagramas son bloques `mermaid`, que Obsidian dibuja con **pele**.

## Mapa de la exploración

```mermaid
mindmap
  root((Exploración UX FPC))
    Contexto
      Qué es el sistema
      Modelo de dominio
      Embudo SEPA
    Fundamentos UX
      Proceso y planos
      Métodos de investigación
      Leyes y heurísticas
      Datos y dashboards
      Formularios
      Offline y campo
    Actores y necesidades
      Proto-personas
      Mapa de interesados
      Job stories
    Servicio
      Blueprint
      Viaje del promotor
      Ciclo de vida del registro
    Diagnóstico web
      Arquitectura actual
      Carga visual
      Heurísticas de Nielsen
    App móvil
      Capacidades actuales
      Restricciones de campo
      Registro de personas
    Referentes
      DHIS2
      CommCare y ODK
      CHT Medic
      Open Health Stack
    Preguntas abiertas
      Riesgos
      Plan de investigación
```

## Notas

1. [[01 - Contexto y objetivos del proyecto]]: qué es el sistema, el modelo de dominio y el embudo clínico.
2. [[02 - Fundamentos de UX aplicables]]: conceptos y marcos de UX con fuentes, y por qué importan aquí.
3. [[03 - Actores, interesados y necesidades]]: quién usa el sistema, qué intenta lograr y con cuánta certeza lo sabemos.
4. [[04 - Servicio de punta a punta]]: el service blueprint, el viaje del promotor y los estados de un registro.
5. [[05 - Diagnóstico del portal web actual]]: por qué la web se siente saturada, con evidencia del código.
6. [[06 - App móvil - alcance y restricciones de campo]]: lo que ya hace la app, el entorno de campo y lo que exige registrar personas.
7. [[07 - Referentes y proyectos similares]]: qué resolvieron otros sistemas de salud en campo y qué enseñan.
8. [[08 - Puntos clave, riesgos y preguntas abiertas]]: lo que hay que validar con la FPC antes de diseñar.
9. [[09 - Fuentes]]: la bibliografía completa.

## Hallazgo central

> [!important]
> La saturación de la web es el **síntoma visible** (plano de superficie). La causa está en el **plano de estrategia**: las necesidades de cada actor no están definidas, así que la interfaz intenta mostrarlo todo a todos. Ver [[02 - Fundamentos de UX aplicables#Los cinco planos de Garrett]] y [[05 - Diagnóstico del portal web actual]].
