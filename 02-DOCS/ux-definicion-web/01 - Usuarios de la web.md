---
tags: [ux, web, usuarios, personas, escenarios]
---

# 01 — Usuarios de la web

← [[00 - Índice de la definición UX web]]

> [!info] De proto-personas a perfiles de diseño
> Parten de las proto-personas de [[03 - Actores, interesados y necesidades]] y se ajustan con las respuestas del equipo (13 y 14 de diciembre de 2026). Siguen siendo **supuestos**: los nombres y las historias son ilustrativos para diseñar, no personas reales. Lo marcado con ✔ lo confirmó el equipo; el resto se valida con el prototipo.

## Quiénes usan la web

| Perfil | Rol en el sistema | Cuántos (supuesto) | Frecuencia | Dispositivo | Inicio |
|---|---|---|---|---|---|
| **Coordinador de campañas** | `COORDINADOR` | Pocos, en sede | Diaria | Computadora ✔ y celular ✔ | Pendientes |
| **Jefatura o dirección** | *Nuevo: solo consulta* ✔ | 1–3 | Semanal o mensual | Computadora ✔ y celular ✔ | Indicadores |
| **Administrador** | `ADMINISTRADOR`, persona aparte ✔ | 1 | Esporádica | Computadora | Administración |
| **Médico del establecimiento** | *Nuevo, fase 2* ✔ | Uno por establecimiento | Cuando hay resultados | Por definir | Resultados de mi establecimiento |

Quedan **fuera** de la web: el call center (trabaja en SEPA ✔), los financiadores (no entran ✔) y el promotor (usa la app).

```mermaid
quadrantChart
  title Usuarios de la web por frecuencia y profundidad de uso
  x-axis Uso ocasional --> Uso diario
  y-axis Solo consulta --> Opera y cambia datos
  quadrant-1 Usuario principal
  quadrant-2 Operación puntual
  quadrant-3 Consulta ocasional
  quadrant-4 Consulta frecuente
  Coordinador: [0.85, 0.85]
  Administrador: [0.2, 0.7]
  Jefatura: [0.3, 0.15]
  Médico fase 2: [0.25, 0.55]
```

El coordinador es el **usuario principal**: la estructura de la web se diseña para él, y los demás perfiles entran por su propia puerta sin cargar su navegación.

---

## Perfil 1 — Coordinador de campañas

> *"Lo que más me preocupa es que un caso sospechoso se quede sin derivar porque nadie lo vio."*

**Contexto.** Trabaja en la sede de la FPC con otros coordinadores. **Todos ven todas las campañas** ✔: no hay cartera asignada, así que las tareas son de todo el equipo. Usa la computadora la mayor parte del día y el celular para revisar pendientes fuera de la oficina o durante una campaña ✔.

