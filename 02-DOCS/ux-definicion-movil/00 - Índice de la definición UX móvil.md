---
tags: [ux, movil, definicion, indice]
fecha: 2026-12-14
version: 0.1
estado: borrador para prototipo low-fi
---

# Definición UX de la app móvil — Campañas FPC

> [!info] Qué es
> Es la definición de la experiencia de la **app de campo** (`campanas-fpc/android`), con el modelo nuevo que ya usan la web y el backend: actividades por campaña, resultado por prueba, una derivación por hallazgo, acompañante en menores y documentos DNI, CE o CPP. Sigue el mismo método que la [[00 - Índice de la definición UX web|definición web]] y es la entrada del prototipo low-fi móvil.
> Reemplaza, donde se contradicen, a `campanas-fpc/docs/flujos.md` (noviembre) y al supuesto de tableta de [[05 - Requerimientos de la app móvil]].

## Las cuatro metas que ordenan todo

| Meta | Qué significa en la app | Cómo se mide |
|---|---|---|
| **Registrar rápido** | Del «Registrar» al «Guardado» sin pasos que no apliquen a la actividad del día; la fila no espera a la app | Tiempo por registro y toques por registro (línea base en la prueba del low-fi) |
| **Nunca bloquear** | Se guarda con lo mínimo (documento y nombre). Lo que falta queda visible como tarea, no como error | Registros abandonados; registros guardados incompletos que luego se completan |
| **Editar con precisión** | Se corrige **solo la sección** que hace falta, en cualquier momento, sin rehacer el flujo | Toques para corregir un celular; correcciones hechas en la app frente a la web |
| **Ver a la gente y las campañas** | El padrón de las campañas está en el teléfono, sin conexión; cada campaña muestra sus actividades y su avance | Búsquedas resueltas sin conexión; duplicados evitados |

## Notas

1. [[01 - Usuario, contexto y gestión de la app]]: el promotor, sus escenarios y cómo la sede configura desde la web lo que la app muestra.
2. [[02 - Funcionalidades de la app]]: 35 funcionalidades por área (y 2 que salen), con prioridad y lo que cambia frente a la app actual.
3. [[03 - Arquitectura y navegación de la app]]: cuatro pestañas, el contexto de registro y el estado de envío siempre visible.
4. [[04 - Flujos de tarea de la app]]: 9 tareas de principio a fin, que también son los guiones de prueba.
5. [[05 - Inventario de pantallas de la app]]: la ficha de cada pantalla, con su **intención** (qué quiere lograr el usuario), su contenido por prioridad, sus acciones y sus estados.
6. [[06 - Cambios de modelo y contrato]]: lo que debe cambiar en `mobile-dtos.ts` y en las rutas `/api/mobile/*`.
7. [[07 - Perfil de campo del sistema de diseño]]: cómo se adapta el DS de la app (tokens de `fpc-front`) y qué componentes entran, cambian o salen.
8. [[08 - Preguntas clave para validar con campo y sede]]: preguntas para entrevistas y observación, con lo que cambia según cada respuesta. Incluye la decisión de encuestas en la app, en papel con OCR o mixtas.

## Lo que el usuario decidió (14/12)

| Decisión | Efecto en la app | Reemplaza |
|---|---|---|
| El promotor ve el **padrón completo** de las campañas publicadas, no solo lo suyo | Se baja el padrón cifrado; búsqueda y duplicados sin conexión; se ve quién registró a cada participante | D17, D32 |
| **Edición por sección, sin bloqueo** | La jornada deja de bloquear: solo agrupa el día. Solo bloquean las reglas del servidor (p. ej. derivación ya enviada) | D08, D09, D26, D31 |
| «Contactar» pasa a **Seguimiento**, de solo lectura | Se quita «Validar y enviar». La sede confirma la derivación en la web | D18, D35 |
| **Teléfono personal**, gama baja | Una mano, unos 360 dp, la acción principal abajo; la tableta funciona pero no se optimiza | Supuesto de tableta en RM |

## Lo que la app deja de ser

```mermaid
flowchart LR
  subgraph Hoy
    H1[Slider para abrir la jornada]
    H2[Registros de solo lectura al cerrar]
    H3[Editar = rehacer el flujo completo]
    H4[Solo mis registros del teléfono]
    H5[Validar y enviar a SEPA]
    H6[Un resultado global por ficha]
    H7[Campaña plana]
  end
  subgraph Propuesta
    N1[El día se abre solo con el primer registro]
    N2[Siempre editable por sección]
    N3[Hoja de una sección]
    N4[Padrón de la campaña, sin conexión]
    N5[Seguimiento de solo lectura]
    N6[Resultado por prueba, opcional]
    N7[Campaña con actividades por día y lugar]
  end
  H1 --> N1
  H2 --> N2
  H3 --> N3
  H4 --> N4
  H5 --> N5
  H6 --> N6
  H7 --> N7
```

## Supuestos que el low-fi debe poner a prueba

- El **contexto de registro** (campaña y actividad preseleccionadas por fecha) evita elegir campaña en cada registro sin confundir al promotor.
- Guardar incompleto y ver «Le falta…» no hace que los datos lleguen peor a la sede (comparar con el flujo obligatorio actual).
- La búsqueda por documento al empezar el registro evita duplicados sin frenar la fila.
- El promotor entiende el Seguimiento sin explicación y no espera poder actuar sobre SEPA.
- Una pregunta de encuesta por pantalla es más rápida que la lista agrupada actual.

## Preguntas abiertas

| # | Pregunta | Propuesta mientras tanto |
|---|---|---|
| QM-01 | ¿La app tutea («Escribe el nombre») como la web, o mantiene el «usted» actual? | Tutear, por coherencia con la web hi-fi |
| QM-02 | ¿Hay asignación de promotores a campañas? Hoy `sync/pull` entrega todas las publicadas | Todos ven todas las publicadas, como en la web («todos ven todo») |
| QM-03 | ¿Puede el promotor agregar en campo una prueba que no estaba planificada (D15)? | No: la configuración vive en la web. Se anota en Observación |
| QM-04 | ¿Puede editar participantes registrados por otro promotor o importados en la web? | Sí, por sección, con «Editado por…» visible y registro de quién cambió qué |
| QM-05 | ¿Se piden peso y talla en la ficha infantil? ¿Para qué se usan? | Mantener opcionales y fuera del camino rápido |
| QM-06 | ¿Cuánto tiempo se conserva el padrón en el teléfono después de cerrar una campaña? | 30 días después del cierre; luego se borra del teléfono (no del servidor) |
| QM-07 | ¿Sigue la observación por audio con transcripción (D14)? | Sí, opcional, en la ficha; no es un paso del registro |
