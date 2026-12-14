---
tags: [ux, web, arquitectura-de-informacion, navegacion]
---

# 03 — Arquitectura de información y navegación

← [[00 - Índice de la definición UX web]]

Es el plano de **estructura** de Garrett. Aplica la navegación híbrida de **DEC-01**: entradas de **trabajo** (Pendientes, Resultados, Derivación SEPA), de **consulta** (Campañas, Participantes) y de **análisis** (Indicadores). La administración queda fuera de la barra principal.

## Mapa del sitio

Cada pantalla tiene un identificador **P-##** que se usa en el [[05 - Inventario de pantallas y prioridad de contenido|inventario de pantallas]] y en el low-fi.

```mermaid
flowchart TD
  IN["P-21 Ingresar<br/>/ingresar"] --> NAV{{Barra principal}}

  NAV --> P01["P-01 Pendientes<br/>/pendientes"]
  NAV --> P02["P-02 Campañas<br/>/campanas"]
  NAV --> P09["P-09 Participantes<br/>/participantes"]
  NAV --> P12["P-12 Resultados<br/>/resultados"]
  NAV --> P15["P-15 Derivación SEPA<br/>/sepa"]
  NAV --> P16["P-16 Indicadores<br/>/indicadores"]

  P02 --> P08["P-08 Crear o editar campaña<br/>/campanas/nueva · /campanas/:id/editar"]
  P02 --> CAMP["Campaña /campanas/:id"]
  CAMP --> P03[P-03 Resumen]
  CAMP --> P04["P-04 Seguimiento e impacto<br/>/seguimiento"]
  CAMP --> P05["P-05 Participantes de la campaña<br/>/participantes"]
  CAMP --> P06["P-06 Días de caravana<br/>/dias"]
  CAMP --> P07["P-07 Resultados de la campaña<br/>/resultados"]

  P09 --> P10["P-10 Ficha del participante<br/>/participantes/:id"]
  P09 --> P11["P-11 Importar participantes<br/>/participantes/importar"]

  P12 --> P13["P-13 Importar resultados<br/>/resultados/importar"]
  P12 --> P14["P-14 Captura rápida<br/>/resultados/captura"]

  P15 --> S1["Por derivar<br/>/sepa/por-derivar"]
  P15 --> S2["No se pudo derivar<br/>/sepa/con-error"]
  P15 --> S3["En SEPA<br/>/sepa/seguimiento"]

  USR{{Menú de usuario}} --> P17["P-17 Mapa de establecimientos<br/>/mapa"]
  USR --> P18["P-18 Usuarios<br/>/admin/usuarios"]
  USR --> CFG["P-19 Configuración<br/>/configuracion"]
  CFG --> C1["Financiadores · Tipos de campaña<br/>Intervenciones · Tipos de cáncer y pruebas<br/>/configuracion/:catálogo?editar=id"]
  CFG --> P20["P-20 Encuestas<br/>/configuracion/encuestas"]
  P20 --> P22["P-22 Editor de encuesta<br/>/configuracion/encuestas/:id"]
```

### Diálogos (sin URL propia, porque son de un solo paso)

| ID | Diálogo | Se abre desde |
|---|---|---|
| D-01 | Confirmar derivación (resumen antes de enviar) | P-15, P-10 |
| D-02 | Resultado de la derivación (por participante) | Después de D-01 |
| D-03 | Cambios sin guardar | P-08, P-10, P-14 al salir |
| D-04 | Exportar con aviso de datos personales | P-09, P-05 |
| D-05 | Resolver conflicto de resultado | P-13 |
| D-06 | Cerrar campaña (lo que queda abierto) | P-03 |
| D-07 | Otro coordinador está editando | P-08, P-10 |
| D-08 | Desactivar un elemento en uso | P-19 |
| D-09 | Publicar la versión nueva de una encuesta en uso | P-22 |

## Navegación por rol

