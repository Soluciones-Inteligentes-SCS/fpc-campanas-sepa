---
tags: [ux, web, configuracion, catalogos, encuestas]
fecha: 2026-12-14
---

# 07 — Configuración del sistema

← [[00 - Índice de la definición UX web]]

Las campañas usan datos que **no son fijos**: financiadores, tipos de campaña, intervenciones, tipos de cáncer, pruebas y encuestas. Cambian con los proyectos y los convenios, así que se editan en el sistema y no en el código. Esta nota define qué se configura, con qué reglas y en qué pantallas. Se prueba en el [[06 - Guía para el prototipo low-fi|prototipo low-fi]] (sección **Configuración**).

> [!question] Quién edita (Q-23)
> **Propuesta:** el administrador edita y los coordinadores consultan, porque un cambio en la configuración afecta a todas las campañas y a las tabletas. Falta confirmar si algún coordinador también debe poder crear pruebas o encuestas. En el prototipo, «Ver como: Coordinador» muestra la configuración en solo lectura.

## Qué se configura

| Catálogo | Qué define | Campos | Dónde se usa | Límite actual de la app |
|---|---|---|---|---|
| **Financiadores** | Quién financia la campaña (centro de costo) | Nombre del proyecto, código CECO (3 dígitos, único), descripción | Formulario de campaña, filtros, Indicadores y reportes | Ninguno: viaja como `CostCenterDto` |
| **Tipos de campaña** | Cómo se organiza la campaña | Nombre (único), descripción, **«Se organiza por días»** | Formulario de campaña (lugar y fechas o días), filtros | Ninguno: ya existe `es_caravana` en la base de datos |
| **Intervenciones** | Qué se hace en la jornada | Nombre visible, descripción. Lo que pide en la ficha es fijo | Formulario de campaña y ficha de la app | **Una intervención nueva necesita actualizar la app** (BD-11) |
| **Tipos de cáncer y pruebas** | Qué pruebas se pueden tomar | Tipo: nombre, color en la app, ficha pediátrica, orden. Prueba: nombre, orden, estado | Formulario de campaña, ficha de la app, resultados, filtros | La ficha pediátrica hoy se deduce del id `INFANTIL` (BD-14) |
| **Encuestas** | Preguntas de sensibilización | Nombre; preguntas con texto, tipo de respuesta y opciones; estado y versión | Formulario de campaña y ficha de la app | Solo «una opción» y «varias opciones» (BD-12). Sin versiones (BD-13) |

**Fuera de esta sección por ahora:**
- **Plantillas de consentimiento:** son texto legal con versión, y su cambio necesita una revisión legal.
- **Establecimientos:** son 16 623 del MINSA y se actualizan por importación, no a mano.
- **Motivos de no enrolado:** los define SEPA.
- **Roles:** se gestionan en Usuarios.

## Reglas comunes a todos los catálogos

1. **Lo que se usó no se elimina: se desactiva.** Un elemento desactivado deja de aparecer al crear o editar campañas. Las campañas que ya lo usan no cambian. Solo se puede eliminar lo que nunca se usó (RW-111).
2. **Se ve dónde se usa antes de cambiarlo:** cuántas campañas, cuántas en curso y, en las pruebas, cuántos registros (RW-118).
3. **Un nombre se guarda una sola vez.** Renombrar cambia el nombre en todas las campañas, también en las pasadas, porque las campañas guardan la referencia y no el texto (RW-120, BD-15).
4. **Sin repetidos:** no hay dos nombres iguales en un catálogo, sin importar mayúsculas y tildes, ni dos códigos CECO iguales. Una prueba no se repite entre tipos de cáncer.
5. **Llega a las tabletas en la próxima sincronización**, y la pantalla lo dice. No hay que avisar a los promotores.
6. **Último cambio visible:** quién y cuándo, como en el resto del sistema (RT-05).
7. **El comportamiento viene de un atributo, no del nombre.** «Cómo se organiza» (en un lugar o por días) se elige con tarjetas de opción y «Ficha en la app» (adulto o pediátrica) con un control segmentado ([[09 - Diseño de formularios|nota 09]]). Así, un tipo nuevo como «Caravana escolar» funciona sin cambiar el código (RW-121).
8. **Validación sin saltos:** cada campo tiene su mensaje en un espacio reservado (RT-72).

