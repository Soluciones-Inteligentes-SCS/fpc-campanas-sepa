---
tags: [ux, requerimientos, glosario, estados, microcopy]
---

# 02 — Glosario y vocabulario de interfaz

← [[00 - Índice de requerimientos UX-UI]]

> [!important] Este glosario es un requerimiento
> Aplica **PR-04** (un concepto, un nombre). Toda etiqueta de la web, la app, las exportaciones a Excel, los mensajes de error y el manual de usuario usa estos términos. Un término nuevo entra aquí antes de entrar a la interfaz. Los nombres técnicos (columnas, enums) no cambian: el cambio es solo de lo que ve la persona.
> **Participante** quedó confirmado por el equipo (DEC-10).

## Conceptos

| Concepto | Término en la interfaz | No usar | Definición | Nombre técnico |
|---|---|---|---|---|
| Persona atendida en una campaña | **Participante** | beneficiario, paciente, persona, ficha | Quien fue registrado en al menos una campaña | `registros_beneficiarios`, `RecordDto` |
| Persona dentro del programa | **Paciente activo en SEPA** | enrolado (como sustantivo), beneficiario SEPA | Participante que SEPA enroló como paciente activo | `sepa_status = ENROLLED` |
| Participante enviado a SEPA | **Prospecto** (solo en contexto SEPA) | caso, lead, referido | Nombre que usa SEPA para quien recibe desde Campañas y todavía no enrola | Sistema SEPA |
| Sistema del programa | **SEPA** | call center, programa (solo) | Sistema independiente que contacta y enrola a los prospectos | API SEPA |
| Lo que se captura de un participante en una campaña | **Registro** | ficha, atención | Un participante puede tener varios registros (uno por campaña) | `RecordDto` |
| Formato del registro | **Tipo de ficha**: Adulto, Pediátrica, Sensibilización | form, formato | Lo decide el sistema a partir de las pruebas de la campaña | `FormType` |
| Lista de participantes | **Participantes** | padrón, beneficiarios registrados | La lista completa, con filtros | — |
| Jornada preventiva | **Campaña** | evento, actividad (para la campaña entera) | Tiene tipo, financiador, lugar, fechas y pruebas | `campanas`, `CampaignDto` |
| Campaña de varios días y lugares | **Caravana** | — | Tipo de campaña dividido en días | tipo «Caravanas» |
| Cada día de una caravana | **Día de caravana** («Día 2 · Charla comunitaria») | actividad diaria, actividad | Tiene su propio lugar, fechas y pruebas | `campana_actividades` |
| Turno de trabajo de un promotor en su teléfono | **Jornada** | sesión, workday | Se abre y se cierra en la app; agrupa los registros de ese turno | `WorkdayDto` |
| Qué se hace en la campaña | **Intervención**: Tamizaje, Sensibilización | — | Una campaña puede tener ambas | `InterventionType` |
| Línea preventiva | **Tipo de cáncer**: Mama, Cuello uterino, Próstata, Colon, Piel, Infantil | tamizaje (como categoría), línea | Agrupa pruebas | `CancerTypeDto`, `cat_tipos_tamizaje` |
| Examen específico | **Prueba**: PAP, Prueba VPH, IVAA, Mamografía… | examen, tamizaje | Lo que se le hace al participante | `ExamDto` |
| Cuestionario de sensibilización | **Encuesta** | cuestionario, formulario | Preguntas de respuesta única o múltiple | `SurveyDto` |
| Fondo que paga la campaña | **Financiador** (con el CECO entre paréntesis: «MSD (802)») | vínculo financiero, CECO solo | Centro de costo y proyecto | `CostCenterDto` |
| Lugar | **Región, Provincia, Distrito, Centro poblado** | departamento | Jerarquía territorial | `region`, `province`… |
| Centro de salud | **Establecimiento de salud** | EESS, IPRESS, centro de salud referente | Uno de los 16 623 del catálogo | `cat_centros_salud` |
| Autorización firmada | **Consentimiento** | — | Firmado por el participante o por su tutor | `ConsentStatusType` |
| Quien firma por un menor | **Tutor** | apoderado, responsable | Adulto que firma por el participante menor | `SignerRoleType = GUARDIAN` |
| Envío del participante al programa | **Derivación a SEPA** / verbo **derivar** | enviar a SEPA, referir, marcar enrolado | Crea el prospecto en SEPA por la API, con el detalle de la campaña | `sepa_status = SENT` |
| Quien produce el resultado | **Establecimiento** (o **médico del establecimiento** si importa la persona) | laboratorio, posta | Envía los resultados de las pruebas a la FPC | — |
| Archivo para devolver resultados | **Plantilla de resultados** | formato, Excel de resultados | Excel estándar con los participantes de la campaña ya listados | — |
| Usuario de campo | **Promotor** | encuestador, brigadista | Rol `PROMOTER` | `UserDto.role` |

