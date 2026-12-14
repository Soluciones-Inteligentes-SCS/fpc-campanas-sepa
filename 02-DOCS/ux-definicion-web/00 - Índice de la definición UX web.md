---
tags: [ux, web, definicion, indice]
fecha: 2026-12-14
version: 0.1
estado: borrador para prototipo low-fi
---

# Definición UX del portal web — Campañas FPC y derivación SEPA

> [!info] Qué es
> Es la nueva definición de la experiencia del **portal web**: quién lo usa, qué funcionalidades tiene, cómo se organiza, cómo se recorren las tareas y qué contenido lleva cada pantalla. Es la entrada directa del **prototipo HTML de baja fidelidad**.
> Se construye sobre la [[00 - Índice de la exploración UX|exploración UX]] (por qué) y los [[00 - Índice de requerimientos UX-UI|requerimientos UX/UI]] (qué debe cumplir). La app móvil se define después, con el mismo método.

## Cómo se ordena: los cinco planos de Garrett

Cada nota corresponde a un plano. Se lee de abajo arriba: cada plano depende del anterior.

```mermaid
flowchart BT
  E["Estrategia<br/>01 · Usuarios de la web"] --> A["Alcance<br/>02 · Funcionalidades"]
  A --> S["Estructura<br/>03 · Arquitectura de información<br/>04 · Flujos de tarea"]
  S --> K["Esqueleto<br/>05 · Pantallas y prioridad de contenido"]
  K --> LF(["06 · Prototipo low-fi"])
  LF -.valida.-> E
  SUP["Superficie<br/>alta fidelidad, después del low-fi<br/>06 · Requerimientos del sistema de diseño"] -.-> K
```

## Notas

1. [[01 - Usuarios de la web]]: los tres perfiles (coordinador, jefatura y administrador) y el médico de la fase 2, con sus objetivos, frustraciones, escenarios y la matriz de permisos.
2. [[02 - Funcionalidades de la web]]: 45 funcionalidades por área, con el usuario, los requerimientos que cumplen y si entran en el low-fi y en celular.
3. [[03 - Arquitectura de información y navegación]]: mapa del sitio con 22 pantallas y 9 diálogos, navegación por rol, patrón en computadora y celular, y rótulos.
4. [[04 - Flujos de tarea]]: 11 tareas de principio a fin, que también son los guiones de prueba.
5. [[05 - Inventario de pantallas y prioridad de contenido]]: la ficha de cada pantalla (pregunta que responde, contenido en orden de importancia, acciones, estados y comportamiento en celular).
6. [[06 - Guía para el prototipo low-fi]]: qué tiene que demostrar el prototipo, sus reglas, sus datos de ejemplo y cómo se prueba.
7. [[07 - Configuración del sistema]]: financiadores, tipos de campaña, intervenciones, tipos de cáncer y pruebas, y encuestas con versiones; qué se puede editar sin actualizar la app.
8. [[08 - Estabilidad visual y saltos de contenido]]: qué son los saltos de contenido, por qué importan en celular, cómo se evitan, reglas RT-70 a RT-79 y cómo se miden.
9. [[09 - Diseño de formularios]]: qué control usar según las opciones, cuándo validar, sin casillas en cascada, reglas RT-80 a RT-88 y america.gov como referencia visual.

## Lo que el equipo confirmó

| Fecha | Confirmación | Efecto en la web |
|---|---|---|
| 13/12 | SEPA es un sistema propio conectado por API | Derivar crea un prospecto; el seguimiento es de solo lectura; se elimina «Marcar enrolado» |
| 13/12 | Los resultados los envía el médico del establecimiento | Nueva área **Resultados** con plantilla, importación y captura rápida |
| 13/12 | El término es **participante** | Rótulo «Participantes» en lugar de «Padrón» |
| 13/12 | No hay investigación previa | Se diseña y se valida con el low-fi |
| 14/12 | Usuarios: coordinadores, jefatura (consulta) y un administrador aparte; los financiadores no entran | Tres navegaciones y tres inicios |
| 14/12 | Todos los coordinadores ven todo | Bandejas compartidas con última acción visible; sin «Mis campañas» |
| 14/12 | Se usa en computadora y también en celular | Nueve pantallas diseñadas también para celular |
| 14/12 | La jefatura quiere ver el flujo de participantes, de abordados a SEPA | El embudo completo es lo principal de Indicadores |
| 14/12 | Financiadores, tipos de campaña, intervenciones, pruebas y encuestas son editables | Nueva sección **Configuración** con encuestas versionadas |
| 14/12 | Los saltos de contenido deben ser mínimos, sobre todo en celular | Reglas RT-70 a RT-79 aplicadas en el low-fi y medidas con CLS |
| 14/12 | Los formularios no deben ser modulares a base de casillas; america.gov es mejor referencia que GOV.UK | Formulario de campaña rehecho con tarjetas, listas y pastillas; reglas RT-80 a RT-88 |
| 14/12 | Agregar pruebas con submenús; en Configuración, editar en modal y no en un panel al costado | Menú tipo de cáncer › prueba; editor de Configuración en modal (RW-119) |
| 14/12 | Alta fidelidad con la identidad visual de `fpc-front`; shadcn como biblioteca de UI | `frontend/` reescrito en Vite + React 19 con los tokens y componentes «Síntesis»; trato de tú; se mantiene la barra superior de la IA (03) |
| 14/12 | El submenú de «Agregar prueba» cambia el contenido del mismo desplegable, no abre otro al costado | Menú en dos niveles dentro de un Popover; ← o Esc vuelven a los tipos de cáncer |

## Lo que la web deja de ser

```mermaid
flowchart LR
  subgraph Hoy
    H1[Panorama con 26 cifras]
    H2[Padrón y derivación en una pestaña]
    H3[Modal de 35 campos]
    H4[Marcar enrolado a mano]
    H5[Catálogos en la barra principal]
  end
  subgraph Propuesta
    N1[Pendientes · Seguimiento · Indicadores]
    N2[Participantes · Derivación SEPA]
    N3[Página por secciones con borrador]
    N4[Estado que llega desde SEPA]
    N5[Administración en el menú de usuario]
  end
  H1 --> N1
  H2 --> N2
  H3 --> N3
  H4 --> N4
  H5 --> N5
```

## Supuestos que el low-fi debe poner a prueba

- La navegación híbrida (trabajo, consulta, análisis) se entiende mejor que la actual por entidad (DEC-01).
- Pendientes compartidos bastan para que un equipo sin cartera asignada no pierda casos.
- La búsqueda rápida de participante en la barra es útil desde cualquier pantalla.
- La jefatura entiende el embudo de un vistazo y sabe qué decidir con él (Q-10).
- La plantilla de resultados es aceptable para los médicos de los establecimientos.

## Pendiente fuera de la web

- La **API de SEPA** (Q-20): el low-fi simula sus respuestas con los estados del glosario.
- La definición de la **app móvil**, que sigue después con el mismo método.
