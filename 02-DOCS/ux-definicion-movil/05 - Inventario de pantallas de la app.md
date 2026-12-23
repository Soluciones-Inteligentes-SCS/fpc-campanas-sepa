---
tags: [ux, movil, pantallas, contenido, wireframe]
---

# 05 — Inventario de pantallas de la app

← [[00 - Índice de la definición UX móvil]]

Plano de **esqueleto**. Cada ficha parte de la **intención**: lo que el promotor quiere lograr al llegar, dicho en su voz. Si una pieza de contenido no sirve a esa intención, no va.

**Cómo leer cada ficha**
- **Intención:** la frase del promotor. Es el criterio para decidir qué entra.
- **Contenido por prioridad:** 1 es lo primero y lo más grande, a 360 dp de ancho.
- **Acción principal:** una sola, abajo y a todo el ancho (RM-90). Las secundarias, con menos peso.
- **Estados:** vacío, cargando, sin conexión, error, bloqueado. Con esqueletos del tamaño final (RT-70).

## Resumen

| ID | Pantalla | Intención | Tipo |
|---|---|---|---|
| M-01 | Ingreso | «Quiero entrar» | Pantalla |
| M-02 | Código | «Quiero confirmar que soy yo» | Pantalla |
| M-10 | Hoy | «Quiero registrar a la siguiente persona» | Pestaña |
| M-11 | Elegir actividad | «¿Dónde estoy registrando?» | Hoja |
| M-13 | Resumen del día | «¿Cómo me fue y ya se envió todo?» | Pantalla |
| M-20 | Campañas | «¿En qué campañas trabajo?» | Pestaña |
| M-21 | Campaña | «¿Qué se hace en cada actividad y cómo vamos?» | Pantalla |
| M-30 | Participantes | «Busco a una persona» | Pestaña |
| M-31 | Ficha del participante | «Quiero ver todo de esta persona y corregir algo» | Pantalla |
| M-32 | Editar sección | «Quiero corregir solo esto» | Hoja completa |
| M-40 | Seguimiento | «¿Qué pasó con mis casos?» | Pestaña |
| M-50 | Documento | «¿Ya está registrada?» | Paso |
| M-51 | Identidad y contacto | «Anotar quién es y cómo ubicarla» | Paso |
| M-52 | Consentimiento | «Que ella decida, informada» | Paso |
| M-53 | Pruebas | «Anotar qué se hizo y lo que ya se sabe» | Paso |
| M-54 | Encuesta | «Hacer las preguntas sin perderme» | Paso |
| M-55 | Revisar y guardar | «Confirmar que está bien antes de soltarla» | Paso |
| M-56 | Registro cerrado | «Ya está, no quiso» | Paso final |
| M-57 | Guardado | «Listo, la siguiente» | Paso final |
| M-60 | Envíos | «¿Qué falta enviar y por qué?» | Pantalla |
| M-70 | Cuenta | «Mi sesión y mi teléfono» | Pantalla |
| M-71 | Listo para salir | «¿Puedo irme a zona sin señal?» | Pantalla |

---

## M-01 · Ingreso

**Intención:** «Quiero entrar.» Ocurre una vez; después la sesión se renueva sola (FM-02).

**Contenido:** 1. logo y «Campañas FPC»; 2. correo (teclado de correo) y contraseña (con mostrar); 3. mensaje de error en una línea reservada.
**Acción principal:** **Continuar**.
**Estados:** sin conexión: «Necesitas conexión para entrar por primera vez». Credenciales: «El correo o la contraseña no coinciden».

## M-02 · Código

**Intención:** «Quiero confirmar que soy yo.»

**Contenido:** 1. «Enviamos un código a j***@fpc.pe»; 2. seis casillas con autocompletado y pegado; 3. «Reenviar en 0:28» → **Reenviar código**; 4. «¿No llega? Revisa spam o pide ayuda a tu coordinador».
**Acción principal:** **Entrar** (se activa al completar 6 dígitos; con autocompletado entra solo).
**Secundaria:** Cambiar correo.

