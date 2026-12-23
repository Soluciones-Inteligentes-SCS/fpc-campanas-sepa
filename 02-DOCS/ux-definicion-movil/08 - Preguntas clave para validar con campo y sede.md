---
tags: [ux, movil, investigacion, preguntas, encuestas]
fecha: 2026-12-14
version: 0.1
estado: guía para entrevistas y observación
---

# 08 — Preguntas clave para validar con campo y sede

> [!info] Para qué sirve
> Son las preguntas cuyas respuestas pueden **cambiar el diseño** de la app. Cada una dice a quién se le pregunta, por qué importa, qué suponemos hoy y qué cambia según la respuesta. La sección de **encuestas** es la más abierta: hay que decidir si se llenan en la app, en papel con lectura automática (OCR) desde la app, o de las dos formas.
> Completa las [[00 - Índice de la definición UX móvil#Preguntas abiertas|preguntas abiertas QM-01 a QM-07]]; no las repite.

## Cómo usar esta guía

| A quién | Cómo | Qué preguntas |
|---|---|---|
| **Promotores** (3 a 5, de campañas distintas) | Entrevista de 30 min + acompañar una jornada real (observar sin ayudar) | Bloques A a G, I y K |
| **Coordinador de campo** | Entrevista de 45 min | Bloques A, D, H, I, J y K |
| **Sede** (quien configura campañas, revisa hallazgos y deriva a SEPA) | Entrevista de 45 min | Bloques E, F, H, J y K |

- **Prioridad:** las marcadas **★** bloquean decisiones de diseño o de contrato; hay que tenerlas antes del prototipo hi-fi.
- **Observar vale más que preguntar:** en campo, anota tiempos reales (cuánto tarda cada persona en la fila), interrupciones, señal del teléfono y cómo se sostiene el teléfono.
- Las respuestas se registran en la columna «Respuesta» de cada tabla o en una nota de entrevista enlazada.

---

## A. La jornada y la fila

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-01 ★ | ¿Cuántas personas registra un promotor en un día típico? ¿Y en uno de mucha demanda? | Define la meta de velocidad (FL-01 ≤ 15 toques) y si hace falta un modo aún más corto | 30 a 60 por día | |
| PC-02 ★ | ¿El registro ocurre **antes**, **durante** o **después** de tomar las pruebas? ¿La persona pasa por varios puestos? | Si las pruebas son en otro puesto, el paso Pruebas lo hace otra persona o más tarde: cambia el orden de los pasos | Todo en un mismo momento con el mismo promotor | |
| PC-03 | ¿Cuántos promotores registran a la vez en la misma actividad? ¿Se reparten la fila o cada uno tiene la suya? | Riesgo de duplicados y de editar la misma ficha a la vez (conflictos) | 2 a 4 a la vez, filas separadas | |
| PC-04 | ¿Qué hace el promotor mientras espera una prueba o un resultado? ¿Deja fichas abiertas y sigue con otra persona? | Si alterna entre personas, el «Por terminar» de Hoy debe ser más visible | Una persona a la vez; vuelve después para resultados | |
| PC-05 | ¿Dónde se registra: de pie, sentado, al sol, bajo techo? ¿Con una mano? | Confirma el perfil de campo (texto de 17 sp, botones de 56 dp, contraste) | De pie, una mano, a veces al sol | |
| PC-06 | ¿Hay días con varias actividades (dos lugares en un día)? ¿El promotor cambia de lugar a media jornada? | El contexto de registro se elige una vez al día; si cambia seguido, hay que facilitar el cambio | Una actividad por día | |

## B. Documento e identidad

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-07 ★ | ¿Qué porcentaje llega **sin documento físico**? ¿Qué se hace hoy con ellas? | Hoy no se registra sin documento (decisión del 14/12). Si son muchas, se pierde gente | Pocas; dictan el número de memoria | |
| PC-08 | ¿Cuántas personas tienen CE o CPP? ¿En qué regiones? | Define si el selector de tipo de documento debe estar siempre a la vista o plegado | Minoría; DNI por defecto | |
| PC-09 | ¿Les serviría **escanear el DNI** (código de barras o foto) en lugar de escribirlo? | Ahorra tiempo y errores, pero agrega permisos de cámara y otra pantalla | Se escribe a mano | |
| PC-10 | ¿Es frecuente que la misma persona vuelva en otra actividad o campaña? | Justifica «Usar sus datos» y la búsqueda en el padrón al iniciar | Sí, en campañas de varios días | |
| PC-11 | ¿Qué edad se registra: la dicha o la calculada del documento? ¿Importa la fecha de nacimiento? | Hoy se pide la edad en años. Si importa la fecha, cambia el campo y el contrato | Edad en años basta | |

## C. Celular y contacto

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-12 ★ | ¿Qué parte de las personas **no tiene celular propio** o no lo recuerda? | Si es alta, el «otro contacto» debe estar en el camino principal, no plegado | Baja; se usa el de un familiar | |
| PC-13 | ¿Leer el número en voz alta antes de seguir ayuda o estorba en la fila? | FM-33 agrega un toque por persona | Ayuda: los errores de celular cuestan casos en SEPA | |
| PC-14 | Cuando SEPA no logra contactar a alguien, ¿quién corrige el celular hoy? ¿El promotor vuelve a ver a esa persona? | Define si «Revisar celular» en Seguimiento tiene sentido para el promotor | El promotor a veces la conoce y puede conseguir otro número | |

## D. Menores y acompañantes

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-15 ★ | ¿Los menores siempre vienen con un adulto? ¿Puede firmar un hermano mayor de edad o un tutor no familiar? | El acompañante es obligatorio y firma por el menor; define la lista de parentescos | Madre, padre u otro familiar adulto | |
| PC-16 | ¿Se registran varios hijos de la misma madre seguidos? | Se podría copiar el acompañante y el celular a la siguiente ficha | Ocurre en campañas infantiles | |
| PC-17 | ¿Qué edad marca «menor» para esta organización: 18 años o la que defina cada campaña? | Hoy la regla es menos de 18 o ficha infantil | Menos de 18 | |

## E. Consentimiento

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-18 ★ | ¿La persona lee el texto o el promotor se lo lee? ¿Cuántas saben leer con soltura? | Define si basta el texto en palabras simples o hace falta un audio del consentimiento | El promotor lo lee en voz alta | |
| PC-19 | ¿Firmar con el dedo en el teléfono es aceptado por las personas y por el área legal? ¿Hace falta huella o DNI fotografiado? | La evidencia de la firma es la base de la derivación a SEPA | Firma con el dedo es válida | |
| PC-20 | ¿Qué pasa si la persona acepta las pruebas pero **no** que SEPA la llame? | Hoy «No acepta» cierra el registro. Podría haber consentimientos separados | Un solo consentimiento | |
| PC-21 | ¿Hay campañas en quechua, aimara u otra lengua? | Requiere plantillas por idioma y elegirlas en el paso | Solo castellano | |

## F. Pruebas y resultados

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-22 ★ | ¿Qué resultados se conocen **en el momento** (p. ej. IVAA) y cuáles llegan días después (PAP, VPH, mamografía)? | Define cuándo se muestra el control de resultado y cuánto queda «Pendiente» | Depende de la prueba; la sede marca qué actividad acepta resultados en campo | |
| PC-23 ★ | ¿Quién anota el resultado: el promotor, el obstetra o el médico del establecimiento? ¿Usa la misma app? | Si es otro profesional, hace falta un rol o un flujo de «solo resultados» | El promotor lo anota lo que le dicen | |
| PC-24 | Cuando llega un resultado tarde, ¿quién lo carga y dónde? ¿La sede, desde la web? | Confirma el origen «sede» de los resultados y qué ve el promotor | La sede, desde la web | |
| PC-25 | ¿El promotor debe decirle algo a la persona cuando el resultado es sospechoso? ¿Hay un guion? | La app podría mostrar el mensaje que se le dice en ese momento | Sin guion en la app | |

## G. Encuestas: digital, en papel con OCR o mixto ★

> [!question] La decisión
> Las encuestas de la campaña pueden **(A)** llenarse en la app, una pregunta por pantalla (lo que está implementado); **(B)** imprimirse, llenarse en papel y leerse con la cámara del teléfono (OCR); o **(C)** las dos, según la campaña o la persona. La respuesta cambia el registro, el modelo de datos, el trabajo de la sede y lo que se prueba en campo.

```mermaid
flowchart TD
  Q1{¿Quién responde la encuesta?} -->|La persona, sola| Q2{¿Sabe leer y escribir con soltura?}
  Q1 -->|El promotor pregunta y marca| A[A · En la app, una pregunta por pantalla]
  Q2 -->|Sí, y hay fila| B[B · En papel mientras espera; foto y OCR después]
  Q2 -->|No o no siempre| A
  B --> Q3{¿El OCR acierta lo suficiente?}
  Q3 -->|Sí, con revisión rápida| B2[B · Foto, lectura y pantalla de revisión]
  Q3 -->|No| C[C · Papel como respaldo; se digita en la web o en la app]
```

### G1. Cómo se responde hoy

| # | Pregunta | Por qué importa | Respuesta |
|---|---|---|---|
| PC-26 ★ | ¿Quién llena la encuesta hoy: la persona o el promotor? ¿En papel o en el teléfono? | Si la llena la persona sola, el papel puede **ahorrar tiempo de fila**: responde mientras espera | |
| PC-27 ★ | ¿Cuántas preguntas tiene una encuesta típica y cuánto tarda? ¿Hay campañas con varias encuestas? | Con más de ~10 preguntas, la encuesta en la app se vuelve el paso más largo del registro | |
| PC-28 ★ | ¿Qué tipos de pregunta usan? Opción única, varias opciones, sí/no, escala (1 a 5), número, **texto libre** | El OCR lee bien casillas marcadas y números; lee mal la letra manuscrita libre | |
| PC-29 | ¿Las encuestas se repiten entre campañas o cambian cada vez? ¿Quién las diseña? | Si cambian seguido, el formato impreso debe generarse solo desde la web | |
| PC-30 | ¿Hay encuestas **anónimas** (sin vincularse a la persona)? | Una encuesta anónima no necesita documento ni consentimiento y puede ir solo en papel | |
| PC-31 | ¿Se encuesta a personas que **no** se registran (p. ej. asistentes a una charla)? | Hoy la encuesta es un paso del registro; si no, sería un flujo aparte | |

### G2. Si se usa papel

| # | Pregunta | Por qué importa | Respuesta |
|---|---|---|---|
| PC-32 ★ | ¿Cómo se sabe de quién es cada hoja? ¿Escribe su DNI, o se le entrega una hoja con un **código QR** ya ligado a su ficha? | Sin un vínculo confiable, el OCR produce encuestas huérfanas. El QR impreso al registrar es lo más seguro, pero pide imprimir en campo o llevar hojas con QR prenumeradas | |
| PC-33 | ¿Hay impresora en campo, o las hojas se imprimen antes en la sede? | Define si el QR es «por persona» (impreso en el momento) o «por hoja» (prenumerado y se asocia al registrar) | |
| PC-34 ★ | ¿Cuándo se fotografían las hojas: al terminar cada persona o todas al final del día? | Al final del día ahorra tiempo en la fila, pero el promotor debe revisar muchas lecturas juntas | |
| PC-35 | ¿Quién revisa lo que el OCR no pudo leer: el promotor en la app o la sede en la web? | La revisión es obligatoria: el OCR siempre tiene dudas. Hay que decidir dónde vive esa pantalla | |
| PC-36 | ¿Qué se hace con la hoja física después? ¿Se guarda, se entrega a la sede, se destruye? ¿Por cuánto tiempo? | Datos personales en papel: retención y custodia | |
| PC-37 | ¿La foto de la hoja debe guardarse como evidencia o basta con las respuestas leídas? | Guardarla ocupa espacio en teléfonos de gama baja y es un dato personal más que proteger | |
| PC-38 | ¿El consentimiento firmado cubre también la encuesta en papel? | Si no, la hoja necesita su propio consentimiento | |

### G3. Restricciones técnicas del OCR (para el equipo)

| # | Pregunta | Por qué importa | Respuesta |
|---|---|---|---|
| PC-39 ★ | ¿El OCR debe funcionar **sin señal**, en el teléfono? | Sin señal: lectura en el teléfono (p. ej. ML Kit) con formato impreso diseñado para ella, casillas grandes y marcas de alineación. Con señal: se puede subir la foto y leer en el servidor, con más precisión pero con espera | |
| PC-40 | ¿Qué tasa de error es aceptable antes de pedir revisión? ¿Se aceptan respuestas con duda? | Define el umbral de confianza y cuántas preguntas caen a revisión manual | |
| PC-41 | ¿Las preguntas de texto libre se leen o se dejan como imagen para la sede? | Leer letra manuscrita en el teléfono es poco confiable | |

### G4. Cómo cambia la app según la respuesta

| Opción | Registro en la app | Modelo y contrato | Trabajo de la sede | Riesgo principal |
|---|---|---|---|---|
| **A · En la app** (implementado) | Paso Encuesta, una pregunta por pantalla | Sin cambios | Ninguno | Alarga la fila si la encuesta es larga |
| **B · Papel + OCR en la app** | Paso Encuesta ofrece «Responde en papel»; la ficha queda con «Encuesta en papel pendiente». Pantalla nueva **Leer hojas** (cámara, lectura, revisión) | Origen de la encuesta (`APP` / `PAPER_OCR`), confianza por respuesta, foto opcional, vínculo hoja ↔ ficha | Diseñar e imprimir el formato desde la web (con QR y casillas) | Hojas sin vínculo; errores de lectura que nadie revisa |
| **C · Mixto** | La actividad define el modo; el promotor puede cambiar a papel para una persona | Igual que B | Igual que B | Dos caminos que mantener y explicar |
| **Papel sin OCR** | Igual que B, sin cámara: se marca «en papel» | Solo el origen | Digitar en la web | Carga de digitación en la sede |

> [!tip] Recomendación mientras no haya respuestas
> Mantener **A** como modo por defecto. Si las respuestas a PC-26 a PC-28 muestran que la persona responde sola y que la encuesta es larga, probar **B** con una sola encuesta corta de casillas, hojas prenumeradas con QR y revisión obligatoria en la app, antes de extenderlo. No leer texto libre con OCR en la primera versión.

## H. Edición, corrección y conflictos

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-42 ★ | ¿Qué se corrige con más frecuencia después de registrar? ¿Quién lo detecta? | Prioriza qué secciones deben estar a un toque desde la ficha | Celular, nombre y resultados | |
| PC-43 | ¿Un promotor debe poder corregir fichas de **otro** promotor? ¿Y las que cargó la sede? | QM-04 propone que sí, con «Editado por…» visible | Sí | |
| PC-44 | Si dos personas cambian el mismo dato, ¿quién debe decidir cuál queda? | Hoy decide quien envía segundo, en el teléfono. La sede podría preferir decidir ella | El promotor, en la ficha | |
| PC-45 | Después de enviarse a SEPA, ¿qué datos aún deben poder corregirse desde la app? | Hoy solo se bloquea el documento | Solo el documento queda bloqueado | |

## I. Conexión, teléfono y envío

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-46 ★ | ¿Cuántos días seguidos pasa un promotor **sin señal**? ¿Dónde consigue señal? | Define el aviso de 24 h (FM-74), el tamaño del padrón y la duración de la sesión (90 días) | Hasta 3 días | |
| PC-47 | ¿Qué teléfonos usan (marca, memoria libre, versión de Android)? ¿Comparten el teléfono con la familia? | Rendimiento, espacio para firmas y audios, y privacidad del padrón | Gama baja propia, a veces compartida | |
| PC-48 | ¿Tienen datos móviles pagados por la organización o usan los suyos? | Si son suyos, conviene enviar solo con Wi-Fi o con poco consumo (sin fotos ni audios grandes) | Datos propios | |
| PC-49 | ¿Revisan el estado de envío antes de salir de una zona con señal? | Valida «Listo para salir» (M-71) | No lo hacen hoy | |

## J. Seguimiento y gestión desde la sede

| # | Pregunta | Por qué importa | Supuesto actual | Respuesta |
|---|---|---|---|---|
| PC-50 | ¿Qué quiere saber el promotor de sus casos: solo si se enviaron o también si ya los atendieron? | Valida el nivel de detalle del Seguimiento | Etapa y fecha | |
| PC-51 | ¿La sede quiere ver el avance por promotor (cuántos registró, cuántos con datos faltantes)? | Sería un reporte en la web, no en la app | Sí, en la web | |
| PC-52 | ¿Quién publica las campañas a la app y con cuánta anticipación? ¿Cambian las actividades a última hora? | Si cambian seguido, el promotor necesita aviso de «la actividad cambió» | Se publican días antes; cambios raros | |
| PC-53 | ¿Hay promotores que solo trabajan en ciertas regiones o campañas? | Retoma QM-02: hoy todos ven todas las campañas publicadas | Todos ven todo | |

## K. Pruebas de usabilidad: tareas para observar

Con el prototipo o la app de prueba, pedir sin explicar y medir tiempo, toques y errores:

1. Registra a una persona adulta con DNI, celular, firma, una prueba y la encuesta (FL-01).
2. Registra a un niño que viene con su madre (acompañante y firma de la madre).
3. Una persona no acepta firmar: termina su registro.
4. Corrige el celular de alguien que registraste ayer (FL-05).
5. Busca a una persona por su DNI sin señal.
6. Responde una encuesta en papel y léela con la cámara (si se prueba la opción B).
7. Di qué pasó con los casos con hallazgo de esta semana (Seguimiento).
8. Antes de irte a una zona sin señal, confirma que tienes todo (Listo para salir).

Después de cada tarea: «¿Qué esperabas que pasara?» y «¿Qué te hizo dudar?».
