---
tags: [ux, web, formularios, validacion, accesibilidad]
fecha: 2026-12-14
---

# 09 — Diseño de formularios

← [[00 - Índice de la definición UX web]]

El formulario de campaña era **modular a base de casillas**: una casilla de intervención mostraba una lista de tipos de cáncer, y cada tipo mostraba otra lista de pruebas. Esta nota reúne lo que recomiendan hoy los equipos de diseño de producto y de servicios públicos, y define los patrones para todos los formularios del sistema: campaña, configuración, encuestas y ficha. Las reglas quedan como RT-80 a RT-88.

## Qué se investigó

| Fuente | Qué aporta |
|---|---|
| **america.gov** (National Design Studio y GSA, 2026) | Referencia visual y de patrones elegida por el equipo. Elegir varios de muchos: se buscan y se **agregan a una lista con «Quitar»**. Atributos de cada elemento con **control segmentado**. Elegir entre pocos: **filas con la marca a la derecha**. Tarjetas con bordes muy redondeados, botones en forma de píldora, controles de 44 a 56 px y mucho aire |
| National Design Studio, «Accessibility Matters» (2026) | «Quitar campos innecesarios de un formulario es una mejora de accesibilidad». «La interfaz más accesible es la más simple» |
| Baymard Institute (2024) | Evitar la **validación prematura**: los errores antes de terminar frustran. Quitar el error apenas se corrige. Formularios de **una columna**; varios campos en una fila solo si son el mismo dato (por ejemplo, las fechas de inicio y fin) |
| Smashing Magazine (Vitaly Friedman) | «Premiar pronto, castigar tarde»: el error aparece al salir del campo o al enviar, y desaparece en cuanto se corrige |
| CMS Design System, VA, Primer, Adrian Roselli (2024) | **No deshabilitar el botón de enviar.** Un botón deshabilitado no dice qué falta; hay que dejar enviar y llevar al error |
| Vercel Web Interface Guidelines | No deshabilitar el envío. El rótulo y el control comparten **un solo área de toque, sin zonas muertas** |
| Rauno Freiberg, «Interfaces» | Texto de los campos de 16 px o más para que iOS no haga zoom. No enfocar campos automáticamente en pantallas táctiles |
| NN/g: listas desplegables y casillas | Con pocas opciones, mostrarlas todas: el desplegable las esconde. Las casillas anidadas sirven cuando muchos van a marcar todo |
| GOV.UK y DGA de Australia: revelación condicional | Aceptable **solo si es simple**: una pregunta revelada, justo debajo, con opciones apiladas. GOV.UK dejó de recomendar los formularios en acordeón |
| Shopify Polaris | Rótulos cortos; ayuda breve que no sea imprescindible; **evitar el texto de ejemplo dentro del campo**; más de cinco campos van en secciones con título; nada de formularios grandes en modales |
| Luke Wroblewski | Rótulos arriba del campo: se leen junto con el campo en un solo vistazo |

> [!note] Calidad de la evidencia
> Baymard y GOV.UK publican investigación con usuarios. america.gov y el National Design Studio **no publican un sistema de diseño ni guías de formularios**. De america.gov se tomaron patrones y estilo observados en su página: tipografía, colores y medidas medidos con el navegador. Los umbrales de «pocas opciones» varían entre fuentes (5 a 7) y no deben tomarse como exactos.

## El problema del formulario anterior

| Antes | Por qué falla |
|---|---|
| Casilla de intervención, luego una casilla por tipo de cáncer y luego una casilla por prueba | Tres niveles de revelación. La persona no ve qué va a aparecer, el contenido se mueve a cada clic y hay que entender la jerarquía antes de elegir una prueba |
| «Mismas pruebas y encuestas en todos los días» como casilla dentro de **cada** día | Una casilla por día que habla de todos los días. No dice qué se ofrece ese día |
| El índice marcaba «2 por corregir» al abrir el formulario | Validación prematura: el formulario acusa errores antes de que la persona haga algo |
| Tipo de campaña en una lista desplegable con 4 opciones | Esconde opciones que caben a la vista, y es la decisión que define el resto del formulario |
| Texto de ejemplo dentro del campo | Desaparece al escribir y se confunde con un valor ya cargado |
| Tipo y financiador lado a lado | Dos datos sin relación en una fila: la mirada va en zigzag |

## Patrones para elegir

La regla: **el control se elige por la cantidad y el tipo de opciones**, no por costumbre.

