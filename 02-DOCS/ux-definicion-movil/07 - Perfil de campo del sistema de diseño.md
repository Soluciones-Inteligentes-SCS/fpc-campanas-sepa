---
tags: [ux, movil, design-system, componentes]
---

# 07 — Perfil de campo del sistema de diseño

← [[00 - Índice de la definición UX móvil]]

La app ya usa los tokens de `fpc-front` adaptados a móvil (`campanas-fpc/docs/design-system.md`): rojo `#C10007`, grises cálidos, Onest y los tonos del front. Esa base **se mantiene**. Lo que cambia es el **perfil de campo** (RM-95): lo necesario para usar la app de pie, al sol, con una mano y con prisa. Sigue las reglas de [[08 - Estabilidad visual y saltos de contenido|estabilidad visual]] y de [[09 - Diseño de formularios|formularios]] de la web.

## Ajustes de tokens

| Token | Hoy | Perfil de campo | Por qué |
|---|---|---|---|
| Texto de campo (`bodyMedium` en inputs) | 14 sp | **17 sp** (valor del input) | RM-91 pide 18 sp en formularios; 17 con Onest se lee como 18 y cabe un celular agrupado a 360 dp. Se valida al sol |
| Etiqueta de campo (`label`) | 13 sp | **15 sp**, 500 | Legibilidad a un brazo de distancia |
| Texto de consentimiento (`bodyLarge`) | 15 / 24 | **18 / 28** | Se lee en voz alta (RM-41) |
| Pregunta de encuesta | — | **20 / 28**, 600 | Una pregunta por pantalla |
| Botón principal | 48 dp | **56 dp**, a todo el ancho, fijo abajo | Zona del pulgar; no se mueve entre pasos (RM-90) |
| Opción grande (botón de respuesta) | — | **56 dp** mínimo, a todo el ancho | Fitts; encuesta y elecciones de 2–4 opciones |
| Área táctil mínima | 48 dp | 48 dp | Igual |
| Contraste de texto secundario | Gris del front | Subir un paso la escala neutra en textos sobre blanco | Uso al sol (RT-33) |

## Reglas que cambian

| Regla actual de la app | Regla nueva | Motivo |
|---|---|---|
| Faltantes en **rojo** al intentar avanzar; la pantalla baja al primero | El faltante se marca **«Falta» en ámbar**, sin impedir avanzar. Rojo solo para un valor **mal formado** | Meta «nunca bloquear» (FM-38) |
| Copy de **usted** | **Tú**, como la web hi-fi (pendiente QM-01) | Una sola voz en el producto |
| Jornada abierta = verde | Sin estado de jornada | La jornada deja de bloquear |
| Volver a la izquierda, continuar a la derecha (`ActionBar`) | **Continuar a todo el ancho abajo**; volver en la cabecera (← y gesto del sistema) | Un pulgar, una acción |
| Detalle en hoja inferior | La **edición de sección** es hoja **a pantalla completa** (el teclado tapa una hoja media) | Formularios con teclado abierto |

## Componentes

| Componente | Estado | Uso |
|---|---|---|
| `SyncStatus` | **Nuevo** (reemplaza `ConnectionPill` y `SyncCard`) | Ícono y texto de altura fija en la cabecera: Todo enviado · Enviando · Sin conexión · Con problemas. Toca → Envíos |
| `ContextChip` | **Nuevo** | «Campaña · Día 2 · Lugar»; con «Cambiar» en Hoy, informativo en el registro |
| `BottomActionBar` | **Cambia** | Un botón principal de 56 dp fijo; opcional, un enlace secundario encima |
| `StepHeader` | **Nuevo** (reemplaza `StageProgress` en el registro) | «Paso 2 de 4», barra fina y **Salir**; el total cuenta solo los pasos que aplican |
| `DocumentField` | **Nuevo** | Segmentado DNI · CE · CPP + número con longitud esperada + resultado del padrón en espacio reservado |
| `PhoneField` + `PhoneReadback` | **Nuevo** | Agrupa 3-3-3 al escribir; confirmación en grande para leer en voz alta |
| `ChoiceButtons` | **Nuevo** (absorbe `YesNoSegmented` y `SingleChoiceChips`) | 2–4 opciones como botones grandes; 5 o más, lista con marca (RT-80 a RT-88). Nunca casillas en cascada |
| `ExamRow` | **Nuevo** | Fila de prueba con marca, color del tipo de cáncer **y** texto, y el segmentado de resultado Pendiente · Negativo · Sospechoso · Positivo en espacio reservado al marcarla |
| `MissingBanner` | **Nuevo** | «Le falta: celular, firma» en ámbar con un atajo por faltante |
| `SectionCard` | **Cambia** | Resumen de la sección en 1–2 líneas y **Editar**; variante bloqueada con candado y motivo |
| `ParticipantRow` | **Nuevo** | Nombre, documento, edad; actividad y quién registró; marcas de hallazgo, faltantes y envío |
| `StageTrack` | **Nuevo** | Etapas SEPA de un hallazgo (5 puntos en línea) con fecha de la etapa actual |
| `ConflictChoice` | **Nuevo** | Dos tarjetas «Tu cambio» / «Cambio de Luis M. · hace 1 h» |
| `SignaturePad`, `HandoverBanner`, `OtpField`, `RecordButton` | Se mantienen | Con los tamaños del perfil de campo |
| `WorkdaySlider` | **Sale** | Ya no se abre la jornada |
| `DonutChartCard` | **Sale** | Las cifras del día van como texto; los gráficos viven en la web |

## Estados y tonos

| Estado | Tono | Texto |
|---|---|---|
| Enviado | Green | «Enviado» |
| Por enviar / sin conexión | Amber suave (no alarma) | «Se enviará» |
| Con problemas al enviar | Red | «No se pudo enviar» + motivo |
| Le falta un dato | Amber | «Falta» |
| Resultado pendiente | Gray | «Pendiente» |
| Negativo | Gray | «Negativo» |
| Sospechoso | Amber | «Sospechoso» |
| Positivo | Red | «Positivo» |
| En revisión en la sede | Gray | |
| Enviado a SEPA / Contactado | Blue | |
| Paciente activo | Green | |
| No enrolado | Gray, con motivo | |
| No aceptó | Gray | «No aceptó» |

> [!warning] Color nunca solo
> Cada estado lleva texto (y en resultados, la palabra completa). Los colores del catálogo de cáncer identifican el tipo, nunca el resultado.

## Estabilidad visual en la app

- `SyncStatus`, `ContextChip`, `StepHeader` y `BottomActionBar` tienen altura fija; su contenido cambia sin mover la pantalla.
- El resultado del padrón en `DocumentField`, los mensajes de validación y el segmentado de `ExamRow` reservan su espacio.
- Las listas (Participantes, Seguimiento) cargan desde la base local: no hay esqueletos en el uso normal; si la descarga inicial no terminó, esqueletos del alto exacto de `ParticipantRow`.
- El teclado no debe tapar el campo con foco ni la acción principal (`imePadding`); la acción sube con el teclado.
