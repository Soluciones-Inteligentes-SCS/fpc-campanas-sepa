---
tags: [ux, requerimientos, web, arquitectura-de-informacion]
---

# 04 — Requerimientos del portal web

← [[00 - Índice de requerimientos UX-UI]]

## Quién usa la web y para qué

| Actor | Trabajo principal | Pantalla de inicio | Job stories |
|---|---|---|---|
| **Coordinador** (todos ven todo) | Planificar campañas, recibir resultados, derivar a SEPA, corregir datos | Pendientes | J5, J6, J7, J8, J12 |
| **Jefatura y dirección** (solo consulta) | Ver el flujo de participantes y el avance frente a las metas | Indicadores | J9 |
| **Administrador** (persona aparte) | Usuarios y catálogos | Administración | — |
| **Médico del establecimiento** *(fase 2)* | Ingresar los resultados de su establecimiento | Resultados de mi establecimiento | J11 |

> [!note] Ya no es usuario
> El **call center** trabaja en el sistema SEPA (DEC-06). En este portal no tiene rol ni bandeja.

## Arquitectura de información propuesta

Navegación híbrida (DEC-01): entradas de **trabajo** y de **consulta**, y la administración fuera de la barra principal. Cada nodo tiene **URL propia** (RW-01).

```mermaid
flowchart TD
  NAV{{Navegación principal}}
  NAV --> PEN["Pendientes · /pendientes<br/>(inicio del coordinador)"]
  NAV --> CAM["Campañas · /campanas"]
  NAV --> PAR["Participantes · /participantes"]
  NAV --> RES["Resultados · /resultados"]
  NAV --> SEP["Derivación SEPA · /sepa"]
  NAV --> IND["Indicadores · /indicadores<br/>(inicio de jefatura)"]

  CAM --> CN["Nueva campaña · /campanas/nueva"]
  CAM --> CD["Campaña · /campanas/:id"]
  CD --> CD1[Resumen]
  CD --> CD2[Seguimiento e impacto]
  CD --> CD3[Participantes de la campaña]
  CD --> CD4[Días de caravana]
  CD --> CD5[Resultados de la campaña]

  PAR --> PF["Ficha del participante · /participantes/:id"]

  RES --> R1[Pendientes por establecimiento]
  RES --> R2["Importar plantilla · /resultados/importar"]
  RES --> R3["Captura rápida · /resultados/captura"]

  SEP --> S1[Por derivar]
  SEP --> S2[No se pudo derivar]
  SEP --> S3[En SEPA]

  USR{{Menú de usuario}} --> ADM["Administración · /admin"]
  USR --> MAP["Mapa de establecimientos · /mapa"]
  ADM --> A1[Usuarios]
  ADM --> A2[Tipos de campaña]
  ADM --> A3[Tipos de cáncer y pruebas]
  ADM --> A4[Financiadores]
  ADM --> A5[Encuestas]
```