**Sus tres momentos de trabajo.** Es la misma persona con trabajos muy distintos según el momento ([[03 - Actores, interesados y necesidades#Coordinador/a de campañas — *usuario principal de la web*]]):

```mermaid
flowchart LR
  A["Antes · planificar<br/>semanas antes"] --> B["Durante · acompañar<br/>días de campaña"]
  B --> C["Después · cerrar el circuito<br/>semanas después"]
  A -.- A1[Crear la campaña o caravana<br/>elegir lugar y pruebas<br/>publicar en la app]
  B -.- B1[Ver que llegan registros<br/>detectar problemas de datos]
  C -.- C1[Recibir resultados de los establecimientos<br/>derivar a SEPA<br/>corregir datos<br/>cerrar la campaña]
```

**Objetivos**
1. Que **ningún caso sospechoso o positivo se pierda** entre la campaña y SEPA.
2. Planificar campañas y caravanas **sin errores** que se descubran en campo.
3. Tener **datos correctos** (sobre todo el celular) antes de derivar.

**Frustraciones actuales** (del [[05 - Diagnóstico del portal web actual|diagnóstico]])
- Al entrar ve un panorama con 26 cifras y ninguna le dice qué hacer hoy.
- Crear una campaña es un modal de 35 campos; si lo cierra por error, pierde todo.
- Los filtros del padrón («Requieren contacto», «Por enviar a SEPA») no corresponden a estados claros.
- Los resultados llegan en Word o Excel de cada establecimiento y no tienen dónde cargarse con orden.
- La importación no le dice qué filas fallaron.

**Necesidades → funcionalidades**

| Necesidad | Job story | Funcionalidades ([[02 - Funcionalidades de la web]]) |
|---|---|---|
| Saber qué requiere acción hoy, como equipo | J5 | Pendientes compartidos |
| Planificar una caravana sin repetir lo común | J6 | Crear campaña por secciones, copiar día |
| Ver el avance de una campaña en curso | J7 | Seguimiento de campaña |
| Cargar los resultados de un establecimiento de una vez | J12 | Plantilla de resultados, importar, captura rápida |
| Derivar con datos completos | J8 | Derivación SEPA con validación previa |
| Corregir un dato que vino mal de campo | J3 | Ficha del participante con historial |
| No pisar el trabajo de un colega | Nueva (todos ven todo) | Última acción visible, aviso de edición simultánea |

**Escenario: lunes por la mañana** *(ilustrativo)*
> Rosa abre el portal en la computadora. Pendientes le muestra 3 grupos: *4 participantes por derivar*, *1 derivación que falló* y *resultados atrasados de 2 establecimientos*. Empieza por la derivación fallida: SEPA rechazó el prospecto porque el celular tiene 8 dígitos. Abre la ficha, ve que el promotor registró «98765432», revisa la observación de campo, corrige con el contacto adicional y reintenta. Después deriva los 4 pendientes en lote. Ve que otro coordinador, Luis, ya descargó ayer la plantilla del Centro de Salud de Huanta, así que no la vuelve a pedir. Cierra la semana con Pendientes vacío.

**Criterio de éxito del perfil:** termina cada día sabiendo que no quedó ningún caso sin dueño y sin dudar de qué hizo cada colega.

---

## Perfil 2 — Jefatura o dirección

> *"Necesito ver el recorrido completo: cuántas personas atendimos y cuántas llegaron a SEPA."*

**Contexto.** Entra con menos frecuencia, **solo para consultar** ✔, desde la computadora o el celular ✔. No opera: no crea campañas ni deriva.

**Lo que quiere ver primero** ✔: el **flujo de participantes**, de los abordados en las campañas a los que llegan a SEPA como pacientes activos. Le interesan los dos extremos y lo que pasa en el medio.

```mermaid
flowchart LR
  A[Abordados] --> B[Con prueba] --> C[Sospechoso o positivo] --> D[Derivados a SEPA] --> E[Contactados por SEPA] --> F[Pacientes activos en SEPA]
  style A stroke-width:3px
  style F stroke-width:3px
```

**Objetivos**
1. Ver el **impacto** de las campañas: de abordados a pacientes activos.
2. Encontrar **dónde se pierden** participantes (qué etapa, qué región, qué tipo de cáncer).
3. Comparar periodos, financiadores y regiones para decidir y reportar.

**Frustraciones actuales**
- El panorama mezcla lo histórico con lo operativo y nada destaca.
- Un total fijo en el código (`6343`) hace dudar de todas las cifras.
- El embudo actual termina en «enrolados» sin decir cuántos se perdieron ni por qué.

**Necesidades → funcionalidades**

| Necesidad | Job story | Funcionalidades |
|---|---|---|
| Ver el flujo completo con los extremos destacados | J9 | Embudo de impacto |
| Saber dónde se pierden participantes | J9 | Tasas de paso, pérdidas por motivo, tiempos entre etapas |
| Comparar periodos, regiones y financiadores | J9 | Filtros comunes, barras ordenadas |
| Confiar en las cifras | — | Alcance, fuente y frescura en cada cifra; enlace a la lista |
| Ver una campaña en particular | J7 | Seguimiento de campaña en solo lectura |

**Escenario: cierre de mes** *(ilustrativo)*
> El director abre Indicadores en el celular durante una reunión. Ve el embudo del mes: 1 240 abordados y 18 pacientes activos en SEPA. La etapa con más pérdida es *Derivados → Contactados*: 9 participantes quedaron como «no contactable». Toca esa etapa y ve que 7 son de la misma caravana. Le pide a coordinación que revise los celulares de esa caravana.

**Pregunta abierta:** qué decisión toma después de mirar (Q-10). La prueba de 5 segundos con el prototipo la responde.

---

## Perfil 3 — Administrador

> *"Cuando llega un promotor nuevo o una prueba nueva, tengo que darlo de alta sin romper nada."*

**Contexto.** Una persona aparte de los coordinadores ✔. Entra cuando hay que dar de alta o de baja usuarios, o mantener los catálogos (tipos de campaña, tipos de cáncer y pruebas, financiadores, encuestas).

**Objetivos**
1. Dar de alta un usuario (sobre todo promotores) en minutos y saber si ya pudo entrar a la app.
2. Mantener los catálogos al día sin desordenar las campañas que ya los usan.

**Frustraciones actuales**
- Los exámenes de un tamizaje se escriben «separados por coma».
- No sabe si un elemento del catálogo está en uso antes de cambiarlo.
- Los catálogos están en la misma barra que el trabajo diario de los coordinadores.

**Necesidades → funcionalidades**

| Necesidad | Funcionalidades |
|---|---|
| Alta y baja de usuarios con su estado | Usuarios con último acceso y última sincronización |
| Cambiar catálogos sin romper campañas | Desactivar en vez de eliminar; ver dónde se usa |
| Editar encuestas sabiendo cómo se verán | Vista previa como en la app |
| Decidir si un texto libre de campo merece una opción nueva | Revisión de textos libres |

---

## Perfil 4 — Médico del establecimiento *(fase 2, fuera del low-fi inicial)*

> *"Ya tengo los resultados en mi sistema; no quiero escribirlos dos veces."*

**Contexto.** Trabaja en la posta o el centro de salud donde se tomaron las muestras. Hoy envía los resultados a la FPC en Word o Excel ✔. En la **fase 1** no entra a la web: recibe y devuelve la **plantilla de resultados**. En la **fase 2** tendrá acceso propio ✔.

**Lo que se diseña ahora para él:** la **plantilla** (fase 1), porque es su "interfaz" con la FPC. Su acceso web se define después de ver cómo usan la plantilla.

---

## Matriz de permisos

● puede · ○ solo ver · — no ve

| Área | Coordinador | Jefatura | Administrador | Médico (fase 2) |
|---|---|---|---|---|
| Pendientes | ● | — | — | — |
| Campañas: ver | ● | ○ | ○ | — |
| Campañas: crear, editar, publicar, cerrar | ● | — | — | — |
| Participantes: ver ficha | ● | ○ | — | Solo los de su establecimiento |
| Participantes: corregir datos | ● | — | — | — |
| Participantes: importar y exportar | ● | Exportar ✔ | — | — |
| Resultados: plantilla, importar, captura | ● | — | — | Ingresar los de su establecimiento |
| Derivación SEPA: derivar y reintentar | ● | — | — | — |
| Derivación SEPA: ver seguimiento | ● | ○ | — | — |
| Indicadores | ● | ● | — | — |
| Mapa de establecimientos | ● | ● | ● | — |
| Usuarios | — | — | ● | — |
| Configuración (catálogos y encuestas) | ○ (propuesta, Q-23) | — | ● | — |

> [!note] Confirmado el 14/12
> La jefatura **exporta todo**, incluidas las listas con datos personales, porque es personal de la misma fundación. Cada exportación queda registrada (RT-42).

> [!question] Para confirmar
> - ¿El administrador necesita ver campañas o participantes? La matriz le da solo lectura de campañas, para ver dónde se usa un catálogo.
