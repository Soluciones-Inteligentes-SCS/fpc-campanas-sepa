---
tags: [ux, requerimientos, transversales, accesibilidad, privacidad]
---

# 03 — Requerimientos transversales

← [[00 - Índice de requerimientos UX-UI]]

Valen para el **portal web**, la **app** y la **plantilla de resultados**. Un requerimiento web o móvil no puede contradecirlos.

## A. Confianza en los datos

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-01 | Ninguna cifra se calcula sobre constantes escritas en el código. Todo total, porcentaje y denominador sale de los datos | Debe | Alta | N5, PR-03 | — |
| RT-02 | Toda cifra agregada lleva a la lista de participantes que la compone, con los filtros ya aplicados | Debe | Alta | PR-03, Shneiderman | — |
| RT-03 | Toda cifra muestra su **alcance** (periodo, campañas o filtros) y su **fuente y frescura** («Campañas, al día» o «Según SEPA, actualizado el 12/12 18:40») | Debe | Alta | PR-03, DEC-06 | — |
| RT-04 | Los estados derivados (resultado pendiente o atrasado, por derivar, estado de campaña) se calculan con **una sola regla**, compartida por la web, la app, las exportaciones y los indicadores | Debe | Alta | N4, PR-04 | — |
| RT-05 | Cada registro muestra su **origen** (campo, sede, importado) y quién lo modificó por última vez y cuándo | Debe | Alta | N1 | — |
| RT-06 | Un mismo número no puede dar dos valores distintos en dos pantallas para el mismo alcance. Si dos vistas usan definiciones distintas, tienen nombres distintos | Debe | Alta | PR-03, PR-04 | — |
| RT-07 | Cuando SEPA no responde o la última actualización tiene más de 24 h, las cifras de SEPA se muestran con aviso de desactualización, no se ocultan ni se ponen en cero | Debe | Media | PR-01, DEC-06 | BD-07 |

## B. Validación y formato de los datos personales

Aplica **PR-07** (validar donde está la persona) y la ley de **Postel** (aceptar con flexibilidad, guardar con rigor).

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-10 | **DNI:** 8 dígitos. Se aceptan espacios, puntos o guiones al escribir y se guarda limpio. El error se muestra al salir del campo, no mientras se escribe | Debe | Alta | D4, Postel | — |
| RT-11 | **Otros documentos** (carné de extranjería, pasaporte) se pueden registrar solo si la FPC atiende a no peruanos. Hoy el modelo solo tiene `dni` | Podría | Baja | — | Q-16, BD-06 |
| RT-12 | **Celular:** 9 dígitos que empiezan con 9. Se acepta `+51` o espacios y se guarda normalizado. Se muestra **agrupado** («987 654 321») para que se pueda leer en voz alta y confirmar | Debe | Alta | D4, R-teléfonos mal escritos | — |
| RT-13 | Un teléfono fijo u otro formato se acepta **con advertencia**, no con bloqueo: «SEPA necesita un celular para contactar. ¿Tiene otro número?» | Debería | Media | D4, Postel | — |
| RT-14 | **Nombres:** se aceptan tildes, ñ, apóstrofes y guiones. Se normalizan los espacios. No se obliga a escribir en mayúsculas | Debe | Alta | Postel | — |
| RT-15 | **Edad y tipo de ficha coherentes:** un participante menor de edad exige tutor y consentimiento del tutor. La edad límite la fija la FPC | Debe | Alta | Ficha `CHILD` | Q-17 |
| RT-16 | **Peso y talla:** rangos plausibles con advertencia, nunca con bloqueo | Podría | Baja | PR-08 | Q-11 |
| RT-17 | **Datos mínimos para derivar a SEPA:** DNI válido, nombre, celular válido y consentimiento firmado. Faltando uno, no se puede derivar y la interfaz dice cuál falta | Debe | Media | D4, J8 | Q-11, BD-07 |

