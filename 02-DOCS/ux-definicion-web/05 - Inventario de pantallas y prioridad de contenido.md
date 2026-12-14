---
tags: [ux, web, pantallas, contenido, wireframe]
---

# 05 — Inventario de pantallas y prioridad de contenido

← [[00 - Índice de la definición UX web]]

Es el plano de **esqueleto** de Garrett, sin forma visual todavía. Para cada pantalla define **qué pregunta responde**, **qué contenido va y en qué orden de importancia**, y **qué acciones tiene**. El low-fi traduce esto a cajas: el contenido 1 es el más grande y el más arriba, y así sucesivamente (Few: lo más importante, más grande y más prominente).

**Cómo leer cada ficha**
- **Contenido por prioridad:** 1 es lo primero que se ve. Lo que no está en la lista no va en la pantalla.
- **Acción principal:** una sola (UI-03). Las secundarias van con menos peso.
- **Estados:** qué se muestra cuando la pantalla está vacía, cargando, con error o sin permiso (RT-20).
- **Celular:** cómo se adapta.

---

## P-01 · Pendientes

| | |
|---|---|
| **Ruta** | `/pendientes` |
| **Pregunta** | ¿Qué requiere la acción del equipo hoy? |
| **Usuarios** | Coordinador (inicio) |
| **Llega desde** | Ingreso, barra principal |
| **Funcionalidades** | F-01, F-02 |

**Contenido por prioridad**
1. **Grupos de tareas** en orden fijo, cada uno con su cantidad y una frase de acción: «4 participantes por derivar», «1 derivación no se pudo enviar», «Resultados atrasados de 2 establecimientos».
2. Dentro de cada grupo, los **3 primeros elementos** con su gravedad (positivo o sospechoso), antigüedad y última acción («Luis R., ayer»), y «Ver todos».
3. **Frescura de los datos de campo:** última sincronización recibida de las campañas en curso.
4. Aviso de **SEPA no disponible**, solo si ocurre.

**Acciones**
- Principal: no hay una sola, porque cada grupo tiene su enlace «Resolver», que lleva a la lista filtrada.
- Secundarias: ninguna. Pendientes no tiene botones de crear para no competir con las tareas.

**Estados**
- **Vacío:** «Todo al día. No hay tareas pendientes para el equipo.»
- **Grupo vacío:** el grupo no se muestra.
- **Error:** «No se pudieron cargar los pendientes. Reintentar.»

**Celular:** una columna; cada grupo es una tarjeta plegada con su cantidad y se despliega al tocarla.

> [!note] Lo que no va
> Cifras históricas, el embudo, las campañas recientes y los gráficos. Están en Indicadores y en el Seguimiento de cada campaña (DEC-02).

---

## P-02 · Campañas

| | |
|---|---|
| **Ruta** | `/campanas` |
| **Pregunta** | ¿Qué campañas hay y en qué estado están? |
| **Usuarios** | Coordinador (opera), jefatura y administrador (consultan) |
| **Funcionalidades** | F-10, F-03 |

**Contenido por prioridad**
1. **Tabla de campañas** con 6 columnas: nombre (con tipo debajo), fechas, lugar, estado (etiqueta), avance (participantes frente a la meta, si hay) y marca «No publicada en la app».
2. **Búsqueda** y **filtros** (estado, tipo, región, financiador) con etiquetas de filtros activos.
3. Pestañas rápidas por estado: En curso · Próximas · Por cerrar · Cerradas · Borradores.

**Acciones**
- Principal: **Nueva campaña** (solo coordinador).
- Secundarias: guardar vista, limpiar filtros.

**Estados:** vacío sin campañas («Todavía no hay campañas. Cree la primera»); vacío por filtros («Ninguna campaña coincide. Limpiar filtros»).

**Celular:** lista de tarjetas (nombre, fechas, lugar, estado); las campañas **En curso** primero; sin la acción Nueva campaña en la vista principal.

---

## P-03 · Campaña · Resumen

| | |
|---|---|
| **Ruta** | `/campanas/:id` |
| **Pregunta** | ¿Qué es esta campaña y cómo está configurada? |
| **Funcionalidades** | F-14, F-17, F-18 |