---

## M-10 · Hoy

**Intención:** «Quiero registrar a la siguiente persona.» Todo lo demás es secundario.

**Contenido por prioridad**
1. **Chip de contexto**: «Prevención Integral 2026 · Día 2 · Huancané» con «Cambiar».
2. **Registrar participante**: botón principal grande, abajo (zona del pulgar).
3. **Contador del día**: «Hoy: 23 registrados · 2 con hallazgo». Se actualiza sin mover nada.
4. **Por terminar**: borradores («Rosa Q. · quedó en Pruebas · hace 5 min») y registros con datos faltantes («1 con datos faltantes»). Cada uno se abre con un toque. Si no hay, el bloque no aparece y su lugar no se reserva (no está arriba de nada que salte).
5. Enlace **Resumen del día**.

**Cabecera:** estado de envío (fijo) y avatar (Cuenta).
**Estados**
- **Sin actividad hoy:** «No hay actividades programadas para hoy. Próxima: Día 3 · Moho, 16/12» y **Registrar en otra actividad** (abre M-11).
- **Primera vez sin datos:** «Descarga las campañas para empezar» (requiere conexión) — es la única vez que la app pide red para registrar.
- **Actividad sin registro** (charla): no se ofrece como contexto.

## M-11 · Elegir actividad (hoja)

**Intención:** «¿Dónde estoy registrando?» Se responde una vez al día.

**Contenido:** 1. actividades de hoy, cada una como tarjeta grande: campaña, «Día 2 · Huancané», establecimiento, y qué incluye («PAP, IVAA · encuesta · firma»); 2. «Otras fechas» plegado, con las de los últimos 7 días y los próximos 7.
**Acción:** tocar una tarjeta la elige y cierra la hoja.

## M-13 · Resumen del día

**Intención:** «¿Cómo me fue y ya se envió todo?»

**Contenido:** 1. estado de envío en grande: «Todo enviado · 19:42» o «34 por enviar · se enviarán solos cuando tengas señal»; 2. cifras: registrados, no aceptaron, con hallazgo, con datos faltantes; 3. lista corta de lo que requiere acción (faltantes, fallidos), cada uno con atajo; 4. selector de día (hoy, ayer…).
**Acción principal:** si hay pendientes con red, **Enviar ahora**; si no, ninguna.
**Nota:** no cierra nada, no descarta borradores.

---

## M-20 · Campañas

**Intención:** «¿En qué campañas trabajo?»

**Contenido por prioridad**
1. **En curso**: tarjetas con nombre, tipo, fechas, región, «Hoy: Día 2 · Huancané» si aplica, y avance «128 participantes · 41 tuyos».
2. **Próximas**: nombre, fecha de inicio, lugar.
3. «Actualizado hace 2 h» (frescura de la descarga).

**Acción:** tocar una tarjeta abre M-21. No hay acción principal.
**Estados:** vacío: «No hay campañas publicadas para la app. Tu coordinador las publica desde el portal».

## M-21 · Campaña

**Intención:** «¿Qué se hace en cada actividad y cómo vamos?»

**Contenido por prioridad**
1. Cabecera: nombre, tipo, financiador (CECO), fechas.
2. **Actividades** en línea de tiempo vertical: día, fechas, lugar (distrito, centro poblado), establecimiento, y qué se registra: pruebas (con el color de su tipo de cáncer **y** el texto), encuestas, «Pide firma», «Resultados en campo» o «Resultados los carga la sede». La de hoy, resaltada.
3. Avance por actividad: registrados (tuyos / todos), con hallazgo.
4. Encuestas y consentimiento, plegados, para leerlos antes de salir.

**Acción por actividad:** **Registrar aquí** (fija el contexto y abre M-50).
**Estado:** actividad sin registro: «Charla sin registro de participantes».

---

## M-30 · Participantes