Cada rol ve **solo lo que puede usar** (matriz de [[01 - Usuarios de la web#Matriz de permisos]]). Un rol con menos entradas no ve espacios vacíos ni opciones deshabilitadas.

| Entrada | Coordinador | Jefatura | Administrador |
|---|---|---|---|
| Pendientes | ● inicio | — | — |
| Campañas | ● | ○ | ○ |
| Participantes | ● | ○ | — |
| Resultados | ● | — | — |
| Derivación SEPA | ● | ○ (solo «En SEPA») | — |
| Indicadores | ● | ● inicio | — |
| Usuarios | — | — | ● inicio |
| Configuración | menú, consulta (Q-23) | — | ● |
| Mapa | menú | menú | menú |

● opera · ○ solo consulta · — no aparece

## Patrón de navegación

### En computadora

- **Barra superior horizontal** con el logo, las entradas del rol y el menú de usuario. Se mantiene la barra superior porque el equipo ya la conoce (ley de Jakob) y deja todo el ancho para las tablas.
- **Contador** junto a Pendientes, Resultados y Derivación SEPA: es lo único numérico de la barra.
- **Búsqueda rápida** de participante por DNI o nombre en la barra, porque un coordinador suele necesitar encontrar a una persona desde cualquier pantalla (por ejemplo, cuando llama un establecimiento). *Propuesta:* se valida en el prototipo.
- **Migas de pan** en los detalles: Campañas › Caravana Huanta 2026 › Día 2.
- **Pestañas con URL** dentro de una campaña y dentro de Derivación SEPA.

### En celular

Los coordinadores y la jefatura también usan el celular ✔. En celular se **consulta y se resuelve lo urgente**; las tareas largas se hacen mejor en la computadora (RW-09).

| | Coordinador | Jefatura |
|---|---|---|
| Barra inferior (4 entradas + «Más») | Pendientes · Campañas · Participantes · SEPA · Más | Indicadores · Campañas · Participantes |
| En «Más» | Resultados, Indicadores, Configuración (consulta), Mapa, Cerrar sesión | Mapa, Cerrar sesión |
| Tareas que avisan «mejor en computadora» | Crear o editar campaña, importar, captura rápida | — |

## Rótulos

Los rótulos salen del [[02 - Glosario y vocabulario de interfaz|glosario]]. Se prefiere la palabra que usa el equipo a la palabra técnica.

| Rótulo | Rechazados | Por qué |
|---|---|---|
| **Pendientes** | Inicio, Panorama, Bandeja, Tareas | Dice qué hay ahí: lo que falta hacer |
| **Campañas** | — | Se mantiene |
| **Participantes** | Padrón, Beneficiarios | DEC-10 |
| **Resultados** | Laboratorio, Pruebas | Es lo que se recibe de los establecimientos |
| **Derivación SEPA** (en celular: **SEPA**) | Padrón y derivación, Envíos | Separa derivar de consultar participantes |
| **Indicadores** | Panorama, Dashboard, Reportes | Sin anglicismos; *reportes* sugiere descargas |
| **Usuarios** | Administración | Dice qué se administra |
| **Configuración** | Catálogos, Mantenimiento, Parámetros | Es lo que el equipo pidió: «las configuraciones del sistema» |

## Cómo se conectan las pantallas

Las conexiones más usadas, que el low-fi debe hacer navegables:

```mermaid
flowchart LR
  P01[Pendientes] -->|derivaciones fallidas| S2[SEPA · No se pudo derivar]
  P01 -->|por derivar| S1[SEPA · Por derivar]
  P01 -->|resultados atrasados| P12[Resultados]
  P01 -->|campaña sin publicar| P08[Editar campaña]
  S1 -->|completar datos| P10[Ficha del participante]
  S2 -->|corregir| P10
  P12 -->|plantilla devuelta| P13[Importar resultados]
  P12 -->|llegó un Word| P14[Captura rápida]
  P13 -->|pasaron a Por derivar| S1
  P14 -->|pasaron a Por derivar| S1
  P16[Indicadores] -->|tocar una etapa| P09[Participantes filtrados]
  P04[Seguimiento de campaña] -->|tocar una etapa| P05[Participantes de la campaña]
  P09 --> P10
```

**Regla:** al resolver algo que vino de Pendientes, el usuario vuelve a Pendientes con el contador actualizado (RW-13). La URL guarda de dónde vino.
