---
tags: [ux, web, funcionalidades, alcance]
---

# 02 — Funcionalidades de la web

← [[00 - Índice de la definición UX web]]

Es el plano de **alcance** de Garrett: qué hace la web, para quién y con qué requerimientos cumple. Cada funcionalidad agrupa requerimientos de [[04 - Requerimientos del portal web]] y [[03 - Requerimientos transversales]].

**Columnas**
- **Usuario:** C coordinador, J jefatura, A administrador, M médico (fase 2).
- **Low-fi:** ● entra en el primer prototipo de baja fidelidad · ◐ se representa de forma simplificada · — queda fuera.
- **Celular:** ● se diseña también para celular · ◐ funciona pero se optimiza para computadora · — solo computadora.
- **Estado:** *Nueva*, *Rediseño* (existe y cambia), *Se mantiene* o *Se elimina*.

## Mapa de funcionalidades

```mermaid
mindmap
  root((Portal web FPC))
    Trabajo diario
      Pendientes compartidos
      Búsqueda rápida
      Última acción visible
      Vistas guardadas
    Campañas
      Lista con estado
      Crear y editar por secciones
      Días de caravana
      Publicar en la app
      Seguimiento e impacto
      Cerrar campaña
      Imprimir encuesta
    Participantes
      Lista con filtros por dimensión
      Ficha y línea de tiempo
      Corregir datos
      Posibles duplicados
      Importar participantes
      Exportar
    Resultados
      Pendientes por establecimiento
      Plantilla de resultados
      Importar resultados
      Captura rápida
    Derivación SEPA
      Por derivar
      Validación de datos mínimos
      Derivar en lote
      No se pudo derivar
      Seguimiento según SEPA
    Indicadores
      Flujo de participantes
      Pérdidas y tiempos
      Comparar regiones y financiadores
    Administración
      Usuarios
      Catálogos
      Encuestas con vista previa
```

## 1. Trabajo diario

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-01 | **Pendientes compartidos** | Ver en un solo lugar lo que requiere acción del equipo, agrupado por tipo, ordenado por gravedad y antigüedad, con enlace a donde se resuelve | C | RW-10 a RW-15 | ● | ● | Nueva |
| F-02 | **Última acción visible** | En cada elemento compartido, quién hizo lo último y cuándo; aviso si otro coordinador está editando lo mismo | C | RW-08 | ● | ● | Nueva |
| F-03 | **Vistas guardadas** | Guardar una combinación de filtros con nombre y volver a ella | C | RW-04, RW-06 | ◐ | — | Nueva |
| F-04 | **Navegación con URL** | Enlazar, recargar y volver atrás en cualquier vista, pestaña o filtro | Todos | RW-01, RW-04, RW-07 | ● | ● | Rediseño |
| F-05 | **Inicio según el rol** | Coordinador → Pendientes; jefatura → Indicadores; administrador → Administración | Todos | RW-03 | ● | ● | Nueva |
| F-06 | **Búsqueda rápida de participante** | Encontrar a una persona por DNI o nombre desde cualquier pantalla (propuesta, se valida en el prototipo) | C, J | RW-52 | ● | ● | Nueva |

## 2. Campañas

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-10 | **Lista de campañas** | Ver todas las campañas con 6 columnas, estado derivado de las fechas y marca de «no publicada en la app»; buscar y filtrar | C, J | RW-20 a RW-23 | ● | ● | Rediseño |
| F-11 | **Crear y editar campaña por secciones** | Página propia con índice de secciones, autoguardado, revelación progresiva y validación | C | RW-30 a RW-32, RW-39 | ● | ◐ | Rediseño |
| F-12 | **Días de caravana** | Agregar, copiar el día anterior, aplicar a todos y validar fechas | C | RW-33, RW-34 | ● | ◐ | Rediseño |
| F-13 | **Elegir lugar por búsqueda** | Encontrar distrito o establecimiento escribiendo, con opción de verlo en el mapa | C | RW-35, RT-51 | ◐ | ◐ | Nueva |
| F-14 | **Revisión y publicación en la app** | Ver el tipo de ficha resultante y cómo lo verá el promotor; publicar como acción separada de guardar | C | RW-36, RW-37 | ● | — | Nueva |
| F-15 | **Metas de campaña** | Fijar, de forma opcional, la meta de abordados y de pacientes activos en SEPA | C | RW-38 | ◐ | — | Nueva |
| F-16 | **Seguimiento e impacto de la campaña** | Embudo de la campaña hasta SEPA, avance frente a la meta, registros por día y por promotor, última sincronización | C, J | RW-41 a RW-43 | ● | ● | Nueva |
| F-17 | **Cerrar campaña** | Ver lo que queda abierto (resultados pendientes, por derivar) antes de cerrar | C | RW-45 | ◐ | — | Nueva |
| F-18 | **Imprimir encuesta** | Formato imprimible con logo y casillas | C | RW-44 | ◐ | — | Se mantiene |