**Intención:** «Busco a una persona.»

**Contenido por prioridad**
1. **Búsqueda** arriba, siempre visible: documento o nombre, sin tildes ni mayúsculas, sin conexión.
2. **Filtros** como pastillas en una fila con desplazamiento: Todos · Míos · Hoy · Le faltan datos · Resultado pendiente · Con hallazgo. Y un selector de campaña (por defecto, la del contexto).
3. **Lista**: nombre, documento, edad; «Día 2 · Huancané · por Ana R.»; marcas a la derecha: hallazgo, «Le falta celular», estado de envío solo si no está enviado.

**Acción:** tocar abre M-31. No hay acción principal: registrar empieza desde Hoy o desde una campaña.
**Estados:** sin resultados con documento completo: «No hay nadie con DNI 41234567 en esta campaña» y **Registrar a esta persona** (abre M-51 con el documento ya puesto). Padrón desactualizado: «Padrón actualizado hace 3 días» en la cabecera.

## M-31 · Ficha del participante

**Intención:** «Quiero ver todo de esta persona y corregir algo.»

**Contenido por prioridad**
1. **Cabecera**: nombre, documento, edad, sexo; campaña y actividad; «Registrado por Ana R. · 13/12 10:42».
2. **Le falta…** (solo si falta algo): «Le falta: celular, firma» con un atajo por cada uno. Indica también lo que falta **para SEPA** si hay un hallazgo.
3. **SEPA** (solo si hay hallazgo): un renglón por prueba con hallazgo y su etapa.
4. **Secciones**, cada una como tarjeta con su resumen en una o dos líneas y **Editar**:
   - Identidad: nombre, sexo, edad, seguro.
   - Contacto: celular (agrupado), contacto adicional.
   - Acompañante (solo menores).
   - Consentimiento: estado, quién firmó, versión, miniatura de la firma (solo la del propio teléfono).
   - Pruebas y resultados: una fila por prueba con su resultado u origen.
   - Encuesta: «8 de 8 respondidas».
   - Observación: texto, audio y transcripción.
5. **Otras actividades** de la misma persona (mismo documento), con atajo.
6. Estado de envío del registro y «Editado por Luis M. · hace 2 h» si aplica.