**Qué cambia frente a hoy** ([[05 - Diagnóstico del portal web actual#Arquitectura de información actual]]):

| Hoy | Propuesta | Por qué |
|---|---|---|
| Panorama mezcla tres tipos de dashboard | Pendientes (operativo), Seguimiento de campaña (táctico) e Indicadores (estratégico) | DEC-02, PR-05 |
| «Padrón y derivación SEPA» en una pestaña | **Participantes** (consulta) y **Derivación SEPA** (trabajo) por separado | Separa consultar de actuar |
| No hay lugar para los resultados | **Resultados** como entrada propia | D3, DEC-05 |
| Catálogos con el mismo peso que el padrón | Administración en el menú de usuario | N8, uso esporádico |
| Cobertura territorial como pestaña | Mapa como herramienta de apoyo, enlazada desde la planificación y los indicadores | Uso desconocido; no merece estar en la barra principal hasta probar lo contrario |
| Todo en una página con pestañas y modales | Rutas con URL | N3, se puede enlazar, recargar y retomar |

## 1. Estructura y navegación

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-01 | Cada vista, cada pestaña y cada tarea de más de un paso tiene **URL propia**: se puede enlazar, recargar, abrir en otra pestaña y volver con el botón Atrás | Debe | Alta | N3, diagnóstico | — |
| RW-02 | La navegación principal tiene como máximo **6 entradas**. La administración y el mapa van en el menú de usuario | Debe | Media | Miller, N8 | DEC-01 |
| RW-03 | La pantalla de inicio depende del rol: Pendientes para el coordinador, Indicadores para la jefatura, Administración para el administrador | Debería | Media | PR-05 | BD-04, Q-22 |
| RW-04 | Los filtros de cada lista se reflejan en la URL y se conservan al volver desde un detalle | Debe | Alta | N7 | — |
| RW-05 | El encabezado muestra solo identidad, navegación y usuario. Los contadores globales del encabezado actual se eliminan: sus cifras están en Pendientes | Debería | Media | N8, inventario del Panorama | — |
| RW-06 | **Vistas guardadas** por usuario (por ejemplo, «Caravanas en curso de Ayacucho»), porque todos los coordinadores ven todo y cada uno necesita volver rápido a lo que sigue | Debería | Media | N7, J5, Q-21 | — |
| RW-07 | Migas de pan en las vistas de detalle (Campañas › Caravana Huanta › Día 2) | Debería | Alta | N1 | — |
| RW-08 | **Bandejas compartidas:** como todos ven todo, cada elemento de Pendientes, Resultados y Derivación muestra **quién hizo la última acción y cuándo** («Derivado por Ana R. hace 5 min»), y si dos personas editan lo mismo, la segunda recibe un aviso antes de sobrescribir | Debe | Media | Q-21, PR-02 | — |
| RW-09 | La web funciona en **celular** para consultar: Pendientes, ficha del participante, seguimiento de campaña e Indicadores. Las tareas largas (crear campaña, importar, captura en lote) se optimizan para computadora y en celular avisan que conviene hacerlas en computadora, sin impedirlo | Debe | Media | Q-07 | — |

## 2. Pendientes (inicio operativo)

Responde **«¿qué requiere mi acción hoy?»** (J5). Referente: la lista de tareas del CHT ([[07 - Referentes y proyectos similares#Community Health Toolkit (Medic)]]).

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-10 | Muestra **solo tareas que requieren acción**, agrupadas por tipo y con su cantidad. No muestra cifras históricas | Debe | Media | J5, DEC-02 | — |
| RW-11 | Tipos de tarea, en este orden: **(1)** derivaciones que fallaron, **(2)** participantes por derivar, **(3)** participantes que no se pueden derivar por datos incompletos, **(4)** resultados atrasados por establecimiento, **(5)** importaciones con filas por revisar, **(6)** campañas que empiezan en 7 días o menos sin publicar en la app, **(7)** campañas que ya terminaron y siguen abiertas | Debe | Media | PR-01, PR-02, D3, D4 | Q-18 |
| RW-12 | Dentro de cada grupo, se ordena por **gravedad y antigüedad** (positivo antes que sospechoso; más días antes que menos). El color marca prioridad con mesura | Debería | Media | CHT | — |
| RW-13 | Cada tarea lleva a la lista **ya filtrada** donde se resuelve, y al terminar vuelve a Pendientes con el contador actualizado | Debe | Alta | PR-05, RT-02 | — |
| RW-14 | Cuando no hay nada pendiente, lo dice de forma explícita y positiva («No hay participantes por derivar») | Debería | Alta | RT-20 | — |
| RW-15 | Muestra la **frescura** de los datos de campo: la hora de la última sincronización recibida de cada campaña en curso | Debería | Media | PR-01 | — |

## 3. Campañas

### Lista

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-20 | Lista con **6 columnas como máximo**: nombre, tipo, fechas, lugar, estado y avance (participantes frente a la meta si existe). El resto está en el detalle | Debe | Media | N6 (hoy 11 columnas) | — |
| RW-21 | Estado derivado de las fechas: Próxima, En curso, Por cerrar, Cerrada (ver glosario), y una marca para las campañas **no publicadas en la app** | Debe | Alta | N1, RT-04 | — |
| RW-22 | Filtros por estado, tipo, región y financiador | Debería | Media | N7 | — |
| RW-23 | Búsqueda por nombre, código, distrito o región (ya existe) | Debe | Alta | Manual | — |

### Crear y editar campaña

Resuelve **D6** (35 campos en un modal) y **J6** (caravana sin repetir lo común). Formato: DEC-03.

```mermaid
flowchart LR
  S1[1. Datos generales<br/>tipo, nombre, financiador] --> S2[2. Intervención y pruebas<br/>tamizaje, sensibilización, encuestas]
  S2 --> S3[3. Lugar y fechas<br/>o días de caravana]
  S3 --> S4[4. Metas<br/>opcional]
  S4 --> S5[5. Revisión y publicación<br/>tipo de ficha resultante, vista del promotor]
  S1 -.si es caravana.-> S3
```

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-30 | Crear y editar una campaña ocurre en una **página propia** con secciones y un **resumen lateral** que dice qué falta en cada una (RT-88) | Debe | Media | D6, DEC-03 | — |
| RW-31 | **Autoguardado de borrador**. Una campaña en borrador aparece en la lista como tal y se puede retomar | Debe | Alta | N3, RT-25 | — |
| RW-32 | **Sin casillas en cascada** (RT-81): el tipo de campaña se elige con tarjetas y es lo único que cambia la estructura (días o lugar y fechas). Las pruebas se **agregan** desde un **menú con submenús** (tipo de cáncer › prueba) y se ven como filas con «Quitar»; las encuestas publicadas están siempre a la vista; la intervención se deduce (RT-87) | Debe | Alta | NN/g, GOV.UK, america.gov | Q-25 |
| RW-33 | Caravanas: **copiar el día anterior**. Cada día ofrece por defecto todo lo de la campaña y se pueden **quitar** pruebas o encuestas para ese día con pastillas; «Ofrecer todo en todos los días» deshace las excepciones | Debe | Media | J6 | — |
| RW-34 | Los días de una caravana se validan: fechas dentro del rango de la campaña, sin solaparse, en orden | Debe | Alta | N5 | — |
| RW-35 | Selección de lugar por **búsqueda** (RT-51) y establecimiento filtrado por el distrito elegido, con la opción de verlo en el mapa | Debería | Media | Hick | — |
| RW-36 | La revisión final muestra el **tipo de ficha resultante** (Adulto, Pediátrica, Sensibilización) y **cómo verá la campaña el promotor** en la app | Debería | Media | N1 (la ficha se calcula y hoy no se ve) | — |
| RW-37 | **Publicar en la app** es una acción explícita, separada de guardar, con estado visible (Borrador, Guardada, Publicada en la app) | Debe | Media | N1 | — |
| RW-38 | Metas opcionales: participantes abordados y pacientes enrolados en SEPA | Debería | Baja | DEC-11 | BD-08 |
| RW-39 | Cada campo del formulario actual se revisa con la pregunta **«¿para qué se usa este dato?»**. Los que no tengan respuesta se quitan o pasan a opcionales con un valor por defecto | Debería | Media | PR-08, GOV.UK | Q-11 |

### Detalle de campaña

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-40 | Pestañas con URL: **Resumen**, **Seguimiento e impacto**, **Participantes**, **Días** (solo caravanas) y **Resultados** | Debe | Media | RW-01 | — |
| RW-41 | **Seguimiento e impacto** muestra el **embudo de esa campaña**, de abordados a pacientes activos en SEPA, con los datos SEPA marcados con su fuente y frescura (RT-03) | Debe | Media | Pedido del equipo, DEC-02 | BD-07 |
| RW-42 | Durante la campaña: participantes por día y por promotor, y la última sincronización de cada tableta | Debería | Baja | J7 | — |
| RW-43 | Avance frente a la meta, si la campaña tiene meta. Sin meta, solo el valor | Debería | Baja | DEC-11 | BD-08 |
| RW-44 | La **impresión de la encuesta** se mantiene, accesible desde Resumen | Debe | Alta | Existe | — |
| RW-45 | Cerrar la campaña muestra un resumen de lo que queda abierto (resultados pendientes, participantes por derivar) antes de confirmar | Debería | Media | PR-02 | — |

## 4. Participantes

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-50 | Lista con **7 columnas como máximo**: nombre, DNI, campaña, resultado, estado SEPA, origen y fecha | Debe | Media | N6 | — |
| RW-51 | **Filtros independientes por dimensión** (Resultado, Consentimiento, Derivación SEPA, Campaña, Origen, Región, Establecimiento) en lugar de los filtros compuestos actuales. Los filtros activos se ven como etiquetas que se quitan una por una, más «Limpiar todo» | Debe | Alta | N4, glosario | — |
| RW-52 | Búsqueda por DNI, nombre o celular, sin importar tildes, mayúsculas ni espacios | Debe | Alta | Postel | — |
| RW-53 | **Ficha del participante** con URL: datos personales, consentimiento (firma, versión y firmante), registros por campaña, resultado por prueba con su fuente, y **línea de tiempo** desde el registro hasta el estado SEPA | Debe | Alta | N1, PR-02 | — |
| RW-54 | Corregir datos de un participante desde la ficha, por secciones, guardando quién cambió qué y cuándo. Si el dato vino de campo, se muestra el valor original | Debe | Media | J3 en sede, RT-05 | BD-10 |
| RW-55 | Si el participante ya está en SEPA, corregir el celular avisa que SEPA puede tener el dato anterior (y lo actualiza por la API si SEPA lo permite) | Debería | Baja | D4, DEC-06 | Q-20 |
| RW-56 | **Posibles duplicados:** el mismo DNI en la misma campaña es una alerta; el mismo DNI en varias campañas es el mismo participante con varios registros | Debería | Media | J4, R-duplicados | — |
| RW-57 | **Exportar** respeta los filtros activos y advierte sobre los datos personales (RT-42) | Debe | Alta | Existe, Ley 29733 | — |
| RW-58 | **Importar participantes** (listas en papel o jornadas externas) con vista previa por fila: válidas, con advertencia y con error, indicando la columna y el motivo | Debe | Alta | N9 | Q-03 |
| RW-59 | Importar solo las filas válidas y **descargar las filas con error** para corregirlas, con una columna que explica cada error | Debe | Alta | N9 | — |

## 5. Resultados

Es el traspaso **establecimiento → FPC** (DEC-05). Hoy no tiene lugar en la web y los resultados llegan en Word o Excel sin formato.

```mermaid
flowchart LR
  A[Campaña con pruebas tomadas] --> B[Descargar plantilla<br/>por establecimiento]
  B --> C[El médico completa<br/>los resultados]
  C --> D{¿Formato?}
  D -->|Plantilla| E[Importar con vista previa]
  D -->|Word u otro| F[Captura rápida en lote]
  E --> G[Resultados recibidos]
  F --> G
  G -->|sospechoso o positivo| H[Por derivar]
  G -->|negativo| I[No aplica]
```

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-60 | Vista **Resultados pendientes**, agrupada por **establecimiento** y campaña, con antigüedad y marca de atrasado | Debe | Alta | D3, DEC-05 | Q-18 |
| RW-61 | **Plantilla de resultados** descargable por campaña y establecimiento, con los participantes **ya listados** (DNI, nombre, pruebas tomadas) y solo las columnas de resultado por completar, con listas desplegables (Negativo, Sospechoso, Positivo) | Debe | Media | J11, PR-08 | Q-19 |
| RW-62 | La plantilla incluye instrucciones breves en la primera hoja, no se puede alterar en su estructura y usa el vocabulario del glosario | Debería | Media | J11, PR-04 | — |
| RW-63 | **Importar resultados** con vista previa: filas que coinciden con un participante, filas sin coincidencia (DNI no encontrado), filas con resultado ya registrado (conflicto) y filas con valores inválidos. Nada se guarda hasta confirmar | Debe | Media | J12, N9 | — |
| RW-64 | Los **conflictos** (resultado ya existente y distinto) se resuelven uno por uno, mostrando ambos valores, su fuente y su fecha | Debe | Media | PR-03 | — |
| RW-65 | **Captura rápida en lote** para los resultados que llegan en Word: una tabla con los participantes pendientes de la campaña y una columna de resultado por prueba, que se completa con teclado sin abrir cada ficha | Debe | Media | D3, J12 | — |
| RW-66 | Al registrar un resultado sospechoso o positivo, el participante pasa a **Por derivar** y aparece en Pendientes. La pantalla lo dice («3 participantes pasaron a Por derivar») | Debe | Alta | PR-01, PR-02 | — |
| RW-67 | Cada resultado guarda su **fuente** (plantilla importada, captura en sede, app, médico del establecimiento) y la fecha de recepción | Debe | Media | RT-05 | BD-09 |
| RW-68 | *(Fase 2)* **Acceso del médico del establecimiento**: inicio de sesión propio, lista de los participantes de su establecimiento con resultado pendiente, ingreso de resultados con el mismo formato de la captura rápida, y confirmación de envío | Podría | Baja | J11, DEC-05 | BD-04, Q-09, Q-19 |
| RW-69 | *(Fase 2)* El médico **no ve** participantes de otros establecimientos, ni datos SEPA, ni otras campañas | Debe en fase 2 | Alta | RT-40 | — |

## 6. Derivación SEPA

Es el traspaso **FPC → SEPA** por la API (DEC-06). Desde aquí se **deriva**; el seguimiento lo hace SEPA y se muestra en **solo lectura**.

```mermaid
stateDiagram-v2
  [*] --> PorDerivar: resultado sospechoso o positivo
  PorDerivar --> DatosIncompletos: falta celular o consentimiento
  DatosIncompletos --> PorDerivar: coordinador completa
  PorDerivar --> Enviando: coordinador deriva
  Enviando --> NoSePudoDerivar: la API falla o rechaza
  NoSePudoDerivar --> Enviando: reintentar
  Enviando --> ProspectoEnSEPA: SEPA confirma
  ProspectoEnSEPA --> EnContacto: SEPA registra intentos
  EnContacto --> PacienteActivo: SEPA enrola
  EnContacto --> NoEnrolado: SEPA cierra con motivo
  ProspectoEnSEPA --> NoEnrolado: SEPA cierra con motivo
  PacienteActivo --> [*]
  NoEnrolado --> [*]
```

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-70 | Tres vistas: **Por derivar** (incluye datos incompletos), **No se pudo derivar** y **En SEPA** (prospecto, en contacto, paciente activo, no enrolado) | Debe | Alta | DEC-06 | — |
| RW-71 | Antes de derivar se validan los **datos mínimos** (RT-17). Quien no cumple aparece aparte, con el dato que falta y la acción **Completar datos**, que lleva a la ficha | Debe | Alta | D4 | Q-20 |
| RW-72 | Una sola acción principal por vista: **Derivar a SEPA** en Por derivar y **Reintentar** en No se pudo derivar. En la vista En SEPA no hay acciones de cambio de estado | Debe | Alta | Jerarquía de acciones, DEC-06 | — |
| RW-73 | Derivar en lote muestra un **resumen antes** (cuántos, de qué campañas) y un **resultado por participante después**: derivados, fallidos y motivo | Debe | Alta | RT-22, RT-24 | — |
| RW-74 | Lo que viaja a SEPA se puede ver antes de enviar: los datos del participante y el detalle de la campaña que recibirá el prospecto | Debería | Media | PR-11, transparencia | Q-20 |
| RW-75 | La vista En SEPA muestra por participante: fecha de derivación, estado según SEPA, intentos de contacto, motivo si no enroló y **fecha de la última actualización recibida** | Debe | Media | Pedido del equipo | BD-07 |
| RW-76 | Se **elimina** la acción manual «Marcar enrolado SEPA» | Debe | Alta | DEC-06 | — |
| RW-77 | Alerta cuando un prospecto lleva más de N días sin actualización de SEPA (plazo a acordar con SEPA) | Debería | Baja | PR-02 | Q-20 |
| RW-78 | Si la integración con SEPA está caída, un aviso visible en la vista y en Pendientes; las derivaciones quedan en cola y se envían solas al volver | Debe | Media | PR-01, RT-07 | — |

## 7. Indicadores (estratégico)

Responde **«¿qué impacto tenemos?»** (J9). Pedido explícito: ver el seguimiento de SEPA **como parte de los indicadores y su impacto**.

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-90 | El elemento dominante es el **flujo de participantes**: el embudo de abordados a pacientes activos en SEPA, con los **dos extremos destacados** (abordados y pacientes activos) y su comparación frente al periodo anterior y frente a la meta si existe | Debe | Media | Few, respuesta del equipo (14/12) | — |
| RW-91 | Como máximo **5 indicadores secundarios** (por ejemplo: abordados, con prueba, sospechosos o positivos, derivados y tasa de enrolamiento). Cada uno lleva a su lista (RT-02) | Debe | Media | Miller, Few | Q-10 |
| RW-92 | **Embudo completo** abordados → con prueba → sospecha o positivo → derivados → contactados → pacientes activos, con la **tasa de paso** entre etapas y las **pérdidas** (no enrolados por motivo) | Debe | Media | Embudo SEPA, pedido del equipo | BD-07 |
| RW-93 | Filtros comunes a toda la vista: periodo, financiador, región, tipo de campaña y tipo de cáncer | Debe | Media | Shneiderman | — |
| RW-94 | Comparación de campañas o regiones con **barras horizontales ordenadas**, no con gráficos circulares | Debería | Alta | NN/g (atributos preatentivos) | — |
| RW-95 | Los colores de tipo de cáncer vienen del catálogo (`CancerTypeDto.color`) y se usan igual en toda la web, siempre con su nombre | Debería | Alta | PR-04, UI-02 | — |
| RW-96 | Las explicaciones de cada indicador van a demanda (RT-62). Se eliminan los textos permanentes de cada etapa del embudo | Debe | Alta | N8 | — |
| RW-97 | **Reporte por financiador** descargable con el mismo alcance que la pantalla | Podría | Baja | J9 | Q-04 |
| RW-98 | Tiempo entre etapas (por ejemplo, días desde la prueba hasta el resultado y desde la derivación hasta el enrolamiento), para encontrar dónde se demoran los casos | Debería | Media | PR-02, punto clave 3 | BD-07, BD-09 |

## 8. Mapa de establecimientos

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-100 | El mapa se mantiene como **herramienta de apoyo**: se abre desde la elección de establecimiento al planificar y desde Indicadores (participantes por región) | Podría | Baja | Uso desconocido | Q-10 |
| RW-101 | En el mapa, cada establecimiento muestra las campañas que tuvo y sus resultados pendientes | Podría | Baja | DEC-05 | — |

## 9. Administración

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RW-110 | Los usuarios viven en Administración y los catálogos en **Configuración** (RW-117); ninguno de los dos está en la barra de trabajo del coordinador | Debe | Alta | N8, matriz actor × módulo | — |
| RW-111 | Un elemento de catálogo que está en uso se **desactiva**, no se elimina, y se indica dónde se usa | Debería | Media | N5 | — |
| RW-112 | Las pruebas de un tipo de cáncer se editan como **lista** (agregar, quitar, ordenar), no como texto separado por comas | Debería | Alta | N5, manual | — |
| RW-113 | El editor de encuestas muestra una **vista previa como la verá el promotor** en la app | Debería | Media | N1 | — |
| RW-114 | Usuarios: rol, estado, último acceso y última sincronización (para promotores); restablecer el acceso sin intervención técnica | Debería | Media | — | — |
| RW-115 | Los campos de texto libre que llegan de campo (`freeTextScreenings`) se revisan periódicamente para decidir si agregan una opción al catálogo («sin Otros» con salida) | Podría | Baja | Catálogos cerrados | — |
| RW-116 | *(Fase 2)* Administrar los accesos de los médicos por establecimiento | Podría | Baja | DEC-05 | BD-04 |
| RW-117 | Sección **Configuración** con resumen y una pestaña por catálogo: financiadores, tipos de campaña, intervenciones, tipos de cáncer y pruebas, encuestas. Edita el administrador y consultan los coordinadores | Debe | Media | Pedido del equipo (14/12) | Q-23 |
| RW-118 | Cada elemento de configuración muestra dónde se usa (campañas, en curso, registros) y su último cambio | Debe | Alta | N1, RW-111 | — |
| RW-119 | Edición en un **modal sobre la lista**, con cabecera y pie fijos y solo el contenido con desplazamiento; en celular, a pantalla completa. Lo de atrás queda inerte, el foco vuelve al «Editar» al cerrar y D-03 avisa si hay cambios sin guardar | Debe | Media | Pedido del equipo (14/12), RT-70 | — |
| RW-120 | Renombrar un elemento lo cambia en todas las campañas, porque se guarda la referencia y no el texto; se avisa el impacto si está en uso | Debe | Alta | RT-04 | BD-15 |
| RW-121 | El comportamiento sale de atributos configurables («Se organiza por días», «Usa la ficha pediátrica»), no del nombre ni del id | Debería | Media | — | BD-14 |
| RW-122 | Encuestas con estado (borrador, publicada, archivada) y **versión**: publicar crea una versión nueva; las campañas y respuestas existentes conservan la suya | Debe | Alta | Integridad de las respuestas | BD-13, Q-24 |
| RW-123 | Editor de encuestas: texto, tipo de respuesta (una opción, varias, sí o no), opciones como lista, ordenar, duplicar y quitar, vista previa en vivo y validación al publicar | Debe | Alta | RW-113, N5 | BD-12 |
| RW-124 | Lo que exige actualizar la app (una intervención nueva, respuestas de número, fecha o texto) se explica en la interfaz en lugar de ocultarse | Debería | Media | N2, N10 | BD-11, BD-12 |