## Encuestas: ciclo de vida y versiones

Las respuestas de los participantes apuntan a cada pregunta. Si se edita una pregunta ya respondida, sus respuestas cambian de significado. Por eso, **una encuesta publicada no se edita en su lugar: se publica una versión nueva** (RW-122, BD-13).

```mermaid
stateDiagram-v2
  [*] --> Borrador: Nueva encuesta
  Borrador --> Publicada: Publicar (v1)
  Publicada --> CambiosSinPublicar: Editar y guardar borrador
  CambiosSinPublicar --> Publicada: Publicar (v2, v3…)
  Publicada --> Archivada: Archivar
  Archivada --> Publicada: Restaurar
  Borrador --> [*]: Eliminar borrador
```

- **Borrador:** no aparece en las campañas. Se puede eliminar.
- **Publicada (vN):** se puede elegir en las campañas. Las tabletas la reciben al sincronizar.
- **Cambios sin publicar:** las tabletas siguen con la versión publicada hasta que se publique la siguiente.
- **Archivada:** no aparece al crear campañas. Las campañas que la usan y sus respuestas la conservan.
- **Tipos de respuesta:** una opción, varias opciones, y **sí o no**. «Sí o no» es un atajo que se guarda como una opción, así que funciona con la app actual. Número, fecha o texto libre necesitan actualizar la app (BD-12), y la pantalla lo dice en lugar de ocultarlo (RW-124).
- **Validación al publicar:** nombre, al menos una pregunta, texto en cada pregunta, al menos 2 opciones con texto y sin opciones repetidas.

> [!question] Q-24 — Versión nueva con una campaña en curso
> Si se publica la v3 mientras una caravana está en curso, ¿los promotores la reciben a mitad de la jornada o la campaña conserva la versión con la que empezó? **Propuesta:** cada campaña conserva la versión con la que se creó hasta cerrarse, y las campañas nuevas usan la última. Así el prototipo lo muestra en el diálogo D-09. Necesita que la campaña guarde la versión de la encuesta (BD-13).

## Pantallas

| ID | Pantalla | Ruta | Contenido |
|---|---|---|---|
| P-19 | Configuración | `/configuracion` | **Resumen** con una tarjeta por catálogo (activos, desactivados, último cambio) y las reglas comunes |
| P-19 | Catálogo | `/configuracion/financiadores`, `/tipos-de-campana`, `/intervenciones`, `/pruebas` | **Lista y editor en modal** (ver abajo) |
| P-20 | Encuestas | `/configuracion/encuestas` | Lista con estado, versión, número de preguntas, uso y último cambio |
| P-22 | Editor de encuesta | `/configuracion/encuestas/:id` | Preguntas a la izquierda y **vista previa como en la app** a la derecha, actualizada mientras se escribe |

| ID | Diálogo | Se abre desde |
|---|---|---|
| D-08 | Desactivar un elemento en uso: cuántas campañas, cuántas en curso y qué pasa con ellas | P-19 |
| D-09 | Publicar la versión nueva de una encuesta en uso, con aviso si hay campañas en curso | P-22 |

### Patrón lista y editor en modal

Decisión del equipo (14/12): el editor se abre en un **modal** sobre la lista, no en un panel al costado.

- **Estructura del modal:**
  - Arriba, el nombre, el estado y el uso, con ✕ para cerrar.
  - En el medio, los campos; esa parte es la única que se desplaza.
  - Abajo, fijo, Desactivar o Eliminar a la izquierda, y Cancelar y **Guardar cambios** a la derecha.