## C. Estados del sistema y retroalimentación

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-20 | Cada vista define sus cuatro estados: **cargando, vacía, con error y sin permiso**. La vista vacía explica por qué está vacía y qué hacer | Debe | Alta | N1 | — |
| RT-21 | Las confirmaciones de éxito no bloquean (aviso que se cierra solo y se anuncia con `aria-live="polite"`). Los errores de un campo aparecen junto al campo; los errores generales, arriba del formulario con enlaces a cada campo | Debe | Alta | N9, constitución §6 | — |
| RT-22 | Las acciones **masivas o irreversibles** (derivar a SEPA, quitar un día de caravana, importar) muestran un **resumen** antes de confirmar («Se derivarán 12 participantes de 3 campañas») | Debe | Alta | N3, N5 | — |
| RT-23 | Lo que se puede deshacer se deshace en lugar de preguntar antes (por ejemplo, quitar un filtro o archivar un borrador) | Debería | Media | N3 | — |
| RT-24 | Las acciones que dependen de otro sistema (SEPA, sincronización) muestran **resultado por elemento**: cuántos salieron bien, cuáles fallaron y por qué, y cómo reintentar | Debe | Alta | PR-01, N9 | — |
| RT-25 | Nunca se pierde lo escrito: los formularios largos guardan borrador y avisan al salir con cambios sin guardar | Debe | Alta | N3, D6 | — |

## D. Accesibilidad

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-30 | **WCAG 2.2 AA** en la web y la app (constitución §6) | Debe | Alta | Constitución | — |
| RT-31 | Objetivos táctiles de **48×48 dp** en la app y de al menos **24×24 px** en la web (WCAG 2.5.8) | Debe | Alta | Fitts, WCAG | — |
| RT-32 | El estado nunca se comunica **solo con color**: siempre ícono y texto (WCAG 1.4.1) | Debe | Alta | WCAG, CHT | — |
| RT-33 | Contraste de 4.5:1 como mínimo. En la app, el texto principal y las acciones apuntan a **7:1** por el uso al sol | Debería | Media | PR-10 | — |
| RT-34 | Todo funciona con **zoom al 200 %** en la web y con el **tamaño de letra grande** de Android en la app, sin cortar texto ni superponer controles | Debe | Alta | WCAG 1.4.4 | — |
| RT-35 | Todo se puede operar con teclado en la web, con foco visible y un orden lógico; las tablas usan encabezados semánticos | Debe | Alta | Constitución | — |
| RT-36 | Se respeta `prefers-reduced-motion` y la opción de quitar animaciones de Android | Debe | Alta | Constitución | — |

## E. Privacidad y seguridad visibles

Aplica **PR-11** y la Ley 29733. Son requerimientos de experiencia, no de implementación de seguridad.

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-40 | Cada rol ve solo los datos que su tarea necesita. El futuro médico del establecimiento ve solo a los participantes de **su** establecimiento | Debe | Alta | PR-11, DEC-05 | — |
| RT-41 | Las listas largas no muestran datos clínicos que la tarea no necesite. El detalle clínico se ve en la ficha del participante | Debería | Media | PR-11 | — |
| RT-42 | **Exportar, descargar la plantilla de resultados y derivar a SEPA** avisan que se comparten datos personales y quedan registrados (quién, cuándo, cuántos participantes) | Debe | Alta | Ley 29733, R-exposición de datos | — |
| RT-43 | La sesión web vence por inactividad con un aviso previo y **sin perder el borrador** | Debería | Media | RT-25 | — |
| RT-44 | El consentimiento muestra y guarda la **versión de la plantilla** con la que se firmó | Debe | Alta | `ConsentTemplateDto.version` | — |

## F. Rendimiento percibido

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-50 | Toda acción responde visualmente en **menos de 100 ms** (aunque el resultado tarde más) | Debe | Alta | — | — |
| RT-51 | **Selección territorial por búsqueda:** escribir «Huanta» encuentra el distrito o el establecimiento sin recorrer tres listas en cascada. Responde en menos de 200 ms, también sin conexión en la app | Debería | Media | Ley de Hick, 16 623 EESS | — |
| RT-52 | Las listas de miles de filas se paginan o se virtualizan sin bloquear la pantalla; los filtros no mueven el diseño (CLS < 0.1) | Debe | Alta | Constitución §7 | — |

## G. Lenguaje

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-60 | Toda etiqueta, mensaje y exportación usa el [[02 - Glosario y vocabulario de interfaz|glosario]]. Ningún término técnico (`sync`, `token`, `pull`, `API`, nombres de enums) llega a la interfaz | Debe | Alta | PR-04, N2 | — |
| RT-61 | Fechas, horas y números en formato `es-PE`, iguales en la web, la app, la plantilla y las exportaciones | Debe | Alta | PR-04 | — |
| RT-62 | La ayuda explica a demanda («¿Qué es esto?»), no como texto permanente que compite con los datos | Debe | Alta | N8 | — |
| RT-63 | El consentimiento se puede presentar en **quechua o aimara** donde haga falta (texto o audio) | Podría | Baja | Restricciones de campo | Q-15 |

