---
tags: [ux, web, movil, rendimiento, cls, accesibilidad]
fecha: 2026-12-14
---

# 08 — Estabilidad visual y saltos de contenido

← [[00 - Índice de la definición UX web]]

Un **salto de contenido** (*layout shift*) ocurre cuando algo que ya estaba en pantalla cambia de lugar sin que la persona lo pidiera. Puede ser un aviso que aparece arriba y empuja la lista, una tabla que se reacomoda al llegar los datos o un mensaje de error que corre el formulario. Esta nota resume lo investigado, define las reglas para el producto (RT-70 a RT-79) y cuenta cómo se aplicó en el low-fi. Vale para la web y para la app móvil.

## Qué es y cómo se mide

- **Qué cuenta como salto:** que un elemento visible cambie su posición de un cuadro al siguiente. Agregar un elemento o cambiar su tamaño **no** cuenta, salvo que mueva a los demás ([web.dev: CLS](https://web.dev/articles/cls)).
- **Puntaje de cada salto:** fracción de la pantalla afectada × distancia recorrida. Por ejemplo, 0.75 × 0.25 = 0.1875.
- **CLS (*Cumulative Layout Shift*):** es la **peor ráfaga** de saltos, no la suma de toda la visita. Una ráfaga agrupa saltos separados por menos de 1 segundo, hasta 5 segundos en total ([web.dev: Evolving CLS](https://web.dev/blog/evolving-cls)).
- **Umbrales de Core Web Vitals:** **bueno ≤ 0.1**, mejorable hasta 0.25 y **malo > 0.25**, medido en el percentil 75 de las visitas.
- **Lo que no cuenta:** los saltos que ocurren **dentro de los 500 ms** después de un toque, un clic o una tecla (`hadRecentInput`). Por ejemplo, abrir un acordeón que uno mismo tocó. El desplazamiento y el arrastre no cuentan como esa entrada.

> [!tip] La regla práctica
> Si el cambio lo provocó la persona y ocurre enseguida, está bien. Si llega solo (datos, avisos, imágenes, fuentes), **tiene que caer en un espacio que ya estaba reservado** o aparecer superpuesto sin mover nada.

## Por qué importa, sobre todo en celular

- **Toques equivocados:** el contenido se mueve justo cuando la persona va a tocar, y termina pulsando otro botón o enlace ([web.dev](https://web.dev/articles/cls)). En este sistema, el botón equivocado puede ser «Derivar», «Desactivar» o «Quitar».
- **En celular el margen es menor:** los blancos son pequeños, el pulgar tapa lo que hay debajo y el dispositivo se mueve al sostenerlo. Las guías de toques accidentales piden acciones reversibles y una sola acción principal ([Baymard](https://baymard.com/research-articles/handling-accidental-taps-on-touch-devices), [Universidad de St Andrews](https://digitalcommunications.wp.st-andrews.ac.uk/2022/08/09/design-to-avoid-catastrophes-when-accidental-touches-happen)).
- **Conexiones lentas:** coordinadores y promotores trabajan desde provincias con datos móviles. Mientras más tardan las respuestas, más contenido llega tarde y más saltos hay.
- **Pérdida del lugar de lectura:** quien revisa una lista larga de participantes pierde la fila en la que iba.
- **Accesibilidad:** cuando un mensaje de error empuja el campo, se considera una falla de accesibilidad, sobre todo para quien usa ampliación de pantalla ([Joomla #34066](https://issues.joomla.org/tracker/joomla-cms/34066)).

> [!warning] Calidad de la evidencia
> No encontramos un estudio controlado que mida cuánto frustran los saltos. La evidencia es de guías de práctica (web.dev, Baymard, sistemas de diseño). Algunos casos de negocio que se citan en internet, como el de Redbus con +80 % de conversión, **no se pudieron verificar**, así que no se usan como argumento.

## Causas y cómo se combaten

| Causa | Qué pasa | Cómo se evita | Fuente |
|---|---|---|---|
| Datos que llegan tarde | La lista vacía crece de golpe | **Esqueleto con las mismas medidas** que el contenido final: mismo alto de fila, mismas columnas, misma cantidad de filas por página | [web.dev: Optimize CLS](https://web.dev/articles/optimize-cls) |
| Avisos insertados arriba | Un aviso de «SEPA no responde» empuja toda la página | **Espacio reservado** de alto fijo que cambia de texto, o aviso **flotante** que no ocupa lugar | web.dev (aviso de cookies) |
| Mensajes de error | Cada error agrega una línea y corre el formulario | **Línea reservada** bajo cada campo, vinculada con `aria-describedby` | [Braid (SEEK)](https://seek-oss.github.io/braid-design-system/templates/sections/form), [CMS Design System](https://design.cms.gov/components/inline-error) |
| Imágenes sin tamaño | La firma o el mapa empujan al cargar | `width` y `height`, o `aspect-ratio` | web.dev |
| Fuentes web | El texto cambia de ancho al llegar la fuente | `font-display` y una fuente de respaldo ajustada con `size-adjust` y `ascent-override`, o fuente del sistema | [web.dev: size-adjust](https://web.dev/articles/css-size-adjust), [Shopify](https://shopify.dev/docs/storefronts/themes/best-practices/performance/reduce-cls-font-swapping) |
| Animaciones de posición | Animar `top`, `height` o `margin` mueve a los vecinos en cada cuadro | Animar solo `transform` y `opacity` | [web.dev: animaciones](https://web.dev/articles/animations-guide), [Chrome: expandir y contraer](https://developer.chrome.com/blog/performant-expand-and-collapse) |
| Barra de desplazamiento | Al pasar de una página corta a una larga, todo se corre unos píxeles | `scrollbar-gutter: stable` | [MDN](https://developer.mozilla.org/docs/Web/CSS/scrollbar-gutter) |
| Contenido diferido | `content-visibility: auto` sin tamaño colapsa a 0 y la barra salta | `contain-intrinsic-size: auto <alto estimado>` | [web.dev: content-visibility](https://web.dev/articles/content-visibility) |
| Cambios encima de lo visible | Algo se inserta arriba mientras se lee abajo | Anclaje de desplazamiento del navegador (`overflow-anchor`, activo por defecto); no desactivarlo | [MDN: scroll anchoring](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor/Guide_to_scroll_anchoring) |
| Teclado virtual en celular | Barras fijas que suben y bajan; `dvh` cambia al mostrarse u ocultarse la barra del navegador | No usar `dvh` en elementos fijos; usar `svh` o `lvh`. Mantener `interactive-widget=resizes-visual`. Llevar el campo con foco a la vista con `scroll-margin` | [Chrome: viewport resize](https://developer.chrome.com/blog/viewport-resize-behavior), [HTMHell](https://htmhell.dev/adventcalendar/2024/4/) |
| Tablas con ancho automático | Un estado más largo («No enrolado · rechazó la atención») reacomoda todas las columnas | `table-layout: fixed` con anchos por columna | — |
| Contadores | «9» pasa a «10» y empuja; un contador en 0 desaparece y corre el menú | Números tabulares (`font-variant-numeric: tabular-nums`), ancho mínimo y lugar reservado aunque sea 0 | — |
| Esperas cortas | Un *spinner* que aparece 200 ms parpadea y cambia de alto | Esperas menores a 1 s sin indicador; entre 1 y 3 s, esqueleto o *spinner* en un espacio fijo; más de 3 s, progreso | [NN/g](https://www.nngroup.com/articles/skeleton-screens/) |

## Reglas para el producto

| ID | Requerimiento | Prioridad |
|---|---|---|
| RT-70 | Lo que llega sin que la persona lo pida (datos, contadores, avisos, estado de SEPA) **no mueve lo que ya está en pantalla**. CLS ≤ 0.1 en el percentil 75 de los celulares, y **0 en Pendientes, Participantes, Derivación SEPA e Indicadores** | Debe |
| RT-71 | Los estados de carga usan un **esqueleto con las medidas del contenido final**. No hay *spinners* que luego se reemplacen por contenido de otro alto. Sin indicador si la espera es menor a 1 s | Debe |
| RT-72 | Cada campo validable tiene **un espacio reservado para su mensaje**, vinculado con `aria-describedby`. Al intentar guardar con errores, el foco va al primero sin mover el formulario | Debe |
| RT-73 | Los avisos asíncronos (SEPA caído, otro coordinador editando, sincronización) van a un **lugar fijo** del encabezado o como aviso flotante, nunca insertados sobre el contenido | Debe |
| RT-74 | Las cifras y los contadores usan números tabulares y ancho mínimo. Un contador en 0 conserva su lugar | Debería |
| RT-75 | Las tablas tienen anchos de columna fijos y filas de alto constante. Los filtros y los cambios de estado no reacomodan columnas, y una fila de chips de filtro siempre ocupa su lugar | Debería |
| RT-76 | Las imágenes (firma, mapa, logos) declaran su ancho y alto o `aspect-ratio` | Debe |
| RT-77 | La fuente de la marca se carga con `font-display` y una fuente de respaldo ajustada (`size-adjust`, `ascent-override`), o se usa la del sistema | Debería |
| RT-78 | Las animaciones y transiciones usan solo `transform` y `opacity` y respetan `prefers-reduced-motion` | Debe |
| RT-79 | En computadora se usa `scrollbar-gutter: stable`. En celular no se usa `dvh` en elementos fijos, y el teclado no mueve las barras de acción | Debería |

Los diálogos y los avisos flotantes no son saltos porque se superponen. Abrir algo que la persona tocó (un acordeón, un panel) tampoco es un salto si ocurre enseguida, pero **lo que queda debajo no debe cambiar de orden**.

## Cómo se aplicó en el low-fi

| Lugar | Antes | Ahora |
|---|---|---|
| Estado de SEPA (Pendientes, Seguimiento, Derivación, Indicadores) | Aviso insertado arriba al caerse SEPA | **Franja reservada** de alto fijo que solo cambia de texto. Medido: 46 px conectado y 46 px caído |
| «Luis R. está editando» (campaña y ficha) | Aviso insertado bajo el título | Etiqueta dentro de la línea de subtítulo, que ya existe |
| Contadores de la barra (Pendientes, Resultados, SEPA) | Desaparecían en 0 y corrían el menú | Lugar reservado, invisible en 0, con números tabulares |
| Formulario de campaña | Caja de errores insertada al inicio de cada sección | **Mensaje bajo cada campo** en una línea reservada; «Publicar» lleva el foco al primer campo incompleto. Medido: el campo Nombre se movió **0 px** |
| Formularios de configuración y editor de encuestas | — | Mismo patrón de mensaje reservado |
| Filtros de Participantes | La fila de chips aparecía al filtrar y empujaba la tabla | La fila existe siempre («Sin filtros aplicados») |
| Tablas de Participantes, Derivación y Configuración | Columnas con ancho automático | `table-layout: fixed` con anchos por columna |
| Indicadores | Las filas de «Dónde se pierden» y «Comparar» aparecían y desaparecían según el filtro | Todas las categorías siempre, con 0 si no hay datos. Medido: 15 barras antes y 15 después de filtrar |
| Configuración | — | Editor en modal superpuesto: la lista no se mueve. Al redibujar se conservan su desplazamiento y el foco. Renombrar una prueba ocurre en su misma fila |
| Toda la página | — | `scrollbar-gutter: stable` y avisos flotantes que no capturan toques |
| Carga | — | Opción **«Simular red lenta»**: el esqueleto ocupa el lugar exacto del contenido. Medido: **CLS 0.000** en Participantes, Indicadores, Pendientes, Derivación y Campañas |

## Cómo se verifica

1. **En el prototipo:** el medidor «Saltos (CLS)» de la barra amarilla calcula el CLS de cada vista con la misma regla de Core Web Vitals. Funciona en Chrome y Edge, no en Firefox. Se prueba junto con «Simular red lenta» y «Simular SEPA caído».
2. **En desarrollo:**
   - Chrome DevTools: en *Rendering*, la opción *Layout Shift Regions*; en el panel *Performance*, la pista *Layout shifts*.
   - Lighthouse, para pruebas en laboratorio con un celular simulado.
3. **En producción:** la librería `web-vitals` (`onCLS`) envía el CLS real por pantalla. El objetivo se mide en el percentil 75 de los celulares, que es donde más se nota.
4. **En la revisión de diseño:** cada pantalla nueva responde la lista de abajo.

### Lista para revisar una pantalla

- [ ] ¿Qué llega después de que la pantalla se muestra? ¿Tiene su espacio reservado?
- [ ] ¿El esqueleto tiene el mismo alto que el contenido final?
- [ ] ¿Los mensajes de error tienen su línea reservada?
- [ ] ¿Los avisos asíncronos van a un lugar fijo o flotan?
- [ ] ¿Los contadores mantienen su ancho y su lugar en 0?
- [ ] ¿Las tablas tienen anchos fijos?
- [ ] ¿Las imágenes declaran su tamaño?
- [ ] ¿Las animaciones usan solo `transform` y `opacity`?
- [ ] ¿En celular, con el teclado abierto, se ve el campo con foco y no salta ninguna barra?