**Acciones:** **Editar** en cada sección; secundaria en la cabecera: **Registrar en otra actividad**.
**Bloqueos:** la sección bloqueada muestra un candado y la razón en una línea, con qué hacer (ver [[03 - Arquitectura y navegación de la app#Reglas de edición|reglas de edición]]).

## M-32 · Editar sección (hoja completa)

**Intención:** «Quiero corregir solo esto.»

**Contenido:** 1. título de la sección y nombre del participante; 2. solo los campos de esa sección, precargados, con los mismos controles que el registro; 3. si es Consentimiento y cambia quién firma: la firma nueva.
**Acción principal:** **Guardar** (activa solo si algo cambió). **Secundaria:** Cancelar (si hay cambios, «¿Descartar los cambios?»).
**Después de guardar:** vuelve a la ficha, con la sección resaltada un instante y «Guardado · se enviará» en el estado de envío.
**Conflicto (FM-75):** «Luis M. cambió el celular a 987 111 222 hace 1 h. ¿Cuál queda?» con las dos opciones como tarjetas.

---

## M-40 · Seguimiento

**Intención:** «¿Qué pasó con mis casos?» Es de solo lectura.

**Contenido por prioridad**
1. **Etapas** como pastillas con su cantidad, que filtran: En revisión en la sede · Enviado a SEPA · Contactado · Paciente activo · No enrolado.
2. **Lista** de mis participantes con hallazgo: nombre, prueba y resultado («IVAA · Sospechoso»), etapa con fecha («Contactado · 16/12»). Si tiene varios hallazgos, uno por renglón dentro de la tarjeta.
3. Alerta suave en la tarjeta: «No la pudieron contactar · 3 intentos» → **Revisar celular**.
4. «Actualizado con SEPA hace 20 min».

**Acción:** tocar abre M-31. No hay acción sobre SEPA.
**Estados:** vacío: «Aún no tienes casos con hallazgo. Aquí verás cómo avanzan en SEPA.» Interruptor «Ver toda la campaña» para incluir los de otros promotores.

| Etapa en la app | Viene de |
|---|---|
| En revisión en la sede | Hallazgo guardado, la sede aún no confirma (`READY`, `PENDING_REVIEW`) |
| Enviado a SEPA | `QUEUED`, `SENDING`, `ACCEPTED`, SEPA `RECEIVED` |
| Contactado | SEPA `IN_CONTACT` o `firstContactAt` con fecha |
| Paciente activo | SEPA `ENROLLED`, `ALREADY_ENROLLED` |
| No enrolado | SEPA `NOT_ENROLLED` o `CANCELLED`, con el motivo de cierre (`closureReason`) en palabras simples |

«No la pudieron contactar» aparece con `contactAttempts > 0` y sin `firstContactAt`, o con el motivo `UNREACHABLE`.

---

## Registro (M-50 a M-57)

Reglas comunes: pantalla completa sin barra inferior; arriba el chip de contexto, «Paso 2 de 4» y **Salir** (guarda como borrador sin preguntar); abajo la acción principal fija. **Atrás** nunca pierde datos. Los pasos que no aplican no existen, y el contador refleja solo los que sí.

## M-50 · Documento

**Intención:** «¿Ya está registrada?»

**Contenido:** 1. tipo de documento: control segmentado DNI · CE · CPP (DNI por defecto); 2. número, con teclado numérico y la longitud esperada («8 dígitos»); 3. resultado de la búsqueda en el padrón, en un espacio reservado debajo (ver FL-03).
**Acción principal:** **Continuar** (con DNI de 8 dígitos sin coincidencias avanza solo).
**Sin documento:** no se admite (decisión de Campañas, 14/12); el texto lo explica.

## M-51 · Identidad y contacto

**Intención:** «Anotar quién es y cómo ubicarla.»

**Contenido por prioridad:** 1. nombre completo; 2. sexo (dos botones) y edad (numérico) en una fila; 3. celular (numérico, agrupado al escribir: 987 654 321); 4. seguro: SIS · EsSalud · Otro (no en sensibilización); 5. **Acompañante** si es menor o ficha infantil: nombre, parentesco, celular; 6. contacto adicional plegado («Agregar otro contacto»), sugerido si no tiene celular; 7. peso y talla en ficha infantil, plegados (QM-05).
**Acción principal:** **Continuar**. Antes de seguir, si hay celular: confirmación en grande «Léelo en voz alta: 987 654 321» con **Es correcto** y **Corregir** (FM-33).
**Validación:** al salir de cada campo, en línea reservada. Un campo vacío no bloquea: queda «Falta» (FM-38). Un valor mal formado sí se marca («El celular tiene 9 dígitos y empieza con 9»).

## M-52 · Consentimiento

**Intención:** «Que ella decida, informada.» Solo si la actividad pide consentimiento.

**Contenido:** 1. «Entrega el teléfono a María» (o «a la madre de Lucía»); 2. **En palabras simples**, letra grande, para leer en voz alta; 3. «Ver texto completo» (legal, con nombre y documento ya puestos); 4. recuadro de firma amplio con **Borrar**; 5. quién firma, con su nombre.
**Acción principal:** **Acepto y firmo** (activa al haber firma). **Secundaria:** **No acepta** (FL-07).
**Guardado:** plantilla y versión se guardan solas (RM-44).

## M-53 · Pruebas

**Intención:** «Anotar qué se hizo y lo que ya se sabe.» Solo si la actividad tiene pruebas.

**Contenido:** 1. pruebas de la actividad agrupadas por tipo de cáncer (color **y** texto), cada una como fila con marca grande; si hay una sola, viene marcada; 2. al marcar una prueba (y si la actividad admite resultados), aparece **en su fila** un control segmentado: Pendiente · Negativo · Sospechoso · Positivo, con Pendiente elegido; 3. al elegir Sospechoso o Positivo, una línea debajo: «Es un hallazgo. La sede revisará el caso para derivarlo a SEPA»; 4. pruebas de texto libre de la campaña (`freeTextScreenings`) como nota.
**Acción principal:** **Continuar**. Sin ninguna prueba marcada se pregunta una vez: «¿No se tomó ninguna prueba?» → **Ninguna** registra `testTaken = false`.
**Reserva de espacio:** el control de resultado ocupa su alto desde el inicio en las filas marcadas; la fila no marcada no lo muestra, pero al marcarla la expansión es animada y empuja solo lo que está debajo de esa fila (sin saltos arriba).

## M-54 · Encuesta

**Intención:** «Hacer las preguntas sin perderme.» Solo si la actividad tiene encuestas.

**Contenido:** 1. «Pregunta 3 de 8» y barra fina; 2. la pregunta en letra grande; 3. «Elige una» o «Puedes elegir varias»; 4. opciones como botones grandes a todo el ancho.
**Acción:** en respuesta única, tocar avanza (con 300 ms para ver la marca); en múltiple, **Siguiente**. **Saltar pregunta** como secundaria (queda «Falta»).

## M-55 · Revisar y guardar

**Intención:** «Confirmar que está bien antes de soltarla.»

**Contenido:** 1. **Le falta…** si aplica, en ámbar, con **Completar ahora**; 2. resumen en filas: nombre y documento, celular (agrupado), acompañante, consentimiento con miniatura, pruebas con resultado, encuesta «8 de 8»; cada fila se toca para editar ese dato y volver aquí; 3. **Agregar observación** (texto o audio), opcional.
**Acción principal:** **Guardar** (o **Guardar así** si falta algo).

## M-56 · Registro cerrado

**Intención:** «Ya está, no quiso.»
**Contenido:** «Registramos que María no aceptó participar. Gracias por preguntarle.» **Acción principal:** **Registrar a otra persona**. Secundaria: Ir a Hoy.

## M-57 · Guardado

**Intención:** «Listo, la siguiente.»
**Contenido:** 1. «María Q. quedó registrada»; 2. estado: «Enviado» o «Guardado en el teléfono · se enviará solo»; 3. si tiene hallazgo: «La sede revisará su caso».
**Acción principal:** **Registrar a otra persona** (mismo contexto). Secundarias: Ver ficha · Ir a Hoy.
**Comportamiento:** sin animaciones largas; la acción principal está en el mismo lugar que el «Guardar» anterior, para encadenar con el pulgar.

---

## M-60 · Envíos

**Intención:** «¿Qué falta enviar y por qué?»

**Contenido:** 1. estado general en grande, con hora del último envío correcto; 2. **Con problemas**: cada uno con nombre, motivo en lenguaje simple y qué hacer («Abrir ficha», «Reintentar»); 3. **Por enviar**: cantidad y lista plegada; 4. «Si no tienes señal en 24 h, avisa a tu coordinador» cuando aplique (FM-74).
**Acción principal:** **Enviar ahora** (con red) / sin acción sin red: «Se enviarán solos cuando tengas señal».

## M-70 · Cuenta

**Intención:** «Mi sesión y mi teléfono.»
**Contenido:** nombre y correo; última descarga de campañas y padrón; espacio usado; **Listo para salir**; versión de la app; **Cerrar sesión** (con aviso de pendientes, FM-03).

## M-71 · Listo para salir

**Intención:** «¿Puedo irme a zona sin señal?»
**Contenido:** lista de verificación con marca: campañas (4), actividades de los próximos 7 días, padrón (1 240 participantes), encuestas, consentimientos vigentes, nada pendiente de envío; cada una con hora de descarga.
**Acción principal:** **Actualizar todo** (con red).