## H. Estabilidad visual

Detalle, fuentes y cómo se mide en [[08 - Estabilidad visual y saltos de contenido]]. Amplía RT-52.

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-70 | Lo que llega sin que la persona lo pida (datos, contadores, avisos, estado de SEPA) **no mueve lo que ya está en pantalla**. CLS ≤ 0.1 en el percentil 75 de los celulares, y 0 en Pendientes, Participantes, Derivación SEPA e Indicadores | Debe | Alta | Core Web Vitals, uso en celular | — |
| RT-71 | Los estados de carga usan un **esqueleto con las medidas del contenido final**. Sin indicador si la espera es menor a 1 s | Debe | Alta | web.dev, NN/g | — |
| RT-72 | Cada campo validable tiene **un espacio reservado para su mensaje**, vinculado con `aria-describedby`. Al guardar con errores, el foco va al primero sin mover el formulario | Debe | Alta | N9, WCAG 3.3.1 | — |
| RT-73 | Los avisos asíncronos (SEPA caído, otro coordinador editando, sincronización) van a un **lugar fijo** o flotan; nunca se insertan sobre el contenido | Debe | Alta | N1 | — |
| RT-74 | Cifras y contadores con números tabulares y ancho mínimo; un contador en 0 conserva su lugar | Debería | Media | — | — |
| RT-75 | Tablas con anchos de columna fijos y filas de alto constante; la fila de filtros activos siempre ocupa su lugar | Debería | Media | RT-52 | — |
| RT-76 | Las imágenes (firma, mapa, logos) declaran ancho y alto o `aspect-ratio` | Debe | Alta | web.dev | — |
| RT-77 | La fuente de la marca carga con `font-display` y una fuente de respaldo ajustada (`size-adjust`), o se usa la del sistema | Debería | Media | UI-05 | — |
| RT-78 | Animaciones y transiciones solo con `transform` y `opacity`; respetan `prefers-reduced-motion` | Debe | Alta | H8 (rebote) | — |
| RT-79 | `scrollbar-gutter: stable` en computadora; en celular no se usa `dvh` en elementos fijos y el teclado no mueve las barras de acción | Debería | Media | Uso en celular | — |

## I. Formularios

Detalle, patrones y fuentes en [[09 - Diseño de formularios]]. Completa RT-21 y RT-72.

| ID | Requerimiento | Prioridad | Confianza | Origen | Depende de |
|---|---|---|---|---|---|
| RT-80 | Formularios en **una columna**; solo comparten fila los campos de un mismo dato (inicio y fin; distrito y establecimiento) | Debería | Alta | Baymard | — |
| RT-81 | **Ninguna casilla abre otra casilla.** Como máximo un nivel de revelación, y solo por la decisión principal del formulario | Debe | Alta | GOV.UK, DGA, pedido del equipo (14/12) | — |
| RT-82 | El control se elige por la cantidad y el tipo de opciones: tarjetas o control segmentado para pocas excluyentes, desplegable para muchas, agregar a una lista para varias de muchas, filas con marca para varias de pocas. Una casilla sola solo confirma un hecho | Debe | Media | NN/g, america.gov | — |
| RT-83 | **Premiar pronto, castigar tarde:** sin errores antes de que la persona actúe; los vacíos se marcan al enviar y los de formato al salir del campo; el error se quita apenas se corrige | Debe | Alta | Baymard 2024, Smashing | — |
| RT-84 | El botón principal **nunca está deshabilitado**: con datos faltantes los marca y lleva el foco al primero | Debe | Alta | CMS, VA, Vercel | — |
| RT-85 | Rótulo arriba y ayuda entre el rótulo y el campo; **sin texto de ejemplo dentro del campo**; solo se marca lo opcional | Debe | Alta | Polaris, NN/g | — |
| RT-86 | Campos de al menos **44 px** de alto con texto de **16 px**; el rótulo y el control comparten el área de toque | Debe | Alta | Vercel, WCAG 2.5.8 | — |
| RT-87 | **Lo que se puede deducir no se pregunta** (intervención, tipo de ficha) y se muestra en el resumen | Debería | Media | National Design Studio | Q-25 |
| RT-88 | Los formularios largos tienen un **resumen** con el estado de cada sección en una línea, las acciones y la vista previa | Debería | Media | Jarrett (menú resumen) | — |