## 3. Participantes

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-20 | **Lista de participantes** | 7 columnas, filtros independientes por dimensión con etiquetas, búsqueda tolerante | C, J | RW-50 a RW-52 | ● | ◐ | Rediseño |
| F-21 | **Ficha del participante** | Datos, consentimiento, registros por campaña, resultado por prueba con fuente, línea de tiempo hasta SEPA | C, J | RW-53 | ● | ● | Nueva |
| F-22 | **Corregir datos** | Editar por secciones guardando quién, qué y cuándo; ver el valor original de campo | C | RW-54, RW-55 | ● | ◐ | Rediseño |
| F-23 | **Posibles duplicados** | Alertar del mismo DNI en la misma campaña; unir registros del mismo participante | C | RW-56 | ◐ | — | Nueva |
| F-24 | **Importar participantes** | Vista previa por fila, importar las válidas, descargar las fallidas | C | RW-58, RW-59 | ● | — | Rediseño |
| F-25 | **Exportar** | Descargar la lista filtrada con aviso de datos personales | C, J | RW-57 | ◐ | — | Se mantiene |

## 4. Resultados

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-30 | **Resultados pendientes por establecimiento** | Ver qué establecimientos deben resultados, de qué campaña, cuántos y desde cuándo | C | RW-60 | ● | ● | Nueva |
| F-31 | **Plantilla de resultados** | Descargar una plantilla por campaña y establecimiento con los participantes ya listados | C (→ M) | RW-61, RW-62 | ● | — | Nueva |
| F-32 | **Importar resultados** | Vista previa con coincidencias, sin coincidencia, conflictos e inválidos; resolver conflictos uno por uno | C | RW-63, RW-64 | ● | — | Nueva |
| F-33 | **Captura rápida en lote** | Ingresar con el teclado los resultados que llegaron en Word | C | RW-65 | ● | — | Nueva |
| F-34 | **Paso automático a Por derivar** | Al registrar sospechoso o positivo, el participante entra a Por derivar y se avisa | C | RW-66, RW-67 | ● | — | Nueva |
| F-35 | **Acceso del médico** *(fase 2)* | El médico ingresa los resultados de su establecimiento | M | RW-68, RW-69 | — | — | Nueva |

## 5. Derivación SEPA

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-40 | **Por derivar** | Lista de participantes listos para derivar y, aparte, los que tienen datos incompletos con el dato que falta | C | RW-70, RW-71 | ● | ● | Rediseño |
| F-41 | **Derivar en lote** | Resumen antes, resultado por participante después | C | RW-72, RW-73, RW-74 | ● | ◐ | Rediseño |
| F-42 | **No se pudo derivar** | Ver los envíos fallidos con su motivo, corregir y reintentar | C | RW-70, RW-72 | ● | ● | Nueva |
| F-43 | **Seguimiento según SEPA** | Estado, intentos, motivo y fecha de actualización de cada prospecto, en solo lectura | C, J | RW-75, RW-77 | ● | ● | Nueva |
| F-44 | **Aviso de SEPA no disponible** | Saber que la integración está caída y que las derivaciones quedan en cola | C | RW-78, RT-07 | ◐ | ● | Nueva |
| F-45 | **«Marcar enrolado SEPA»** | — | — | RW-76 | — | — | **Se elimina** |

