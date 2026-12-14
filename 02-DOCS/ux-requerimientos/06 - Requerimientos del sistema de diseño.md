---
tags: [ui, requerimientos, sistema-de-diseno, color, componentes]
---

# 06 — Requerimientos del sistema de diseño

← [[00 - Índice de requerimientos UX-UI]]

Es el plano de **superficie** de Garrett. Llega al final a propósito: la jerarquía visual solo puede expresar la jerarquía de prioridades que definen las notas anteriores.

## Diagnóstico del sistema de diseño actual

Revisión de `design-system/fpc-campanas-sepa/MASTER.md`, `tokens.css` y `frontend/src/app/globals.css`.

| # | Hallazgo | Evidencia | Por qué es un problema |
|---|---|---|---|
| H1 | El estilo declarado es **neumorfismo** (sombras suaves, relieve monocromático) | `MASTER.md`, "Style Guidelines" | El neumorfismo reduce el contraste de bordes y controles. Choca con WCAG 1.4.11 y con el uso al sol, y no sirve para tablas densas |
| H2 | El patrón de página es **«Hero + Testimonials + CTA»** con carrusel | `MASTER.md`, "Page Pattern" | Es un patrón de landing comercial. El portal es una herramienta de trabajo interna |
| H3 | Los componentes de ejemplo usan colores **fuera de los tokens** (`#059669`, `#0891B2`, `#164E63`, `#ECFEFF`, `#E2E8F0`) | `MASTER.md`, "Component Specs" | Hay dos paletas a la vez; el botón principal del ejemplo es verde y el token primario es carmesí |
| H4 | `globals.css` define **otra paleta**: acento `#146C54` frente al token `#0D7A5F`, fondo `#F8F6F4` frente a `#FAF8F9`, y ámbar y azul que no existen en los tokens | `globals.css` líneas 5–37 | Los tokens no son la fuente única; cada cambio se hace dos veces |
| H5 | Tipografía de títulos inconsistente: `MASTER.md` dice Atkinson Hyperlegible y `tokens.css` dice **Plus Jakarta Sans** | `tokens.css` `--font-heading` | Dos fuentes de verdad |
| H6 | El carmesí de marca es el color de **acción principal** y el rojo es también el de **destructivo** y, en la práctica, el de **positivo** | `--color-primary #E1254B`, `--color-destructive #DC2626` | Un botón «Derivar a SEPA» rojo comunica peligro. Rojo para acción, error y diagnóstico positivo es una colisión semántica (ver «Jerarquía de acciones» en el diagnóstico de la web) |
| H7 | No hay tokens de **estado** (éxito, advertencia, información, alerta) | `tokens.css` | Cada vista inventa sus colores de estado |
| H8 | Animación con rebote (`back.out`) y entrada escalonada como patrón general; tarjetas con `cursor: pointer` y desplazamiento al pasar el mouse | `MASTER.md`, "Motion" y "Cards" | Contradice su propia regla de no mover el diseño al pasar el mouse; en datos se lee como descuido (el propio archivo lo advierte) |
| H9 | Densidad **8/10** para todo el producto | `MASTER.md`, "Design Dials" | Sirve para la web; en la app de campo es lo contrario de lo que se necesita (PR-09) |

### Contraste de la paleta actual sobre blanco

Calculado con la fórmula de WCAG 2.2:

| Color | Uso | Contraste | Texto normal (4.5:1) | Elemento no textual (3:1) | Meta de campo (7:1) |
|---|---|---|---|---|---|
| `#E1254B` carmesí | Primario | 4.60 | Pasa justo | Pasa | No |
| `#0D7A5F` verde azulado | Acento | 5.29 | Pasa | Pasa | No |
| `#DC2626` rojo | Destructivo | 4.83 | Pasa | Pasa | No |
| `#AFA099` gris cálido | Secundario | 2.53 | **No** | **No** | No |
| `#E6E1E3` | Borde | 1.29 | — | **No** si delimita un campo | — |
| `#5C5356` sobre fondo | Texto secundario | 7.03 | Pasa | Pasa | Pasa |
| `#D9951B` Infantil | Color de tipo de cáncer | 2.54 | **No** | **No** | No |
| `#C9552E` Cuello uterino | Color de tipo de cáncer | 4.35 | **No** | Pasa | No |
| `#8F8486` Piel | Color de tipo de cáncer | 3.61 | **No** | Pasa | No |