**Contenido por prioridad**
1. **Encabezado:** nombre, estado, fechas, lugar y si está **publicada en la app**.
2. **Pestañas:** Resumen · Seguimiento · Participantes · Días (solo caravanas) · Resultados.
3. **Configuración:** tipo, financiador, intervenciones, pruebas por tipo de cáncer, encuestas y tipo de ficha resultante.
4. **Metas**, si tiene.
5. **Historial de la campaña:** creada, publicada y editada, con quién y cuándo.

**Acciones**
- Principal: depende del estado. **Publicar en la app** si no está publicada; **Cerrar campaña** si ya terminó.
- Secundarias: Editar, Imprimir encuesta, Duplicar campaña.

**Celular:** encabezado y pestañas como lista; la configuración, en secciones plegadas.

---

## P-04 · Campaña · Seguimiento e impacto

| | |
|---|---|
| **Ruta** | `/campanas/:id/seguimiento` |
| **Pregunta** | ¿Cómo va esta campaña y qué impacto tuvo? |
| **Usuarios** | Coordinador, jefatura |
| **Funcionalidades** | F-16 |

**Contenido por prioridad**
1. **Embudo de la campaña:** abordados → con prueba → sospechoso o positivo → derivados → contactados → pacientes activos en SEPA. Cada etapa con su cantidad y la tasa de paso; las etapas de SEPA marcadas «Según SEPA, actualizado el …».
2. **Avance frente a la meta**, si hay meta.
3. *Durante la campaña:* **registros por día y por promotor**, y **última sincronización** de cada tableta, con alerta si una lleva muchas horas sin sincronizar.
4. **Alertas de calidad:** celulares inválidos, consentimientos pendientes y posibles duplicados.
5. *Después de la campaña:* **resultados pendientes por establecimiento**.

**Acciones:** ninguna principal. Cada número lleva a la lista de participantes filtrada (RT-02).

**Celular:** el embudo pasa a lista vertical de etapas; el resto, en tarjetas.

---

## P-05 · Campaña · Participantes

Es la misma lista que **P-09**, con el filtro de la campaña fijo y visible («Mostrando solo: Caravana Huanta 2026»). Acción principal: **Exportar**.

---

## P-06 · Campaña · Días de caravana

| | |
|---|---|
| **Ruta** | `/campanas/:id/dias` |
| **Pregunta** | ¿Qué se hace cada día y dónde? |

**Contenido por prioridad**
1. **Línea de días:** Día 1, Día 2… con fecha, lugar y establecimiento.
2. Por día: intervención, pruebas, encuestas y registros recibidos ese día.

**Acciones:** Editar días (lleva a P-08, sección Días).

---

## P-07 · Campaña · Resultados

**Contenido:** los resultados pendientes de esta campaña, agrupados por establecimiento, con las mismas acciones de **P-12** (descargar plantilla, importar, captura rápida) ya filtradas por la campaña.

---

## P-08 · Crear o editar campaña

| | |
|---|---|
| **Ruta** | `/campanas/nueva`, `/campanas/:id/editar` |
| **Pregunta** | ¿Cómo dejo lista esta campaña sin errores? |
| **Usuarios** | Coordinador |
| **Funcionalidades** | F-11 a F-15 |

**Contenido por prioridad**
1. **Formulario en una columna, por secciones** ([[09 - Diseño de formularios]]):
   1. **La campaña:** tipo en tarjetas de opción (cada una dice si se organiza por días), nombre y financiador.
   2. **Qué se ofrece:** pruebas que se **agregan** desde un menú con submenús («+ Agregar prueba» › tipo de cáncer › prueba; en celular, el submenú se abre adentro con «‹ volver») y se ven como filas con «Quitar», y encuestas publicadas como filas con marca. La intervención y la ficha se deducen.
   3. **Dónde y cuándo** (distrito, establecimiento, inicio y fin) **o Días** si el tipo se organiza por días. Cada día: fecha, actividad opcional, distrito, establecimiento y pastillas con lo que se ofrece ese día.
   4. **Metas** (opcional).
2. **Resumen** fijo al costado: estado de cada sección en una línea («Sin empezar», «Falta …», «✓ Completa»), las acciones y la vista previa en la tableta.
3. **Estado del borrador:** «Guardado hace un momento».

**Acciones**
- Principal: **Publicar en la app**, siempre habilitado; con datos faltantes los marca y lleva al primero.
- Secundarias: Guardar sin publicar, Agregar día, Copiar día anterior, Ofrecer todo en todos los días, Quitar día, Descartar borrador.

