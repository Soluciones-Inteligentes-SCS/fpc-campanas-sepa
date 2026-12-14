---
tags: [ux, web, prototipo, low-fi, wireframe]
---

# 06 — Guía para el prototipo low-fi

← [[00 - Índice de la definición UX web]]

Define **qué tiene que demostrar** el prototipo HTML de baja fidelidad y con qué reglas se construye. El prototipo es la herramienta de la [[07 - Trazabilidad, priorización y validación#Plan de validación con prototipos|validación con usuarios]], no una primera versión del producto.

> [!success] Prototipo construido
> Archivo: `prototipo-low-fi/index.html` (un solo archivo, se abre directo en el navegador, sin servidor). Cubre P-01 a P-22 y D-01 a D-09 con los datos de ejemplo de esta guía, incluida la [[07 - Configuración del sistema|configuración]]. La barra del prototipo incluye «Simular red lenta» y un medidor de saltos de contenido (CLS) para probar la [[08 - Estabilidad visual y saltos de contenido|estabilidad visual]]. Los formularios siguen los patrones de [[09 - Diseño de formularios]].

## Qué tiene que responder el low-fi

| # | Pregunta | Cómo la responde | Decisión que valida |
|---|---|---|---|
| 1 | ¿La navegación híbrida se entiende? | Las 11 tareas de [[04 - Flujos de tarea]] se pueden recorrer de principio a fin | DEC-01 |
| 2 | ¿Pendientes le dice al coordinador por dónde empezar? | T-01 con datos que incluyen todos los grupos | DEC-02, F-01 |
| 3 | ¿Separar Pendientes, Seguimiento e Indicadores reduce la saturación? | Comparación con el Panorama actual en la misma sesión | DEC-02 |
| 4 | ¿El formulario por secciones resuelve la caravana mejor que el modal? | T-02 cronometrada | DEC-03 |
| 5 | ¿Se entiende el circuito de resultados? | T-03 y T-04 con una plantilla con errores a propósito | DEC-05 |
| 6 | ¿Se entiende que SEPA es otro sistema? | T-05 y la pestaña En SEPA, preguntando «¿quién cambia este estado?» | DEC-06 |
| 7 | ¿La jefatura ve el flujo en 5 segundos? | Prueba de 5 segundos en P-16 | RW-90 |
| 8 | ¿El vocabulario se entiende? | Preguntar qué significa cada etiqueta de estado | Glosario |

## Reglas de fidelidad

**Baja fidelidad significa que se discute la estructura, no el estilo.**

| Sí | No |
|---|---|
| Escala de grises, una sola tipografía del sistema, cajas y bordes | Colores de marca, logo final, ilustraciones, sombras, animaciones |
| **Texto real** del glosario en rótulos, botones, estados y mensajes | *Lorem ipsum* o «Botón 1» |
| **Datos de ejemplo realistas** (nombres, DNI y lugares peruanos inventados) | Datos reales de participantes |
| Etiquetas de estado con **texto e ícono simple** (●, ▲, ✕, ✓) y relleno de grises distintos | Colores semánticos, que se definen en la alta fidelidad |
| Tamaños y jerarquía que reflejan la **prioridad de contenido** de [[05 - Inventario de pantallas y prioridad de contenido]] | Elementos del mismo peso visual |
| Enlaces y botones que **navegan** entre pantallas | Lógica real, validaciones reales ni conexión a la API |
| Estados vacío y de error de las pantallas clave | Solo el "camino feliz" |

> [!note] Una excepción al gris
> Si en la prueba hace falta distinguir la acción principal, se usa **un solo** tono oscuro para ella. Es la forma de probar UI-03 (una acción principal por vista) sin adelantar la paleta.

## Alcance

**Pantallas:** todas las marcadas ● en el [[05 - Inventario de pantallas y prioridad de contenido#Resumen|resumen del inventario]], y las ◐ como versión mínima.

**Dos anchos:**
- **Computadora:** 1280 px, que es el diseño de referencia.
- **Celular:** 390 px, solo para las pantallas marcadas ● en la columna Celular (P-01, P-02, P-03, P-04, P-09, P-10, P-15, P-16, P-21).

**Tres roles:** un selector visible solo en el prototipo («Ver como: Coordinador · Jefatura · Administrador») cambia la navegación y el inicio según [[03 - Arquitectura de información y navegación#Navegación por rol]].

**Flujos navegables:** T-01 a T-11. Cada uno se puede recorrer completo con clics; los pasos que dependen de otro sistema (descargar la plantilla, la respuesta de SEPA) se simulan.

## Datos de ejemplo

Un solo juego de datos, coherente en todas las pantallas, para que la jefatura y el coordinador vean los mismos números:

| Dato | Ejemplo |
|---|---|
| Campañas | «Caravana Huanta 2026» (3 días, en curso), «Campaña Cuello Uterino Villa El Salvador» (por cerrar), «Feria Multisectorial Piura» (próxima, sin publicar), una cerrada y un borrador |
| Financiadores | MSD (802), ASPERSUD (804), FPC (801) |
| Establecimientos | C.S. Huanta, C.S. Luricocha, Posta Médica Villa El Salvador |
| Participantes | Unos 40 con nombres y DNI inventados que cubran **todos los estados** del glosario: sin prueba, resultado pendiente, atrasado, negativo, sospechoso, positivo, por derivar, datos incompletos, no se pudo derivar, prospecto, en contacto, paciente activo y no enrolado con motivo |
| Embudo del mes | 1 240 abordados → 860 con prueba → 64 sospechoso o positivo → 52 derivados → 41 contactados → 18 pacientes activos en SEPA |
| Coordinadores | Rosa M. y Luis R., para mostrar la última acción y la edición simultánea |
| Promotores | 4, uno con la tableta sin sincronizar hace 9 horas |

Las cifras tienen que **cuadrar** entre pantallas (RT-06): si el embudo dice 52 derivados, la pestaña En SEPA tiene 52 participantes, y los 12 sospechosos o positivos que faltan están en Por derivar, Datos incompletos o No se pudo derivar.

## Anotaciones

Cada pantalla del prototipo tiene un **modo de anotación** que se puede activar y muestra:
- el identificador de la pantalla (P-##),
- los requerimientos que cubre (RW, RT),
- las preguntas abiertas que la afectan (Q-##) y los supuestos.

Sirve para revisar el prototipo con el equipo sin confundir lo decidido con lo supuesto. Se apaga durante las pruebas con usuarios.

## Cómo se prueba

| Ronda | Con quién | Tareas | Qué se mide |
|---|---|---|---|
| 1 | 5 coordinadores | T-01, T-02, T-03, T-05, T-06 | Éxito en la tarea, tiempo, errores, dudas en voz alta |
| 1 | 2 de jefatura | T-08 y prueba de 5 segundos en P-16 | Qué recuerdan, qué decidirían |
| 1 | Administrador | T-10 | Éxito en la tarea |
| 2 | Los mismos perfiles | Las tareas que fallaron, con el prototipo corregido | Mejora frente a la ronda 1 |

Al final de cada sesión: cuestionario SUS y las preguntas abiertas que la sesión pueda responder (Q-03, Q-04, Q-10, Q-18).

## Lista para dar el low-fi por terminado

- [ ] Las 11 tareas se recorren de principio a fin.
- [ ] Cada pantalla respeta el orden de contenido del inventario.
- [ ] Cada vista tiene como máximo una acción principal.
- [ ] Todos los rótulos y estados usan el glosario.
- [ ] Las pantallas clave tienen sus estados vacío y de error.
- [ ] Las cifras cuadran entre pantallas.
- [ ] Las 9 pantallas de celular funcionan a 390 px.
- [ ] El selector de rol cambia la navegación y el inicio.
- [ ] El modo de anotación muestra los P-##, los requerimientos y los supuestos.