## 6. Indicadores

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-50 | **Flujo de participantes** | Embudo de abordados a pacientes activos en SEPA, con los extremos destacados, comparación con el periodo anterior y la meta | J, C | RW-90, RW-92 | ● | ● | Rediseño |
| F-51 | **Indicadores secundarios** | Hasta 5 cifras con alcance, fuente y enlace a la lista | J, C | RW-91, RT-01 a RT-03 | ● | ● | Rediseño |
| F-52 | **Pérdidas y tiempos** | No enrolados por motivo y días entre etapas | J, C | RW-92, RW-98 | ◐ | ◐ | Nueva |
| F-53 | **Comparar** | Barras ordenadas por región, financiador, tipo de campaña o tipo de cáncer | J, C | RW-93 a RW-95 | ● | ◐ | Rediseño |
| F-54 | **Reporte por financiador** | Descarga con el mismo alcance que la pantalla | J | RW-97 | — | — | Nueva |

## 7. Mapa y administración

| ID | Funcionalidad | Qué permite | Usuario | Requerimientos | Low-fi | Celular | Estado |
|---|---|---|---|---|---|---|---|
| F-60 | **Mapa de establecimientos** | Consultar establecimientos y sus campañas; apoyo para elegir lugar | C, J, A | RW-100, RW-101 | ◐ | ◐ | Se mantiene, sale de la barra |
| F-70 | **Usuarios** | Alta, baja, rol, último acceso, última sincronización, restablecer acceso | A | RW-114 | ● | — | Rediseño |
| F-71 | **Configuración: catálogos** | Financiadores, tipos de campaña, intervenciones, tipos de cáncer y pruebas (como lista); crear, editar, desactivar y ver dónde se usa. Ver [[07 - Configuración del sistema]] | A (C consulta) | RW-110 a RW-112, RW-117 a RW-120 | ● | ◐ | Rediseño |
| F-72 | **Configuración: encuestas** | Crear preguntas, tipos de respuesta y opciones; publicar versiones; archivar; vista previa en vivo como en la app | A (C consulta) | RW-113, RW-122 a RW-124 | ● | ◐ | Rediseño |
| F-73 | **Revisión de textos libres** | Ver lo que campo escribió fuera de catálogo y decidir si se agrega | A | RW-115 | — | — | Nueva |
| F-74 | **Comportamiento por atributos** | «Se organiza por días» en el tipo de campaña y «Usa la ficha pediátrica» en el tipo de cáncer, en lugar de depender del nombre | A | RW-121 | ● | — | Nueva |
| F-75 | **Versiones de encuesta** | Una encuesta publicada no se edita en su lugar: se publica una versión nueva y las respuestas conservan la suya | A | RW-122 | ● | — | Nueva |

## Lo que se elimina o cambia de lugar

| Hoy | Qué pasa | Por qué |
|---|---|---|
| Panorama con embudo, KPI, campañas recientes y población por cáncer | Se divide en **Pendientes** (operativo), **Seguimiento de campaña** (táctico) e **Indicadores** (estratégico) | DEC-02 |
| Contadores en el encabezado | Se eliminan; sus cifras están en Pendientes | RW-05 |
| Botón «Marcar enrolado SEPA» | Se elimina; el estado llega desde SEPA | DEC-06 |
| Filtros compuestos del padrón | Filtros independientes por dimensión | RW-51 |
| Modal de 35 campos | Página por secciones | DEC-03 |
| Población por tipo de cáncer con `total = 6343` | Comparación por tipo de cáncer calculada con datos reales | RT-01 |
| Pestaña Cobertura territorial | Mapa desde el menú de usuario y desde la elección de lugar | RW-100 |
| Pestaña Catálogos | Administración, solo para el administrador | RW-110 |

## Resumen del alcance del low-fi

45 funcionalidades en total:

- **Entran completas (●): 31.** Cubren los trabajos del coordinador, el flujo de la jefatura, y los usuarios y la configuración del administrador.
- **Simplificadas (◐): 10.** Se representan con lo mínimo para que el flujo tenga sentido.
- **Fuera (—): 4.** El acceso del médico (fase 2), el reporte por financiador, la revisión de textos libres y «Marcar enrolado», que se elimina.
