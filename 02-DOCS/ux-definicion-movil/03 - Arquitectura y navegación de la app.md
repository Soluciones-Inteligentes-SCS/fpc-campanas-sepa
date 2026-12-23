---
tags: [ux, movil, arquitectura, navegacion]
---

# 03 — Arquitectura y navegación de la app

← [[00 - Índice de la definición UX móvil]]

Plano de **estructura**. Cuatro pestañas, una por intención; el registro y la edición son tareas que se abren encima y ocultan la barra inferior.

## Mapa de la app

```mermaid
flowchart TD
  L[M-01 Ingreso] --> O[M-02 Código OTP] --> H

  subgraph Tabs["Barra inferior"]
    H[M-10 Hoy]
    C[M-20 Campañas]
    P[M-30 Participantes]
    S[M-40 Seguimiento]
  end

  H --> CTX[M-11 Elegir actividad · hoja]
  H --> RD[M-13 Resumen del día]
  H --> R1
  H --> BOR[Borrador → retoma el paso]
  C --> CD[M-21 Campaña]
  CD --> R1
  P --> F[M-31 Ficha del participante]
  S --> F
  F --> ED[M-32 Editar sección · hoja]
  F --> R1A[Agregar a otra actividad → R1]

  subgraph Registro["Registro (pantalla completa, sin barra)"]
    R1[M-50 Documento] --> R2[M-51 Identidad y contacto]
    R2 --> R3[M-52 Consentimiento]
    R3 -->|no acepta| RX[M-56 Registro cerrado]
    R3 --> R4[M-53 Pruebas]
    R4 --> R5[M-54 Encuesta]
    R5 --> R6[M-55 Revisar y guardar]
    R6 --> OK[M-57 Guardado]
    OK -->|Registrar a otra persona| R1
  end
  R1 -->|ya está en el padrón| F

  ENV[M-60 Envíos] 
  ACC[M-70 Cuenta]
  H -.estado de envío.-> ENV
  P -.estado de envío.-> ENV
  H -.avatar.-> ACC
  ACC --> LIS[M-71 Listo para salir]
```

Los pasos M-51 a M-54 aparecen **solo si aplican** a la actividad (ver [[01 - Usuario, contexto y gestión de la app#Qué controla cada ajuste de la web en la app|qué controla cada ajuste]]).

## Las cuatro pestañas

| Pestaña | Intención | Por qué es pestaña |
|---|---|---|
| **Hoy** (inicio) | «Quiero registrar a la siguiente persona» | Es la tarea del 90 % del tiempo; el botón de registro está a un toque |
| **Campañas** | «¿Dónde estoy trabajando y qué se hace en cada actividad?» | Consultar fechas, lugares, pruebas y avance antes y durante la caravana |
| **Participantes** | «Busco a una persona para ver o corregir sus datos» | El padrón es el lugar de la corrección granular |
| **Seguimiento** | «¿Qué pasó con los casos que encontré?» | Cierra el ciclo y motiva; separado para no mezclar consulta con registro |

> [!note] Por qué no hay un botón flotante de «Registrar» en todas las pestañas
> El registro necesita un contexto (actividad). Desde Hoy usa el contexto vigente; desde una campaña usa esa actividad; desde una ficha agrega a esa persona. Un botón global abriría la pregunta «¿en qué actividad?» en el peor momento.

## Elementos persistentes

1. **Estado de envío** en la cabecera de Hoy y de Participantes: un ícono con texto corto, en un lugar fijo, que lleva a Envíos. Nunca es una ventana que interrumpe (RM-63). Ocupa siempre la misma altura, cambie lo que cambie (RT-70).
2. **Chip de contexto** en Hoy y en cada paso del registro: «CAM-026 · Día 2 · Huancané». En Hoy se toca para cambiarlo; en el registro solo informa.
3. **Acción principal abajo**, del ancho de la pantalla, siempre en el mismo lugar entre pasos (RM-90). Las secundarias van como texto encima o en la cabecera.

## Contexto de registro

Es la pieza que más tiempo ahorra: elimina la elección de campaña en cada registro.

```mermaid
flowchart TD
  A[Abrir Hoy] --> B{Actividades con registro<br/>cuyas fechas incluyen hoy}
  B -->|una| C[Se preselecciona]
  B -->|varias| D[Hoja: ¿Dónde estás registrando hoy?<br/>se recuerda hasta mañana]
  B -->|ninguna| E[Hoy muestra la próxima actividad<br/>y «Registrar en otra actividad»]
  C --> F[Registrar participante]
  D --> F
```

- Las actividades con `registroBeneficiarios = false` (charlas sin padrón) se ven en Campañas pero no se ofrecen como contexto.
- Se puede registrar en una actividad fuera de su fecha (por ejemplo, completar ayer por la noche), pero la app lo dice: «Esta actividad fue el 12/12».

## El día (lo que queda de la jornada)

- La jornada **ya no se abre ni se cierra a mano** y no bloquea nada.
- El primer registro del día crea un `WorkdayDto` en el teléfono; el contrato no cambia.
- **Resumen del día** (M-13) reemplaza al cierre: informa y, si hay pendientes de envío, dice dónde buscar señal. Los borradores no se descartan solos: quedan en Hoy hasta terminarlos o descartarlos (deja de aplicar D31).

## Reglas de edición

Toda la ficha es editable por sección, siempre. Solo el servidor bloquea, y la app explica por qué y qué hacer.

| Sección | Se puede editar | Bloqueo y mensaje |
|---|---|---|
| Documento | Mientras ningún hallazgo esté enviado a SEPA | «Ya se envió a SEPA. Para corregir el documento, avisa a la sede.» |
| Identidad (nombre, sexo, edad, seguro) | Siempre | — |
| Contacto y acompañante | Siempre | Si ya está en SEPA: se guarda aquí y se avisa «La sede actualizará el celular en SEPA» |
| Consentimiento | Siempre; cambiar quién firma o pasar a firmado **pide firmar de nuevo** | Si fue rechazado y luego acepta, se firma en el momento |
| Pruebas y resultados | Siempre en la app si la actividad tiene `resultados`; un resultado cargado por la sede se ve con su origen («Cargado por la sede · 18/12») | Un hallazgo ya enviado a SEPA no se puede cambiar a negativo: «Avisa a la sede para anular la derivación» |
| Encuesta | Siempre | — |
| Observación | Siempre | — |

**Conflictos.** Cada sección guarda la versión que se editó. Si al enviar otra persona ya cambió **esa misma sección**, la app muestra las dos versiones y el promotor elige; si cambió otra sección, se combinan sin preguntar (CM-04).

## Rótulos

| Concepto | Rótulo en la app | No usar |
|---|---|---|
| Persona atendida | Participante | Beneficiario, paciente (solo SEPA usa «paciente activo») |
| Registro de una persona en una actividad | Registro | Ficha (en la app «ficha» es la pantalla del participante) |
| Día y lugar de una campaña | Actividad | Jornada, evento |
| Prueba de tamizaje | Prueba | Examen, tamizaje |
| Resultado sospechoso o positivo | Hallazgo | Caso positivo |
| Tutor de un menor | Acompañante | Tutor, apoderado |
| Datos pendientes | «Le falta…» | Error, inválido |