**Comportamiento:** ninguna casilla abre otra; solo el tipo de campaña cambia la estructura. Sin errores antes de actuar: los vacíos se marcan al publicar y los de formato (fechas) al salir del campo. Aviso D-03 al salir con cambios; D-07 si otro coordinador edita la misma campaña.

**Celular:** las secciones se apilan, las tarjetas de tipo pasan a una columna y el resumen queda al final; aviso «Esta tarea es más cómoda en computadora».

---

## P-09 · Participantes

| | |
|---|---|
| **Ruta** | `/participantes` |
| **Pregunta** | ¿Dónde está esta persona o este grupo de personas? |
| **Usuarios** | Coordinador, jefatura (consulta) |
| **Funcionalidades** | F-20, F-23, F-25 |

**Contenido por prioridad**
1. **Búsqueda** por DNI, nombre o celular.
2. **Tabla** con 7 columnas: nombre, DNI, campaña, resultado, derivación SEPA, origen y fecha.
3. **Filtros por dimensión:** resultado, consentimiento, derivación SEPA, campaña, origen, región, establecimiento. Etiquetas de filtros activos y «Limpiar todo».
4. **Cantidad** de resultados con el alcance («312 participantes · Caravana Huanta 2026 · Resultado: Sospechoso»).

**Acciones**
- Principal: **Importar participantes** (coordinador).
- Secundarias: Exportar, Guardar vista.

**Estados:** vacío por búsqueda («No encontramos a nadie con DNI 4567… Revise el número o busque por nombre»).

**Celular:** tarjetas con nombre, DNI y dos etiquetas (resultado y derivación); los filtros en un panel que se abre.

---

## P-10 · Ficha del participante

| | |
|---|---|
| **Ruta** | `/participantes/:id` |
| **Pregunta** | ¿Quién es, qué le pasó y en qué está? |
| **Usuarios** | Coordinador (corrige), jefatura (consulta) |
| **Funcionalidades** | F-21, F-22, F-02 |

**Contenido por prioridad**
1. **Identidad y estado actual:** nombre, DNI, edad, etiqueta de resultado y de derivación SEPA.
2. **Línea de tiempo:** registrado en campo (promotor, campaña, fecha) → consentimiento → pruebas → resultado (fuente y fecha) → derivación → seguimiento según SEPA. Cada hito con quién y cuándo.
3. **Contacto:** celular (agrupado), contacto adicional, con el valor original de campo si se corrigió.
4. **Pruebas y resultados por prueba**, con su fuente.
5. **Consentimiento:** firmante, versión de la plantilla, fecha y la firma.
6. **Otros registros** del mismo participante en otras campañas.
7. **Datos complementarios:** sexo, peso, talla, seguro, encuesta, observaciones.

**Acciones**
- Principal: depende del estado. **Derivar a SEPA** si está por derivar; **Reintentar derivación** si falló; ninguna si ya está en SEPA.
- Secundarias: Editar (por sección), Ver en SEPA (si hay enlace).

**Celular:** identidad y estado arriba, línea de tiempo después y el resto en secciones plegadas.

---

## P-11 · Importar participantes

**Pasos en una sola página:** (1) elegir la campaña de destino, (2) descargar la plantilla, (3) subir el archivo, (4) **vista previa** con pestañas *Válidas · Con advertencia · Con error · Posibles duplicados*, cada fila con la columna y el motivo, y (5) **Importar las válidas** y **Descargar filas con error**.
**Acción principal:** Importar N participantes. **Celular:** aviso de que conviene la computadora.

---

## P-12 · Resultados

| | |
|---|---|
| **Ruta** | `/resultados` |
| **Pregunta** | ¿Qué resultados nos deben y de quién? |
| **Usuarios** | Coordinador |
| **Funcionalidades** | F-30 a F-34 |

**Contenido por prioridad**
1. **Lista por establecimiento**: nombre, campaña, cantidad de resultados pendientes, días de antigüedad, marca de **Atrasado** y la última acción («Plantilla descargada por Luis R. el 12/12»).
2. Filtros: campaña, región, solo atrasados.
3. Totales: pendientes y atrasados.

