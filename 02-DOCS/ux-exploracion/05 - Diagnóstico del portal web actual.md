---
tags: [ux, diagnostico, web, heuristicas]
---

# 05 — Diagnóstico del portal web actual

← [[00 - Índice de la exploración UX]]

> [!info] Método
> Evaluación heurística sobre el **código** del frontend (`frontend/src/components`), no sobre sesiones con usuarios. Sirve para formar hipótesis, pero no reemplaza observar a un coordinador usando la herramienta. Este documento describe problemas y **no propone soluciones**.

## Arquitectura de información actual

```mermaid
flowchart TD
  H[Encabezado: logo, indicador de campañas activas, contadores] --> N{5 pestañas}
  N --> V1[Panorama y embudo SEPA]
  N --> V2["Campañas (contador)"]
  N --> V3["Padrón y derivación SEPA (contador)"]
  N --> V4[Cobertura territorial]
  N --> V5[Catálogos y mantenimiento]
  V1 -->|botón| V3
  V1 -->|botón| M1
  V2 --> M1[Modal: crear o editar campaña, 35 campos]
  V2 --> M2[Modal: detalle de campaña, 2 pestañas]
  M2 --> M3[Modal: vista previa e impresión de encuesta]
  V3 --> M4[Modal: editar beneficiario]
  V3 --> M5[Modal: importar Excel o CSV]
  V5 --> T1[Usuarios]
  V5 --> T2[Tipos de campaña]
  V5 --> T3[Tamizajes]
  V5 --> T4[CECO]
  V5 --> T5[Encuestas]
```

**Observaciones:**
- La navegación está organizada por **entidad** (campañas, beneficiarios, catálogos), no por **tarea** (planificar, monitorear, derivar). Ninguna de las dos formas es incorrecta, pero hoy nadie ha decidido cuál sirve mejor a los trabajos de [[03 - Actores, interesados y necesidades#Job stories (hipótesis)|J5–J10]].
- Los catálogos (uso esporádico, solo el administrador) tienen el **mismo peso visual** en la navegación que el padrón (uso diario).
- Tareas complejas como crear una campaña viven en **modales**. Un modal con 35 campos, y caravanas con N días, es en la práctica una página completa sin URL propia: no se puede enlazar, recargar ni retomar.

## Inventario visual del Panorama

Conteo aproximado de elementos que compiten por la atención en `DashboardView.tsx`:

```mermaid
treemap
"Panorama: unos 92 elementos"
    "Encabezado de página"
        "Título y subtítulo": 2
        "Dos botones de acción": 2
    "Embudo SEPA"
        "Título, descripción y botón": 3
        "5 etapas con nombre, cifra y texto": 15
        "4 indicadores con etiqueta y cifra": 8
    "Campañas recientes"
        "Título y botón": 2
        "Cabeceras": 5
        "5 filas con 6 datos": 30
    "Población por tipo de cáncer"
        "Título": 1
        "6 líneas con nombre, cifra, porcentaje y barra": 24
```

```mermaid
xychart
  title "Cifras numéricas visibles a la vez en el Panorama"
  x-axis ["Embudo", "Indicadores", "Campañas recientes", "Tipo de cáncer"]
  y-axis "Cantidad de cifras" 0 --> 14
  bar [5, 4, 5, 12]
```

Son **unas 26 cifras** en la misma pantalla, sin una que domine. Según Few, lo más importante debe ser lo más grande y lo más prominente. Según Miller, más de 7 ± 2 elementos sin agrupar exceden la memoria de trabajo.

## Evaluación con las 10 heurísticas de Nielsen

| # | Heurística | Evidencia en el código | Severidad estimada |
|---|---|---|---|
| 1 | Visibilidad del estado del sistema | El padrón no distingue un registro "sincronizado desde campo" de uno "importado de Excel" o "editado en sede" | Media |
| 2 | Coincidencia con el mundo real | La pestaña se llama «Padrón y derivación SEPA» y la página «Beneficiarios registrados». En la UI conviven *beneficiario* (68 apariciones), *paciente*, *participante*, *persona* y *ficha* para el mismo concepto | Alta |
| 3 | Control y libertad | El formulario de campaña vive en un modal y el código no tiene borrador ni confirmación al cerrar: si se cierra por error, se pierde lo escrito | Media-Alta |
| 4 | Consistencia y estándares | Los filtros del padrón («Requieren contacto», «Por enviar a SEPA»…) no corresponden uno a uno con los estados del modelo. Ver [[04 - Servicio de punta a punta#Ciclo de vida de un registro]] | Alta |
| 5 | Prevención de errores | Los porcentajes de «Población por tipo de cáncer» se calculan sobre un total fijo en el código (`const total = 6343`, `DashboardView.tsx:210`). Los datos pueden contradecirse con el resto de la pantalla, y la confianza en los números es la base de un dashboard | Alta |
| 6 | Reconocer antes que recordar | Las tablas de campañas (11 columnas) y del padrón (10 columnas) obligan a hacer scroll horizontal y a recordar el significado de cada columna | Media |
| 7 | Flexibilidad y eficiencia | No hay vistas guardadas ni "mis campañas": cada coordinador parte del padrón completo | Media |
| 8 | Diseño estético y minimalista | Cada etapa del embudo tiene texto explicativo permanente; el panorama tiene 7 bloques descriptivos. El texto de ayuda permanente compite con los datos | Alta |
| 9 | Recuperarse de errores | La importación muestra un único mensaje de estado (éxito o error), sin detalle de qué filas fallaron ni cómo corregirlas | Media |
| 10 | Ayuda y documentación | Hay manual en PDF; dentro de la UI, la ayuda está mezclada con el contenido (ver 8) | Baja |

## Jerarquía de acciones

En el **Padrón**, el encabezado tiene 4 botones y **dos de ellos con color de acción principal** (rojo: «Enviar a SEPA»; verde: «Marcar enrolado»). Cuando dos acciones compiten como principales, ninguna lo es.

En el **Panorama**, hay **3 botones de navegación** que llevan a otras pestañas, más la propia navegación. Son atajos útiles, pero aumentan los elementos por pantalla.

## Tipos de dashboard mezclados

```mermaid
flowchart LR
  subgraph Panorama actual
    E[Embudo SEPA acumulado] --- K[Indicadores históricos]
    K --- R[Campañas recientes]
    R --- T[Población por cáncer histórica]
    B1[Botón: revisar casos con sospecha]
  end
  E -.estratégico.-> S[(Jefatura)]
  T -.estratégico.-> S
  R -.táctico.-> C[(Coordinador)]
  B1 -.operativo.-> C
```

La misma pantalla intenta ser **estratégica** (acumulados históricos), **táctica** (campañas recientes) y **operativa** (casos por revisar). Eso coincide con lo que se ve en la [[03 - Actores, interesados y necesidades#Matriz actor × módulo actual|matriz actor × módulo]].

## Resumen del diagnóstico

```mermaid
flowchart TD
  R1[Necesidades por actor sin definir] --> R2[La pantalla sirve a todos a la vez]
  R2 --> R3[Todo tiene el mismo peso]
  R3 --> S1[Saturación]
  R3 --> S2[Sin jerarquía]
  R4[Vocabulario inconsistente] --> S3[Confusión sobre estados]
  R5[Cifras con totales fijos] --> S4[Desconfianza en los datos]
  R6[Formularios largos en modales] --> S5[Riesgo de pérdida y fatiga]
```