- **La lista no se mueve:** el modal se superpone, así que abrirlo y cerrarlo no reacomoda nada ([[08 - Estabilidad visual y saltos de contenido|estabilidad visual]]). Lo de atrás queda inerte, la página no se desplaza detrás y el foco no sale del modal.
- **Al cerrar:** con ✕, Cancelar, Esc o un clic fuera, el foco vuelve al «Editar» que lo abrió. Si hay cambios sin guardar, aparece D-03 encima del modal.
- **Diálogos de confirmación encima del modal:** D-08 (desactivar) se abre sobre el editor, y Esc cierra solo el de arriba.
- **Al redibujar:** subir, bajar o renombrar una prueba conserva el desplazamiento interno y el foco.
- **En celular:** el modal ocupa toda la pantalla, y Guardar cambios va primero y a todo el ancho.
- **El editor tiene URL** (`?editar=F-802`), así que se puede compartir o recargar.
- **Por qué no es el modal de 35 campos de hoy (DEC-03):** cada editor tiene entre 2 y 6 campos y una lista de pruebas. La campaña, que es el formulario largo, sigue en una página propia.
- **Pruebas como lista:** agregar, renombrar en su misma fila (la fila no cambia de alto), subir, bajar, desactivar o quitar si nunca se usó (RW-112).
- **Cambios sin guardar:** si se cierra el modal o se cambia a otro elemento con cambios, aparece D-03.

## Tareas de prueba

| ID | Tarea | Usuario | Guion | Éxito |
|---|---|---|---|---|
| T-12 | Agregar una prueba y usarla en una campaña | Administrador, luego coordinador | «La fundación empezará a ofrecer el autoexamen guiado de mama. Agréguelo y verifique que se puede elegir al crear una campaña» | Lo logra sin ayuda en menos de 2 minutos y lo encuentra en el formulario de campaña |
| T-13 | Crear y publicar una encuesta | Administrador | «Arme una encuesta de salud bucal con 3 preguntas y publíquela» | Publica sin errores y la reconoce en la vista previa |
| T-14 | Cambiar una encuesta en uso | Administrador | «Agregue una pregunta a la encuesta de cáncer de mama» | Explica con sus palabras que se crea una versión nueva y que las respuestas anteriores no cambian |
| T-15 | Retirar un financiador | Administrador | «El Proyecto MSD terminó. Que no aparezca en las campañas nuevas» | Lo **desactiva** en lugar de buscar cómo eliminarlo y entiende que las campañas pasadas lo conservan |

## Requerimientos

| ID | Requerimiento | Prioridad |
|---|---|---|
| RW-117 | Sección **Configuración** propia, con resumen y una pestaña por catálogo. Edita el administrador y consultan los coordinadores (Q-23) | Debe |
| RW-118 | Cada elemento muestra dónde se usa y su último cambio | Debe |
| RW-119 | Lista y **editor en modal** con cabecera y pie fijos; en celular, a pantalla completa. El foco queda dentro y vuelve al cerrar | Debe |
| RW-120 | Renombrar se refleja en todas las campañas, porque se guarda la referencia; se avisa el impacto si está en uso | Debe |
| RW-121 | El comportamiento sale de atributos («Se organiza por días», «Usa la ficha pediátrica»), no del nombre ni del id | Debería |
| RW-122 | Encuestas con estado y versión; publicar crea una versión nueva y las respuestas conservan la suya | Debe |
| RW-123 | Editor de encuestas con tipos de respuesta, opciones como lista, ordenar, duplicar, quitar, vista previa en vivo y validación al publicar | Debe |
| RW-124 | Lo que necesita actualizar la app (intervención nueva, otros tipos de respuesta) se explica en la interfaz en lugar de ocultarse | Debería |

Las brechas BD-11 a BD-15 y las preguntas Q-23 y Q-24 están en [[07 - Trazabilidad, priorización y validación]].
