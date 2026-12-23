---
tags: [ux, movil, flujos, tareas, guiones]
---

# 04 — Flujos de tarea de la app

← [[00 - Índice de la definición UX móvil]]

Cada flujo es también un **guion de prueba** del low-fi: se le da la consigna al promotor y se mide tiempo, toques y errores. Los toques son el objetivo del diseño y se ajustan después de medir la línea base (RM-94).

## FL-01 · Registrar a una adulta con prueba (camino principal)

**Consigna:** «Registra a María, 45 años, DNI 41234567, celular 987 654 321; acepta, se toma PAP e IVAA; el IVAA sale negativo.»

| Paso | Pantalla | Qué hace | Toques |
|---|---|---|---|
| 1 | M-10 Hoy | **Registrar participante** (contexto ya elegido) | 1 |
| 2 | M-50 Documento | DNI ya elegido; escribe 8 dígitos; avanza solo al completarlos si no hay coincidencia | 0 + teclado |
| 3 | M-51 Identidad y contacto | Nombre, sexo (2 botones), edad, celular, seguro (3 botones) | 3 + teclado |
| 4 | M-51 confirmación | Lee el celular en voz alta: «987 654 321» → **Es correcto** | 1 |
| 5 | M-52 Consentimiento | Entrega el teléfono; firma; **Acepto y firmo** | 1 + firma |
| 6 | M-53 Pruebas | Marca PAP e IVAA; en IVAA, Negativo; PAP queda Pendiente | 3 |
| 7 | M-54 Encuesta | 4 preguntas de respuesta única, avanzan solas | 4 |
| 8 | M-55 Revisar | **Guardar** | 1 |
| 9 | M-57 Guardado | **Registrar a otra persona** | 1 |

**Objetivo inicial:** ≤ 15 toques fuera del teclado y la firma. La app de noviembre necesita elegir campaña, abrir la fila de consentimiento, pasar por Observación y Enrolamiento aunque estén vacíos.

## FL-02 · La fila no espera: guardar incompleto

**Consigna:** «La señora no recuerda su celular y su hija llega en 10 minutos.»

1. En M-51 deja el celular vacío y toca **Continuar**. No hay error: la fila queda marcada «Falta».
2. Sigue con consentimiento, pruebas y encuesta.
3. En M-55 ve «Le falta: celular» arriba, en ámbar, con **Completar ahora** y **Guardar así**.
4. Guarda. En Hoy aparece «1 registro con datos faltantes».
5. Cuando llega la hija: Hoy → toca el aviso → ficha → Contacto → escribe el número → **Guardar**.

**Mínimo para guardar:** documento y nombre. Sin ellos la persona no se puede identificar y el registro no sirve a nadie.

## FL-03 · La persona ya está en el padrón

**Consigna:** «Rosa fue atendida ayer en el Día 1; hoy vuelve para la mamografía del Día 2.»

```mermaid
flowchart TD
  A[M-50: escribe el DNI] --> B{¿Está en el padrón?}
  B -->|No| C[Sigue a Identidad, vacío]
  B -->|Sí, en esta actividad| D[«Ya registraste a Rosa hoy»<br/>Abrir su ficha]
  B -->|Sí, en otra actividad o campaña| E[«Rosa Q., 52 años, registrada el 13/12 en Día 1»<br/>Registrar en Día 2 con sus datos]
  E --> F[Identidad precargada: solo confirmar] --> G[Consentimiento: si ya firmó en esta campaña con la plantilla vigente, se muestra como firmado y se puede seguir]
  G --> H[Pruebas del Día 2]
```

- La coincidencia se busca **sin conexión** en el padrón y en los registros del teléfono.
- Nunca se bloquea: si el promotor cree que es otra persona, **Es otra persona** sigue con los datos vacíos y el caso queda para que la sede lo concilie.

## FL-04 · Un menor con su acompañante

1. En M-51, al poner edad 9 (o en una campaña de ficha infantil), aparece en el mismo lugar la sección **Acompañante**, que ya estaba reservada (no empuja el contenido: RT-70). Pide nombre, parentesco (botones: Madre, Padre, Abuela/o, Otro) y celular.
2. El celular del acompañante es el de contacto; el texto lo dice: «Llamaremos a este número».
3. En M-52 el aviso dice «Entrega el teléfono a la madre de Lucía» y firma el acompañante con su nombre.

## FL-05 · Corregir un dato después (edición por sección)

**Consigna:** «El celular de Juan Pérez tiene un dígito mal. Corrígelo.»

| Paso | Pantalla | Toques |
|---|---|---|
| 1 | Participantes (búsqueda arriba, con foco) | 1 |
| 2 | Escribe «juan p» o el DNI; toca el resultado | 1 + teclado |
| 3 | M-31 Ficha → sección Contacto → **Editar** | 1 |
| 4 | M-32 hoja con solo celular y contacto adicional; corrige; **Guardar** | 1 + teclado |

**Objetivo:** 4 toques. En la app de noviembre, editar reabre el flujo completo y no es posible con la jornada cerrada.

## FL-06 · Agregar un resultado que llegó después

1. Participantes → filtro **Resultado pendiente** → ficha.
2. Sección Pruebas → la prueba IVAA → **Sospechoso**.
3. La app avisa en línea: «Es un hallazgo. La sede revisará el caso para derivarlo a SEPA». Guardar.
4. El participante aparece en Seguimiento como **En revisión en la sede**.

Si la actividad no admite resultados en campo, la sección Pruebas no muestra los botones y dice: «Los resultados de esta actividad los carga la sede».

## FL-07 · No acepta participar

1. En M-52, **No acepta**.
2. Hoja corta: «¿Qué no acepta?»: **Participar** (se cierra el registro) o **Que la llamen** (sigue a pruebas sin consentimiento de contacto; no podrá derivarse a SEPA).
3. M-56: «Registramos que no aceptó. Gracias por preguntarle.» y **Registrar a otra persona**.

## FL-08 · ¿Se envió todo?

1. Al final del día, Hoy muestra en la cabecera: «Sin conexión · 34 por enviar».
2. **Resumen del día** (M-13): 34 registrados, 3 no aceptaron, 2 con hallazgo, 1 con datos faltantes, 34 por enviar, y «Se enviarán solos cuando tengas señal. No cierres sesión».
3. Con señal, el estado cambia solo a «Enviando 12 de 34» y luego «Todo enviado · 19:42», sin mover nada en la pantalla.
4. Si alguno falla: «1 con problemas» → Envíos → motivo («La sede tiene otro participante con este DNI en esta campaña») → **Abrir ficha** o **Reintentar**.

## FL-09 · ¿Qué pasó con mis casos?

1. Seguimiento: lista agrupada por etapa con sus cantidades: En revisión en la sede (2), Enviado a SEPA (3), Contactado (1), Paciente activo (4), No enrolado (1).
2. Toca a una persona: ficha con la sección **SEPA** arriba: hallazgo por prueba, etapa, fecha de cada cambio, intentos de contacto y motivo de cierre si existe.
3. Si SEPA no pudo contactarla tras varios intentos: «No la pudieron contactar · 3 intentos» y **Revisar celular**, que abre la edición de Contacto (FL-05).