| Situación | Control | Ejemplo en el sistema |
|---|---|---|
| Una entre 2 y 5 opciones que definen algo importante | **Tarjetas de opción** con nombre y explicación | Tipo de campaña; «Cómo se organiza» en Configuración |
| Una entre 2 y 4 opciones cortas | **Control segmentado** | Ficha Adulto o Pediátrica; tipo de respuesta de una pregunta |
| Una entre muchas, o una lista que crece | **Lista desplegable** o búsqueda | Financiador, establecimiento, distrito |
| Varias entre muchas, con una categoría | **Menú con submenús** (categoría › elemento) para agregar, y lo elegido como filas con «Quitar» | «+ Agregar prueba» › tipo de cáncer › prueba |
| Varias entre pocas, todas relevantes | **Filas con la marca a la derecha**, siempre visibles | Encuestas de sensibilización |
| Quitar algo de un conjunto ya elegido | **Pastillas** activadas por defecto | Qué se ofrece cada día de una caravana |
| Confirmar un hecho | **Casilla sola** | «La firma del consentimiento llegó y está verificada» |

Una casilla **nunca** abre otra casilla. Un solo nivel de revelación está permitido cuando lo dispara la decisión principal del formulario: el tipo de campaña cambia «Dónde y cuándo» por «Días».

## Comportamiento

1. **Lo que se puede deducir no se pregunta.** La intervención sale de lo que se ofrece: pruebas → tamizaje, encuestas → sensibilización. La ficha sale de las pruebas. Las dos se muestran en el resumen (Q-25).
2. **Premiar pronto, castigar tarde.**
   - Un campo vacío se marca recién al intentar publicar.
   - Un error de formato, como una fecha de fin anterior a la de inicio, aparece al salir del campo.
   - Todo error desaparece apenas se corrige.
   - Antes de que la persona actúe, el resumen dice «Sin empezar», nunca «Por corregir».
3. **El botón principal nunca está deshabilitado.** «Publicar en la app» con datos faltantes marca cada campo, lleva el foco al primero y el resumen indica qué falta en cada sección.
4. **Una columna.** Solo comparten fila los campos de un mismo dato: inicio y fin, distrito y establecimiento, fecha y actividad del día.
5. **Rótulo arriba, ayuda entre el rótulo y el campo**, y nada de texto de ejemplo dentro. Solo se marca lo **opcional**, porque casi todo es obligatorio.
6. **Medidas táctiles:** campos de 44 px de alto con texto de 16 px; toda la tarjeta, fila o pastilla es el área de toque.
7. **Sin saltos:**
   - Las pastillas reservan el espacio de la marca ✓, así que no cambian de ancho al activarse.
   - Las líneas del resumen ocupan una sola fila y no cambian de alto.
   - Los mensajes tienen su espacio reservado ([[08 - Estabilidad visual y saltos de contenido|nota 08]]).
8. **Resumen al costado en formularios largos.** Muestra el estado de cada sección, las acciones y la vista previa en la tableta. En celular queda al final.

## Cómo quedó el formulario de campaña (P-08)

```
┌ La campaña ─────────────────────────┐   ┌ Resumen ─────────────────┐
│ Tipo de campaña                     │   │ La campaña    ✓ Completa │
│ (●) Caravanas   ( ) Campaña de salud│   │ Qué se ofrece  Sin empezar│
│     Por días…       Un lugar…       │   │ Días    Falta día 2 (…)  │
│ Nombre · Financiador                │   │ Metas          Opcional  │
├ Qué se ofrece ──────────────────────┤   │ [ Publicar en la app ]   │
│ Pruebas de tamizaje                 │   │ [ Guardar sin publicar ] │
│  Mamografía · Mama        [Quitar]  │   │ ┌ Vista en la tableta ┐  │
│  [+ Agregar prueba] › Mama › …      │   │ │ Ficha, pruebas, enc. │  │
│ Encuestas de sensibilización        │   │ └──────────────────────┘  │
│  Cáncer de mama · v2           [✓]  │   └──────────────────────────┘
│  Hábitos y prevención · v1     [ ]  │
├ Días ───────────────────────────────┤
│ Día 1 · Fecha · Actividad (opcional)│
│        Distrito · Establecimiento   │
│        Qué se ofrece este día       │
│        (✓ Mamografía) (✓ Encuesta)  │
└─────────────────────────────────────┘
```

**Menú «Agregar prueba»** (decisión del equipo, 14/12):
- Dos niveles: tipo de cáncer › prueba. Las pruebas ya agregadas se ven con «✓ Agregada» y no se pueden volver a elegir.
- **Flota** sobre el contenido, así que abrirlo no mueve nada.
- **Con el ratón:** el submenú se abre al pasar por encima, con una demora corta. Al cruzar en diagonal hacia el submenú no se abre el tipo vecino.
- **Con teclado:** flechas, → abre el submenú, ← y Esc vuelven, y Esc cierra el menú y regresa el foco al botón.
- **En celular:** el submenú se abre dentro del mismo menú, con «‹ Mama» para volver.