**Acciones por establecimiento:** Descargar plantilla · Importar plantilla · Captura rápida.
**Acción principal de la vista:** **Importar resultados**.
**Estados:** vacío («No hay resultados pendientes»).
**Celular:** consulta de la lista; las acciones de importar y capturar avisan que conviene la computadora.

---

## P-13 · Importar resultados

1. Subir la plantilla (la campaña y el establecimiento se leen del archivo y se confirman).
2. **Vista previa** en pestañas: *Coinciden · Sin coincidencia · Conflictos · Inválidos*, con el motivo por fila.
3. **Conflictos:** cada uno se resuelve con D-05 (valor actual frente al nuevo, con fuente y fecha).
4. **Confirmar**, y luego el resultado: «39 resultados registrados · 5 pasaron a Por derivar · Ir a Por derivar».

**Acción principal:** Registrar N resultados.

---

## P-14 · Captura rápida

1. Encabezado con la campaña y el establecimiento.
2. **Tabla editable:** nombre, DNI, pruebas tomadas y una celda de resultado por prueba (Negativo, Sospechoso, Positivo), navegable con el teclado.
3. Buscador para ubicar a la persona del Word.
4. Contador: «4 de 12 ingresados».

**Acción principal:** Guardar resultados. **Al salir con cambios:** D-03.

---

## P-15 · Derivación SEPA

| | |
|---|---|
| **Ruta** | `/sepa/por-derivar`, `/sepa/con-error`, `/sepa/seguimiento` |
| **Pregunta** | ¿A quién hay que derivar y qué pasó con los derivados? |
| **Usuarios** | Coordinador; jefatura solo «En SEPA» |
| **Funcionalidades** | F-40 a F-44 |

**Pestaña Por derivar**
1. **Listos para derivar:** tabla con selección (nombre, DNI, campaña, resultado, días desde el resultado, celular).
2. **Datos incompletos:** aparte, con el dato que falta y **Completar datos**.
- Principal: **Derivar a SEPA (N)**, que abre D-01.

**Pestaña No se pudo derivar**
1. Tabla con el motivo según SEPA, la fecha del intento y quién lo intentó.
- Principal: **Reintentar**. Secundaria: Corregir (lleva a la ficha).

**Pestaña En SEPA**
1. Tabla: nombre, campaña, fecha de derivación, **estado según SEPA**, intentos, motivo (si no enroló) y última actualización.
2. Filtro por estado: Prospecto · En contacto · Paciente activo · No enrolado.
- Sin acciones de cambio de estado.

**Arriba de las tres pestañas:** estado de la conexión con SEPA («SEPA conectado · última actualización 18:40» o el aviso de caída).
**Celular:** tarjetas con selección; D-01 y D-02 a pantalla completa.

---

## P-16 · Indicadores

| | |
|---|---|
| **Ruta** | `/indicadores` |
| **Pregunta** | ¿Qué impacto tienen las campañas: cuántos atendimos y cuántos llegaron a SEPA? |
| **Usuarios** | Jefatura (inicio), coordinador |
| **Funcionalidades** | F-50 a F-53 |

**Contenido por prioridad**
1. **Flujo de participantes:** embudo horizontal de abordados a pacientes activos en SEPA, con los **dos extremos destacados**, la tasa de paso entre etapas y la comparación con el periodo anterior. Si hay meta, el avance.
2. **Filtros comunes:** periodo, financiador, región, tipo de campaña, tipo de cáncer. Arriba, siempre visibles.
3. **Pérdidas:** no enrolados por motivo y la etapa con mayor pérdida.
4. **Comparación:** barras horizontales ordenadas por región, financiador o tipo de cáncer (selector).
5. **Tiempos entre etapas:** días de prueba a resultado, de resultado a derivación y de derivación a enrolamiento.
6. **Fuente y frescura** al pie de cada bloque.

**Acciones:** ninguna principal; cada número y cada etapa llevan a la lista de participantes.
**Ayuda:** «¿Qué es esto?» en cada etapa e indicador, en lugar de texto permanente.
**Celular:** el embudo pasa a lista vertical con los extremos arriba y abajo en grande; los filtros en un panel.

---

## P-17 · Mapa de establecimientos

Mapa con búsqueda de establecimiento y una ficha al seleccionarlo: nombre, distrito, campañas realizadas y resultados pendientes. Se abre también desde la elección de lugar de P-08.