## Roles del color

El color se separa en **cinco roles que no se mezclan**:

```mermaid
flowchart TD
  C{{Color}}
  C --> M["Marca<br/>carmesí y gris cálido<br/>logo, encabezado, ilustración"]
  C --> A["Acción<br/>un solo color para el botón principal<br/>nunca rojo"]
  C --> E["Estado semántico<br/>neutro, información, éxito,<br/>advertencia, alerta, crítico"]
  C --> K["Categoría<br/>tipo de cáncer<br/>solo en gráficos y etiquetas con texto"]
  C --> D["Datos<br/>escala secuencial para mapas<br/>y comparaciones"]
```

| Rol | Regla |
|---|---|
| **Marca** | El carmesí identifica a la FPC (logo, barra superior, detalles). **No** se usa en botones de acción ni para estados |
| **Acción** | Un color único para la acción principal, con 4.5:1 como mínimo (7:1 en la app). Recomendación: el verde azulado del acento oscurecido, o un gris carbón. Se decide en la prueba de prototipo |
| **Estado** | Seis tonos (neutro, información, éxito, advertencia, alerta, crítico) que corresponden a la columna "Tono" del [[02 - Glosario y vocabulario de interfaz#Estados y sus etiquetas|glosario]]. Siempre con ícono y texto |
| **Categoría** | Los colores de tipo de cáncer (`CancerTypeDto.color`) se usan **solo** para identificar la categoría en gráficos y etiquetas, siempre junto al nombre. Los que no llegan a 3:1 se ajustan en el catálogo |
| **Datos** | Escalas secuenciales para el mapa y los totales por región, independientes de la marca |

## Requerimientos

| ID | Requerimiento | Prioridad | Confianza | Origen |
|---|---|---|---|---|
| UI-01 | El color tiene **cinco roles separados** (marca, acción, estado, categoría y datos). El carmesí no se usa para acciones ni para estados | Debe | Alta | H6, PR-04 |
| UI-02 | Existen **tokens de estado** para los seis tonos, con variantes de fondo, borde y texto, todos con contraste verificado | Debe | Alta | H7, RT-32 |
| UI-03 | **Un solo botón principal** por vista o por región de la pantalla; las demás acciones son secundarias o terciarias | Debe | Alta | Jerarquía de acciones del diagnóstico |
| UI-04 | Se reemplaza el neumorfismo por un estilo **plano con bordes de 3:1** como mínimo en los controles y elevación solo para capas (menús, diálogos) | Debe | Alta | H1, WCAG 1.4.11 |
| UI-05 | Se eliminan de `MASTER.md` los patrones de landing (hero, testimonios, carrusel) y se reemplazan por patrones de herramienta: lista con filtros, detalle con pestañas, formulario por secciones, bandeja de tareas | Debe | Alta | H2 |
| UI-06 | `tokens.json` es la **única fuente**. `tokens.css` (web) y el tema de la app (Android) se generan desde ahí; no hay colores sueltos en `globals.css` ni en los componentes | Debería | Alta | H3, H4 |
| UI-07 | Dos **perfiles de densidad** con los mismos tokens: **sede** (densidad alta, tablas, 14–16 px) y **campo** (densidad baja, 48 dp, texto base de 18 sp) | Debe | Alta | H9, PR-09, DHIS2 |
| UI-08 | Una sola familia tipográfica, **Atkinson Hyperlegible**, con una escala definida (por ejemplo, 6 tamaños) y cifras tabulares en las tablas | Debería | Media | H5, legibilidad |
| UI-09 | Un solo set de íconos (Lucide). En la app, todo ícono de acción va con su texto | Debe | Alta | Alfabetización, constitución §3.8 |
| UI-10 | Movimiento **funcional y breve** (150–200 ms, sin rebote ni entradas escalonadas en datos); nada que desplace el diseño al pasar el mouse | Debe | Alta | H8, RT-36 |
| UI-11 | Los colores de tipo de cáncer que no llegan a 3:1 (Infantil) se corrigen en el catálogo y se usan siempre con su nombre | Debe | Alta | Tabla de contraste |
| UI-12 | El gris cálido (`#AFA099`) no se usa para texto ni para bordes de controles | Debe | Alta | Tabla de contraste |
| UI-13 | Una página por componente en `design-system/pages/` con sus estados (normal, foco, deshabilitado, error, cargando) antes de usarlo en una pantalla | Debería | Media | Lógica del propio `MASTER.md` |

## Inventario de componentes

Se diseñan **antes** que las pantallas. La columna "Cubre" indica los requerimientos que lo necesitan.

| Componente | Web | App | Qué resuelve | Cubre |
|---|---|---|---|---|
| **Etiqueta de estado** | ● | ● | Ícono + texto + tono para cada estado del glosario | RT-32, UI-02 |
| **Indicador de envío** | — | ● | Cinco estados de envío, discreto y permanente | RM-60, RM-63 |
| **Bandeja de tareas** | ● | — | Grupos con cantidad, prioridad y enlace a la lista filtrada | RW-10 a RW-14 |
| **Cifra con alcance** | ● | — | Valor, comparación, alcance, fuente, frescura y enlace a la lista | RT-01 a RT-03, RW-90 |
| **Embudo** | ● | — | Etapas con valor, tasa de paso y pérdidas, horizontal | RW-41, RW-92 |
| **Gráfico de barras ordenadas** | ● | — | Comparar campañas, regiones o tipos de cáncer | RW-94 |
| **Tabla de datos** | ● | — | Columnas limitadas, encabezado fijo, selección, acción en lote, paginación | RW-20, RW-50 |
| **Barra de filtros con etiquetas** | ● | — | Filtros por dimensión, etiquetas que se quitan, «Limpiar todo», estado en la URL | RW-04, RW-51 |
| **Buscador territorial** | ● | ● | Encontrar región, distrito o establecimiento escribiendo | RT-51, RW-35 |
| **Formulario por secciones** | ● | — | Índice con estado de cada sección, autoguardado, aviso al salir | RW-30, RW-31 |
| **Pasos de registro** | — | ● | Avance, volver sin perder datos, botón fijo abajo | RM-20, RM-90 |
| **Campo validado** | ● | ● | DNI, celular, nombre: normaliza, valida al salir, mensaje del glosario | RT-10 a RT-14 |
| **Confirmación del celular** | — | ● | Número grande y agrupado para leer en voz alta | RM-24 |
| **Panel de firma** | — | ● | Área amplia, firmante explícito, borrar y repetir | RM-42 |
| **Línea de tiempo** | ● | — | Historia del participante: registro, resultado, derivación y estado SEPA, con fuente y fecha | RW-53 |
| **Vista previa de importación** | ● | — | Filas válidas, con advertencia, con error y en conflicto; descargar errores | RW-58, RW-63 |
| **Captura rápida en lote** | ● | — | Tabla editable con teclado para ingresar resultados | RW-65 |
| **Diálogo de confirmación con resumen** | ● | ● | Acciones masivas o irreversibles | RT-22 |
| **Resultado por elemento** | ● | ● | Cuántos salieron bien y cuáles fallaron, con reintentar | RT-24, RW-73 |
| **Estado vacío, cargando y error** | ● | ● | Los cuatro estados de cada vista | RT-20 |
| **Aviso no bloqueante** | ● | ● | Confirmaciones anunciadas con `aria-live` | RT-21 |
| **Ayuda a demanda** | ● | ● | «¿Qué es esto?» junto a indicadores y campos | RT-62 |
