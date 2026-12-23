---
tags: [ux, movil, funcionalidades, alcance]
---

# 02 — Funcionalidades de la app

← [[00 - Índice de la definición UX móvil]]

Plano de **alcance**. Prioridad MoSCoW: **D**ebe, **De**bería, **P**odría. La columna *Cambio* compara con la app de noviembre: **Nueva**, **Cambia**, **Igual**, **Sale**. *Contrato* marca lo que exige cambiar `mobile-dtos.ts` o las rutas (ver [[06 - Cambios de modelo y contrato]]).

## Acceso y sesión

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-01 | Ingreso con correo, contraseña y OTP; el OTP dice a qué correo se envió y cuándo se puede reenviar | D | Igual | — | RM-02 |
| FM-02 | La sesión se renueva sola; **nunca** se pide OTP en campo | D | Cambia | CM-09 | RM-01, P44 |
| FM-03 | Cerrar sesión avisa cuántos registros faltan enviar y no los borra | D | Igual | — | RM-03 |

## Contexto de trabajo

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-10 | **Contexto de registro**: campaña y actividad de hoy preseleccionadas por fecha; si hay varias, se elige una vez y se recuerda | D | Nueva | CM-01 | RM-10, RM-11 |
| FM-11 | El **día** se crea solo con el primer registro (sin slider ni apertura manual) | D | Cambia | — | RM-10 |
| FM-12 | **Resumen del día**: registrados, no aceptaron, con hallazgo, incompletos y por enviar. Informa, no cierra nada | De | Cambia | — | RM-13 |
| FM-13 | **Listo para salir**: confirma que campañas, padrón, encuestas y consentimientos están descargados, con hora | De | Nueva | — | RM-04 |

## Campañas

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-20 | Lista de campañas publicadas: en curso primero, luego próximas | D | Cambia | CM-01 | — |
| FM-21 | Detalle de campaña con sus **actividades** (día, fechas, lugar, establecimiento) y qué se registra en cada una | D | Nueva | CM-01 | RM-11 |
| FM-22 | Avance por actividad: participantes registrados (por mí y por todos), con hallazgo | De | Nueva | CM-03 | RM-81 |
| FM-23 | Editar intervenciones de la campaña desde la app | — | **Sale** | — | D15 → QM-03 |

## Registro del participante

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-30 | Registro por pasos que **se arman según la actividad** (identidad, consentimiento, pruebas, encuesta, revisar) | D | Cambia | CM-01 | RM-20, RM-21 |
| FM-31 | **Documento primero**: tipo (DNI, CE, CPP) y número; si ya está en el padrón, se ofrece abrirlo o reutilizar sus datos | D | Nueva | CM-02, CM-03 | RM-72 |
| FM-32 | **Acompañante** obligatorio en menores de 18 o ficha infantil: nombre, parentesco y celular (que pasa a ser el de contacto) | D | Cambia | CM-02 | Decisión 14/12 |
| FM-33 | Confirmación del celular en grande y agrupado para leerlo en voz alta | D | Nueva | — | RM-24 |
| FM-34 | Consentimiento: texto simple primero, legal a un toque, firma amplia con «Borrar», y **No acepta** que cierra con respeto | D | Igual | — | RM-40 a RM-44 |
| FM-35 | **Resultado por prueba**, opcional: Negativo, Sospechoso, Positivo o Pendiente (por defecto) | D | Cambia | CM-02 | RM-28, decisión 14/12 |
| FM-36 | Aviso al marcar un hallazgo: «La sede revisará el caso para derivarlo a SEPA» | D | Cambia | — | RM-29 |
| FM-37 | Encuesta de una pregunta por pantalla; avanza sola en respuesta única | De | Cambia | — | RM-50, RM-51 |
| FM-38 | **Guardar incompleto**: basta documento y nombre; lo que falta queda como «Le falta…» | D | Nueva | — | RM-26, meta «nunca bloquear» |
| FM-39 | Revisar y guardar en una pantalla; cada fila se edita con un toque. Luego, **Registrar a otra persona** | D | Igual | — | RM-30, RM-31 |
| FM-40 | Borrador automático: un registro interrumpido se retoma desde Hoy | D | Igual | — | RM-26 |

## Participantes

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-50 | **Padrón** de las campañas publicadas en el teléfono, cifrado y sin conexión | D | Nueva | CM-03 | Decisión 14/12 |
| FM-51 | Buscar por documento o nombre; filtros: mis registros, de hoy, le faltan datos, con hallazgo | D | Nueva | CM-03 | RM-71 |
| FM-52 | **Ficha del participante** por secciones, con estado de envío, estado SEPA y quién registró o editó | D | Nueva | CM-03, CM-05 | RM-60, RM-80 |
| FM-53 | **Editar una sección** en una hoja propia, en cualquier momento; se reenvía solo esa sección | D | Nueva | CM-04 | RM-70 |
| FM-54 | Agregar a la misma persona en otra actividad (vuelve otro día de la caravana) | De | Nueva | CM-02 | E2 |
| FM-55 | Observación por texto o audio con transcripción, desde la ficha | De | Cambia | — | D14 |

## Seguimiento

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-60 | **Seguimiento** de los casos con hallazgo que registré: etapa por hallazgo (en revisión, enviado, contactado, paciente activo, no enrolado con motivo) | De | Cambia | CM-05 | RM-80 |
| FM-61 | Señal «No lo pudieron contactar» con atajo a corregir el contacto | P | Nueva | CM-05 | E6 |
| FM-62 | «Validar y enviar» a SEPA desde la app | — | **Sale** | CM-08 | D18 → decisión 14/12 |

## Envío y sincronización

| ID | Funcionalidad | Prioridad | Cambio | Contrato | Requerimientos |
|---|---|---|---|---|---|
| FM-70 | **Estado de envío** siempre visible y discreto: «Todo enviado · 14:32», «Sin conexión · 12 por enviar», «2 con problemas» | D | Cambia | — | RM-60, RM-63, RM-64 |
| FM-71 | Pantalla **Envíos**: pendientes y fallidos con el motivo en lenguaje simple y Reintentar | D | Cambia | — | RM-61 |
| FM-72 | Envío automático en segundo plano al haber red; agrupa para ahorrar datos y batería | D | Igual | — | RM-62, RM-67 |
| FM-73 | «Enviado» solo cuando el servidor confirmó el registro y su firma | D | Igual | — | RM-65 |
| FM-74 | Aviso si hay registros sin enviar por más de 24 h | De | Nueva | — | RM-66 |
| FM-75 | Conflictos por sección: si otra persona cambió la misma sección, se avisa y se elige cuál queda | De | Nueva | CM-04 | QM-04 |

**Total:** 35 funcionalidades que quedan, más 2 que salen.

## Fuera de alcance

- Señales de alarma de la ficha infantil (D23, post-MVP).
- Autocompletar por RENIEC (RM-73): requiere convenio y conexión.
- Audio del consentimiento en quechua o aimara (RM-45): sin contenido todavía.
- Tableta compartida entre promotores (RM-93): no aplica con teléfono personal.
