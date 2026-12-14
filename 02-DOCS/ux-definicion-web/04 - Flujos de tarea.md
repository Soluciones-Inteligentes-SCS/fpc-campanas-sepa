---
tags: [ux, web, flujos, tareas]
---

# 04 — Flujos de tarea

← [[00 - Índice de la definición UX web]]

Cada flujo describe una tarea real de principio a fin: qué la dispara, por qué pantallas pasa, dónde puede fallar y cómo se sabe que salió bien. Son también los **guiones de la prueba con prototipo**: la columna "Se prueba con" es la consigna que se le da al participante de la prueba.

## Resumen

| ID | Tarea | Usuario | Pantallas | Frecuencia | Se prueba con |
|---|---|---|---|---|---|
| T-01 | Empezar el día | Coordinador | P-01 | Diaria | «Revise qué tiene pendiente hoy y diga por dónde empezaría» |
| T-02 | Crear y publicar una caravana | Coordinador | P-02, P-08, P-03 | Mensual | «Cree la caravana de 3 días a Huanta y déjela lista para los promotores» |
| T-03 | Recibir resultados con la plantilla | Coordinador | P-12, P-13, D-05 | Semanal | «Llegó la plantilla del C.S. Huanta. Cárguela» |
| T-04 | Ingresar resultados que llegaron en Word | Coordinador | P-12, P-14 | Semanal | «Este Word tiene 6 resultados. Ingréselos» |
| T-05 | Derivar a SEPA | Coordinador | P-15, D-01, D-02, P-10 | Diaria | «Derive a SEPA a quien corresponda» |
| T-06 | Corregir el celular de un participante | Coordinador | P-10, D-07 | Diaria | «SEPA no pudo llamar a esta persona; el celular correcto es este» |
| T-07 | Importar una lista de participantes | Coordinador | P-11 | Ocasional | «Cargue esta lista de una jornada en papel» |
| T-08 | Revisar el impacto del mes | Jefatura | P-16, P-09 | Mensual | «¿Cuántos participantes llegaron a SEPA este mes y dónde se perdieron los demás?» |
| T-09 | Seguir una campaña en curso desde el celular | Coordinador | P-02, P-04 | Durante la campaña | «Está fuera de la oficina. ¿Cómo va la caravana de hoy?» |
| T-10 | Dar de alta a un promotor | Administrador | P-18 | Ocasional | «Dé de alta a la nueva promotora y confirme que ya puede entrar» |
| T-11 | Cerrar una campaña | Coordinador | P-03, D-06 | Mensual | «Cierre la campaña de octubre» |
| T-12 a T-15 | Configuración: agregar una prueba, crear una encuesta, cambiar una encuesta en uso, retirar un financiador | Administrador | P-19, P-20, P-22, D-08, D-09 | Ocasional | Detalle en [[07 - Configuración del sistema#Tareas de prueba]] |

---

## T-01 — Empezar el día

**Disparador:** el coordinador abre el portal. **Objetivo:** saber qué hacer primero, como equipo.

1. Entra y llega a **Pendientes** (P-01).
2. Ve los grupos en orden de gravedad: derivaciones fallidas, por derivar, datos incompletos, resultados atrasados, importaciones por revisar, campañas sin publicar y campañas por cerrar.
3. En cada elemento ve **quién hizo lo último** (por ejemplo, «Luis descargó la plantilla ayer») y decide si le toca.
4. Elige un grupo y entra a la lista ya filtrada donde se resuelve (T-03, T-05…).
5. Al terminar vuelve a Pendientes con el contador actualizado.

**Puede fallar si:** los grupos no dicen qué hacer, o dos coordinadores toman lo mismo sin saberlo.
**Sale bien si:** en menos de 10 segundos dice por dónde empezaría y por qué.

---

## T-02 — Crear y publicar una caravana

```mermaid
flowchart TD
  A[Campañas · Nueva campaña] --> B[1. Datos generales<br/>tipo = Caravanas, nombre, financiador]
  B --> C[2. Intervención y pruebas<br/>comunes a la caravana]
  C --> D[3. Días de caravana]
  D --> D1[Día 1: lugar, fechas, pruebas]
  D1 --> D2{¿Día 2 parecido?}
  D2 -->|sí| D3[Copiar día anterior<br/>y cambiar el lugar]
  D2 -->|no| D4[Día en blanco]
  D3 & D4 --> D5{¿Más días?}
  D5 -->|sí| D2
  D5 -->|no| E[4. Metas · opcional]
  E --> F[5. Revisión<br/>tipo de ficha resultante<br/>vista del promotor]
  F --> G{¿Hay errores?}
  G -->|sí| H[El índice marca la sección<br/>y lleva al campo]
  H --> F
  G -->|no| I[Guardar]
  I --> J{¿Publicar ya?}
  J -->|sí| K[Publicar en la app]
  J -->|no| L[Queda guardada sin publicar<br/>y aparece en Pendientes 7 días antes]
```

**Detalles que importan**
- El borrador se guarda solo desde el primer campo. Si cierra la pestaña, la campaña aparece como **Borrador** en la lista.
- Los días se validan al salir de cada día: fechas dentro de la campaña, sin solaparse, en orden.
- El lugar se busca escribiendo («Huanta») y el establecimiento se filtra por el distrito.
- La revisión muestra «Los promotores verán una **ficha de Adulto** con: PAP, Prueba VPH, IVAA y la encuesta *Sensibilización cáncer de cuello uterino*».

**Puede fallar si:** pierde lo escrito, repite tres veces los mismos datos o publica sin darse cuenta.
**Sale bien si:** crea una caravana de 3 días sin reescribir datos comunes y sabe en todo momento si está publicada.

> [!warning] Limitación conocida
> La app hoy no recibe los días de caravana (BD-01). El low-fi muestra lo que verá el promotor **con** el cambio de contrato y lo marca como tal.

---

## T-03 — Recibir resultados con la plantilla

```mermaid
flowchart TD
  A[Resultados · pendientes por establecimiento] --> B[Descargar plantilla<br/>de la campaña y el establecimiento]
  B --> C[Se envía al médico<br/>fuera del sistema]
  C --> D[El médico devuelve la plantilla]
  D --> E[Importar resultados · subir archivo]
  E --> F[Vista previa]
  F --> F1[Coinciden: 38]
  F --> F2[Sin coincidencia · DNI no encontrado: 2]
  F --> F3[Conflicto · ya tenía otro resultado: 1]
  F --> F4[Valor inválido: 1]
  F3 --> G[Resolver uno por uno<br/>mostrando ambos valores y su fuente]
  F2 & F4 --> H[Se descargan para corregir<br/>o se ignoran]
  F1 & G --> I[Confirmar importación]
  I --> J[Resultado: 39 registrados<br/>5 pasaron a Por derivar]
  J --> K[Ir a Por derivar]
```

**Detalles que importan**
- La plantilla ya trae a los participantes, así que el médico solo completa el resultado.
- Nada se guarda hasta confirmar.
- Descargar la plantilla queda registrado («Descargada por Luis el 12/12») para que otro coordinador no la vuelva a pedir.

**Sale bien si:** carga la plantilla, entiende cada fila con problema y sabe cuántos pasaron a Por derivar.

---

## T-04 — Ingresar resultados que llegaron en Word

1. En **Resultados** (P-12) elige el establecimiento y la campaña, y pulsa **Captura rápida** (P-14).
2. Ve una tabla con los participantes con resultado pendiente: nombre, DNI, pruebas tomadas y una columna de resultado por prueba.
3. Busca por DNI o nombre para ubicar a cada persona del Word.
4. Escribe o elige el resultado y avanza con el teclado (Tab y Enter) sin abrir ninguna ficha.
5. Guarda. Ve el resumen: «6 resultados registrados; 1 pasó a Por derivar».

**Puede fallar si:** tiene que abrir una ficha por persona o no encuentra a alguien del Word.
**Sale bien si:** ingresa 6 resultados en pocos minutos sin usar el mouse para cada uno.

---

## T-05 — Derivar a SEPA

```mermaid
flowchart TD
  A[Derivación SEPA · Por derivar] --> B{¿Datos mínimos completos?}
  B -->|no| C[Sección Datos incompletos<br/>falta: celular válido o consentimiento]
  C --> D[Completar datos en la ficha]
  D --> A
  B -->|sí| E[Seleccionar participantes]
  E --> F[Derivar a SEPA]
  F --> G[D-01 Resumen: 4 participantes de 2 campañas<br/>qué datos se envían]
  G --> H[Confirmar]
  H --> I[D-02 Resultado por participante]
  I --> J[3 en SEPA como prospecto]
  I --> K[1 no se pudo derivar<br/>motivo según SEPA]
  K --> L[No se pudo derivar · corregir y reintentar]
  J --> M[En SEPA · seguimiento en solo lectura]
```

**Detalles que importan**
- Una sola acción principal en la vista: **Derivar a SEPA**. No existe «Marcar enrolado».
- Si SEPA no está disponible, las derivaciones quedan en cola y se avisa (F-44).
- Si otro coordinador derivó a alguien hace un momento, aparece «Derivado por Ana R. hace 5 min» y ya no se puede volver a seleccionar.

**Sale bien si:** deriva a quien corresponde, entiende por qué uno falló y sabe qué hacer con él.

---

## T-06 — Corregir el celular de un participante

1. Llega a la **ficha** (P-10) desde «No se pudo derivar», desde la búsqueda rápida o desde una lista.
2. Ve la línea de tiempo: registrado en campo → resultado sospechoso → derivación fallida («celular inválido»).
3. Edita la sección **Contacto**. Ve el valor original que vino de campo y, si existe, el contacto adicional.
4. Escribe el nuevo número; se valida al salir del campo y se muestra agrupado («987 654 321»).
5. Guarda. La línea de tiempo suma «Celular corregido por Rosa M.».
6. Si el participante estaba en «No se pudo derivar», se le ofrece **Reintentar derivación**.

**Si otro coordinador está editando la misma ficha:** aparece D-07 y se puede esperar o ver sus cambios.
**Sale bien si:** corrige el número y reintenta la derivación sin perderse.

---

## T-07 — Importar una lista de participantes

1. En **Participantes** pulsa **Importar** (P-11).
2. Elige la **campaña de destino** (obligatoria) y descarga la plantilla si no la tiene.
3. Sube el archivo y ve la vista previa: válidas, con advertencia, con error, y posibles duplicados.
4. Importa las válidas. Descarga las que tienen error, con una columna que explica cada una.
5. Los importados aparecen con el origen **Importado de archivo**.

**Sale bien si:** sabe exactamente qué entró, qué no y por qué.

---

## T-08 — Revisar el impacto del mes (jefatura)

```mermaid
flowchart LR
  A[Indicadores] --> B[Elige el periodo: este mes]
  B --> C[Ve el flujo de participantes<br/>abordados → pacientes activos en SEPA]
  C --> D[Identifica la etapa con más pérdida]
  D --> E[Toca la etapa]
  E --> F[Ve las pérdidas por motivo<br/>y por región o campaña]
  F --> G[Abre la lista de participantes<br/>de esa pérdida]
```

**Detalles que importan**
- Los dos extremos (abordados y pacientes activos en SEPA) son lo más visible.
- Las cifras de SEPA dicen «Según SEPA, actualizado el …».
- La misma vista funciona en el celular.

**Sale bien si:** en 5 segundos dice cuántos llegaron a SEPA y, en menos de un minuto, dónde se perdieron los demás.

---

## T-09 — Seguir una campaña en curso desde el celular

1. En el celular abre **Campañas**; las campañas **En curso** aparecen primero.
2. Entra a la campaña y luego a **Seguimiento** (P-04).
3. Ve: registrados hoy por promotor, hora de la última sincronización de cada tableta y alertas (por ejemplo, celulares inválidos).
4. Si una tableta no sincroniza hace muchas horas, ve el nombre del promotor para llamarlo.

**Sale bien si:** sabe cómo va la campaña y si algún promotor tiene problemas, sin abrir la computadora.

---

## T-10 — Dar de alta a un promotor (administrador)

1. En **Administración › Usuarios** (P-18) pulsa **Nuevo usuario**.
2. Completa nombre, correo y rol **Promotor**.
3. Guarda. El usuario aparece como **Sin primer ingreso**.
4. Cuando la promotora entra a la app por primera vez, el estado cambia a **Activo** con la fecha del último acceso y de la última sincronización.

**Sale bien si:** sabe si la promotora ya pudo entrar sin preguntarle.

---

## T-11 — Cerrar una campaña

1. En el **Resumen** de la campaña (P-03) pulsa **Cerrar campaña**.
2. D-06 muestra lo que queda abierto: resultados pendientes por establecimiento, participantes por derivar y derivaciones fallidas.
3. Si hay pendientes, puede ir a resolverlos o cerrar de todos modos (lo pendiente sigue en Pendientes).
4. La campaña pasa a **Cerrada** y deja de mostrarse en la app.

**Sale bien si:** no cierra una campaña con casos sin derivar sin saberlo.