## Estados y sus etiquetas

Un estado se muestra siempre con **ícono + texto** y nunca solo con color (RT-32). La columna "Tono" refiere a la paleta semántica de [[06 - Requerimientos del sistema de diseño#Roles del color]].

### Consentimiento

| Valor técnico | Etiqueta | Tono |
|---|---|---|
| `PENDING` | Consentimiento pendiente | Advertencia |
| `SIGNED` | Consentimiento firmado | Neutro |
| `REFUSED` | No aceptó participar | Neutro |

> [!note] "No aceptó participar" va en tono neutro, no en error: rechazar es un derecho de la persona, no una falla.

### Resultado de pruebas

El modelo no tiene un valor "pendiente". Se **deriva** con una regla única para la web y la app (RT-04):

| Condición | Etiqueta | Tono |
|---|---|---|
| Ficha de sensibilización | Sin prueba (sensibilización) | Neutro |
| `testTaken = false` | Sin prueba | Neutro |
| `testTaken = true` y `screeningResult = null` | **Resultado pendiente** | Advertencia |
| `NEGATIVE` | Negativo | Neutro |
| `SUSPECTED` | Sospechoso | Alerta |
| `POSITIVE` | Positivo | Crítico |

### Derivación SEPA

Desde que SEPA es un sistema propio (DEC-06), los estados posteriores a la derivación **los decide SEPA** y llegan por la API. En Campañas son de solo lectura. La base de datos hoy tiene cinco valores (`sepa_status`) y no tiene intentos ni motivo (BD-07).

| Estado | Etiqueta | Quién lo cambia | Tono |
|---|---|---|---|
| Resultado negativo, sin prueba o sensibilización | No aplica | Campañas (regla) | Neutro |
| Resultado sospechoso o positivo, sin derivar | **Por derivar** | Campañas (regla) | Advertencia |
| Derivación enviada, sin confirmación | Enviando a SEPA… | Integración | Información |
| La API rechazó o no respondió | **No se pudo derivar** · motivo · Reintentar | Integración | Alerta |
| SEPA confirmó el prospecto | **Prospecto en SEPA** | SEPA | Información |
| SEPA registró intentos de contacto | **En contacto** · n intentos | SEPA | Información |
| SEPA enroló al participante | **Paciente activo en SEPA** · fecha | SEPA | Éxito |
| SEPA cerró sin enrolar | **No enrolado** · motivo (rechazó, no contactable, datos erróneos…) | SEPA | Neutro |

> [!note] Equivalencia con la app
> La app recibe solo `SENT`, `ENROLLED` y `REJECTED`. *Prospecto en SEPA* y *En contacto* llegan a la app como `SENT`. No hace falta cambiar el contrato.

> [!warning] Dato a corregir
> La columna `sepa_status` tiene `DEFAULT 'PENDING_SEND'` en `database/schema.sql`. Un registro negativo que entre sin valor explícito quedaría "Por derivar" e inflaría la bandeja y el embudo. Ver **BD-05** en [[07 - Trazabilidad, priorización y validación#Brechas de datos y de contrato]].

### Recepción de resultados

| Condición | Etiqueta | Tono |
|---|---|---|
| Prueba tomada, sin resultado, menos de N días | Resultado pendiente | Advertencia |
| Prueba tomada, sin resultado, N días o más (plazo a definir con la FPC) | **Resultado atrasado** · n días | Alerta |
| Resultado recibido por plantilla | Resultado recibido · importado el dd/mm | Neutro |
| Resultado ingresado a mano en sede | Resultado recibido · ingresado por [usuario] | Neutro |

### Envío desde la app

Lenguaje sin jerga técnica: nunca *sync*, *pull*, *push*, *token* ni *servidor*.

| Estado interno | Etiqueta en la app | Tono |
|---|---|---|
| Guardado local, sin intentar | Guardado en el teléfono | Neutro |
| En cola, sin conexión | Por enviar · se enviará cuando haya señal | Información |
| Enviando | Enviando… | Información |
| Confirmado por el servidor | Enviado | Éxito |
| Error o conflicto | No se pudo enviar · Reintentar | Alerta |

### Origen del registro

Ya existe en la base de datos (`origen`) y hoy no se muestra (heurística N1).

| Valor técnico | Etiqueta |
|---|---|
| `APP_MOVIL` | Registrado en campo |
| `WEB_MANUAL` | Registrado en sede |
| `IMPORTACION_EXCEL` | Importado de archivo |

### Campaña

La base de datos solo tiene `ACTIVA` y `CERRADA`. El estado visible se deriva de las fechas:

| Condición | Etiqueta |
|---|---|
| `ACTIVA` y hoy < fecha de inicio | Próxima |
| `ACTIVA` y hoy entre inicio y fin | En curso |
| `ACTIVA` y hoy > fecha de fin | Por cerrar |
| `CERRADA` | Cerrada |
| `visible_app = false` | (marca adicional) No publicada en la app |

## Reemplazo de los filtros actuales del padrón

Los filtros compuestos actuales no corresponden uno a uno con los estados (N4). Se reemplazan por **filtros independientes por dimensión** (RW-51):

| Filtro actual | Se reemplaza por |
|---|---|
| Sospechoso o positivo | Resultado = Sospechoso + Positivo |
| Requieren contacto | *Se elimina.* Ambiguo: puede significar `followUp = true` o "Por derivar". Si la FPC le da un significado propio (Q-11), se define aquí |
| Por enviar a SEPA | Derivación = Por derivar |
| Enviado a SEPA | Derivación = Prospecto en SEPA + En contacto |
| Enrolados SEPA | Derivación = Paciente activo en SEPA |
| *(no existe)* | Resultado = Resultado pendiente + Resultado atrasado |
| *(no existe)* | Derivación = No enrolado |
| *(no existe)* | Derivación = No se pudo derivar |
| *(no existe)* | Origen = Registrado en campo / en sede / Importado |

## Reglas de redacción

- **Español peruano llano.** Frases cortas, voz activa, verbos al inicio de los botones: «Derivar 12 participantes», no «Enviar seleccionados».
- **Botones que dicen qué pasa:** el verbo y, si es masivo, la cantidad. Nada de «Aceptar» u «OK» en acciones con consecuencias.
- **Fuente de los datos:** cuando una cifra o un estado viene de SEPA, se dice («Según SEPA, actualizado el dd/mm hh:mm»). La persona debe saber a qué sistema preguntar si algo no cuadra.
- **Tratamiento:** *usted* en el texto que se lee al participante (consentimiento, mensajes impresos). En la interfaz del promotor y del coordinador, imperativos neutros («Guardar», «Reintentar»).
- **Errores:** qué pasó y qué hacer, junto al campo. «El teléfono debe tener 9 dígitos y empezar con 9», no «Formato inválido».
- **Números y fechas** con formato `es-PE` (`Intl.NumberFormat('es-PE')`, `Intl.DateTimeFormat('es-PE')`): fechas `dd/mm/aaaa`, horas de 24 h, cantidades con separador de miles. El mismo formato en la web, la app y las exportaciones.
- **Ayuda a demanda:** la explicación de un indicador o de una etapa va en un control "¿Qué es esto?", no como texto permanente (N8).