---

## P-18 · Usuarios

1. **Tabla:** nombre, correo, rol, estado (Activo, Sin primer ingreso, Desactivado), último acceso y, en promotores, la última sincronización.
2. Filtros por rol y estado.

- Principal: **Nuevo usuario**. Secundarias: Desactivar, Restablecer acceso.

---

## P-19 · Configuración

Detalle y reglas en [[07 - Configuración del sistema]].

- **Pregunta:** ¿con qué datos se arman las campañas y cómo los cambio sin romper lo que ya existe?
- **Usuarios:** el administrador edita y el coordinador consulta (Q-23).
- **Contenido:**
  1. Pestañas: Resumen · Financiadores · Tipos de campaña · Intervenciones · Tipos de cáncer y pruebas · Encuestas.
  2. **Resumen:** una tarjeta por catálogo con activos, desactivados y último cambio, y las reglas comunes.
  3. **Catálogo:** lista con nombre, atributos, uso («3 campañas · 1 en curso») y estado, y «Editar» o «Ver», que abre el **editor en un modal** sobre la lista.
  4. **Modal:** campos con mensaje reservado; en tipos de cáncer, la lista de pruebas con uso por prueba, renombrar en la misma fila, ordenar, desactivar y agregar.
- **Acciones:** la principal es **Nuevo …** o **Guardar**; las secundarias son Desactivar o Activar (D-08) y Eliminar, solo si nunca se usó.
- **Estados:** solo lectura para el coordinador (el modal muestra los datos y solo «Cerrar»).
- **Celular:** el modal ocupa toda la pantalla; las pestañas se desplazan de lado.

---

## P-20 · Configuración · Encuestas

Lista con estado (Publicada, Borrador, Archivada, «Cambios sin publicar»), versión, número de preguntas, uso y último cambio.
- Principal: **Nueva encuesta**.
- Solo las publicadas aparecen al crear una campaña.

---

## P-22 · Editor de encuesta

- **Pregunta:** ¿cómo verá el promotor esta encuesta y qué pasa con las respuestas que ya existen?
- **Contenido:**
  1. Estado, versión publicada y cambios sin guardar.
  2. Si está en uso: en cuántas campañas y qué crea la publicación (versión nueva).
  3. Nombre.
  4. Preguntas con texto, tipo de respuesta (una opción, varias opciones, sí o no), opciones como lista, y botones para subir, bajar, duplicar y quitar.
  5. **Vista previa en vivo** como en la app.
- **Acciones:** la principal es **Publicar vN**; las secundarias son Guardar borrador, Agregar pregunta y Archivar o Eliminar borrador.
- **Validación:** al publicar, cada mensaje aparece bajo su campo en un espacio reservado y el foco va al primero.
- **Celular:** la vista previa queda debajo de las preguntas.

---

## P-21 · Ingresar

Correo y contraseña, y luego el código de verificación: se dice a qué correo se envió (enmascarado), cuánto falta para reenviar y qué hacer si no llega. Al entrar, cada rol va a su inicio.

---

## Resumen

| Pantalla | Low-fi | Celular |
|---|---|---|
| P-01 Pendientes | ● | ● |
| P-02 Campañas | ● | ● |
| P-03 Campaña · Resumen | ● | ● |
| P-04 Campaña · Seguimiento | ● | ● |
| P-05 Campaña · Participantes | ◐ (reutiliza P-09) | ● |
| P-06 Campaña · Días | ◐ | ◐ |
| P-07 Campaña · Resultados | ◐ (reutiliza P-12) | ◐ |
| P-08 Crear o editar campaña | ● | ◐ |
| P-09 Participantes | ● | ● |
| P-10 Ficha del participante | ● | ● |
| P-11 Importar participantes | ● | — |
| P-12 Resultados | ● | ◐ |
| P-13 Importar resultados | ● | — |
| P-14 Captura rápida | ● | — |
| P-15 Derivación SEPA | ● | ● |
| P-16 Indicadores | ● | ● |
| P-17 Mapa | ◐ | ◐ |
| P-18 Usuarios | ● | — |
| P-19 Configuración | ● | ◐ |
| P-20 Configuración · Encuestas | ● | ◐ |
| P-22 Editor de encuesta | ● | ◐ |
| P-21 Ingresar | ◐ | ● |