Los mismos patrones se aplicaron en Configuración, cuyo editor se abre en un modal ([[07 - Configuración del sistema#Patrón lista y editor en modal|nota 07]]): «Cómo se organiza» con tarjetas de opción y «Ficha en la app» con control segmentado. También en el editor de encuestas: el tipo de respuesta usa control segmentado.

## Dirección visual para el hi-fi

america.gov es la referencia que eligió el equipo. Lo medido en su página con el navegador (14/12/2026):

| Elemento | america.gov | Cómo se traduce para la FPC |
|---|---|---|
| Títulos | Serif de exhibición (Rhymes Text), 96 px en la portada, interletra negativa | Un título con carácter solo en las portadas; en las pantallas de trabajo, títulos sobrios |
| Texto | Sans neo-grotesca (Helvetica Now Text), 16 px, interlínea 24 px | Fuente del sistema o una sans con métricas de respaldo ajustadas (RT-77) |
| Color | Tinta azul casi negra (#000C1F), principal azul marino (#002664), texto secundario al 65 % | Tinta oscura neutra y el color de la marca FPC solo en la acción principal |
| Botones | Píldora (radio completo), 44 a 56 px de alto | Píldora, 44 px en celular |
| Superficies | Tarjetas con radio de ~24 px, borde muy suave y sombra difusa (8 % de opacidad) | Tarjetas de 16 px de radio; sombra solo en lo que flota |
| Opciones | Control segmentado gris con la opción elegida en blanco; filas con marca a la derecha | Igual (ya en el low-fi) |

## Requerimientos

| ID | Requerimiento | Prioridad |
|---|---|---|
| RT-80 | Formularios en **una columna**; solo comparten fila los campos de un mismo dato | Debería |
| RT-81 | **Ninguna casilla abre otra casilla.** Como máximo un nivel de revelación, y solo por la decisión principal del formulario | Debe |
| RT-82 | El control se elige por la cantidad y el tipo de opciones (tabla «Patrones para elegir»). Una casilla sola solo confirma un hecho | Debe |
| RT-83 | **Premiar pronto, castigar tarde:** sin errores antes de que la persona actúe; vacíos al enviar; formato al salir del campo; el error se quita apenas se corrige | Debe |
| RT-84 | El botón principal **nunca está deshabilitado**: con datos faltantes los marca y lleva al primero | Debe |
| RT-85 | Rótulo arriba y ayuda entre el rótulo y el campo; **sin texto de ejemplo dentro del campo**; solo se marca lo opcional | Debe |
| RT-86 | Campos de al menos **44 px** de alto con texto de **16 px**; el rótulo y el control comparten el área de toque | Debe |
| RT-87 | **Lo que se puede deducir no se pregunta** (intervención, tipo de ficha); se muestra en el resumen | Debería |
| RT-88 | Los formularios largos tienen un **resumen** con el estado de cada sección en una línea, las acciones y la vista previa | Debería |

## Fuentes

- [america.gov](https://america.gov/) y [National Design Studio: Accessibility Matters](https://ndstudio.gov/posts/accessibility-matters)
- [Baymard: inline form validation (2024)](https://baymard.com/blog/inline-form-validation) y [Baymard: avoid multi-column forms](https://baymard.com/blog/avoid-multi-column-forms)
- [Smashing Magazine: A Complete Guide To Live Validation UX](https://www.smashingmagazine.com/2022/09/inline-validation-web-forms-ux/)
- [CMS Design System: error validation](https://design.cms.gov/patterns/Forms/error-validation/), [VA Design System: forms](https://design.va.gov/components/form/), [Primer: forms](https://primer.style/ui-patterns/forms/overview), [Adrian Roselli: Don't Disable Form Controls](https://adrianroselli.com/2024/02/dont-disable-form-controls.html)
- [Vercel: Web Interface Guidelines](https://vercel.com/design/guidelines) y [Rauno Freiberg: interfaces](https://github.com/raunofreiberg/interfaces)
- [NN/g: dropdowns](https://www.nngroup.com/articles/dropdown-list/), [NN/g: checkboxes](https://www.nngroup.com/articles/checkboxes-design-guidelines/), [NN/g: progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [GOV.UK: accesibilidad de la revelación condicional](https://accessibility.blog.gov.uk/2021/09/21/an-update-on-the-accessibility-of-conditionally-revealed-questions/), [DGA Australia: conditional reveal](https://design-system.agriculture.gov.au/patterns/conditional-reveal), [GOV.UK: no more accordions](https://userresearch.blog.gov.uk/2015/08/13/no-more-accordions-how-to-choose-a-form-structure/)
- [Shopify Polaris: text fields](https://polaris.shopify.com/foundations/patterns/text-fields) y [Shopify: forms](https://shopify.dev/docs/apps/design/user-experience/forms)
- [Luke Wroblewski: Web Form Design Best Practices](https://static.lukew.com/WebForms_LukeW_101209.pdf)
