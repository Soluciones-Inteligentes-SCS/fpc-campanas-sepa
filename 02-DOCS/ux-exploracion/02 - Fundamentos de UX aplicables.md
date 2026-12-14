---
tags: [ux, fundamentos, teoria]
---

# 02 — Fundamentos de UX aplicables

← [[00 - Índice de la exploración UX]]

Cada concepto incluye **qué dice la fuente** y **por qué importa en este proyecto**. No son soluciones: son el lente con el que conviene analizar. Los enlaces completos están en [[09 - Fuentes]].

---

## El proceso: doble diamante

El doble diamante alterna fases de abrir opciones (divergir) y de cerrarlas (converger). El primer diamante busca **el problema correcto**; el segundo, **la solución correcta**.

```mermaid
flowchart LR
  subgraph D1[Diamante 1: el problema correcto]
    DESC[Descubrir: investigar y observar] --> DEF[Definir: necesidades y prioridades]
  end
  subgraph D2[Diamante 2: la solución correcta]
    DES[Desarrollar: explorar ideas] --> ENT[Entregar: probar e iterar]
  end
  DEF --> DES
  ENT -.aprendizaje.-> DESC
  AQUI([Estamos aquí]) --> DESC
```

**Aplicación:** el sistema actual se construyó saltando directo al segundo diamante. Esta exploración intenta volver a *Descubrir* y *Definir*.

---

## Los cinco planos de Garrett

Jesse James Garrett (*The Elements of User Experience*) ordena la UX en cinco planos, de lo abstracto a lo concreto. Las decisiones de cada plano dependen de las del plano de abajo.

```mermaid
flowchart BT
  S1["Estrategia: necesidades del usuario y objetivos de la FPC"] --> S2["Alcance: funciones y contenidos"]
  S2 --> S3["Estructura: arquitectura de información y flujos"]
  S3 --> S4["Esqueleto: distribución, navegación, formularios"]
  S4 --> S5["Superficie: color, tipografía, densidad"]
  P1{{"Síntoma: saturación y falta de jerarquía"}} -.se ve en.-> S5
  P2{{"Causa probable: necesidades sin definir"}} -.nace en.-> S1
```

**Aplicación:** si se cambia solo la superficie (colores, espaciado), la saturación vuelve, porque nadie decidió **qué dato es más importante para quién**. La jerarquía visual es la expresión de una jerarquía de prioridades, y esa jerarquía todavía no existe.

---

## Métodos de investigación

Nielsen Norman Group clasifica los métodos en dos ejes: **actitudinal ↔ conductual** (lo que la gente dice frente a lo que hace) y **cualitativo ↔ cuantitativo** (por qué frente a cuánto). La ubicación de cada método es aproximada.

```mermaid
quadrantChart
  title Métodos de investigación UX
  x-axis Cualitativo --> Cuantitativo
  y-axis Actitudinal --> Conductual
  quadrant-1 Qué hacen y cuánto
  quadrant-2 Qué hacen y por qué
  quadrant-3 Qué dicen y por qué
  quadrant-4 Qué dicen y cuánto
  Observación en campo: [0.15, 0.85]
  Prueba de usabilidad: [0.3, 0.75]
  Analítica de uso: [0.85, 0.9]
  Pruebas A-B: [0.9, 0.75]
  Entrevistas: [0.15, 0.2]
  Card sorting: [0.45, 0.35]
  Encuesta SUS: [0.8, 0.2]
  Diario de campo: [0.3, 0.55]
```

**Aplicación:** para el móvil, lo que más rinde es **observar una jornada real** (conductual y cualitativo). Lo que un promotor *dice* que hace en una entrevista suele diferir de lo que *hace* bajo presión, con fila de gente y sin señal. Dimagi (CommCare) llama a esto *"Design under the mango tree"*: diseñar en el lugar donde se trabaja.

---

## Leyes de UX relevantes

Son heurísticas, no leyes estrictas: el propio Jon Yablonski (*Laws of UX*) advierte que el nombre es engañoso.

| Ley | Qué dice | Dónde aparece en este proyecto |
|---|---|---|
| **Hick** | Decidir tarda más cuantas más opciones hay | Elegir entre 1 874 distritos o 16 623 establecimientos; menús de catálogos |
| **Miller** | La memoria de trabajo retiene unos 7 ± 2 elementos; agrupar ayuda | El panorama muestra 5 etapas + 4 KPI + tabla + barras a la vez |
| **Fitts** | Un objetivo es más rápido de tocar cuanto más grande y cercano | Botones de la app usada de pie, con una mano y en exteriores |
| **Jakob** | Los usuarios esperan que tu producto funcione como los que ya conocen | Promotores que usan WhatsApp, Yape o apps del MINSA (HIS, SIHCE) |
| **Tesler** | Cada sistema tiene una complejidad mínima que solo se puede mover | Unos 19 conceptos de dominio: ¿los resuelve el sistema, la sede o el promotor? |
| **Postel** | Sé liberal en lo que aceptas y estricto en lo que entregas | Teléfonos, DNI y nombres escritos de muchas formas en campo |
| **Efecto de posición serial** | Se recuerda mejor lo primero y lo último | El orden de los campos del registro y de las columnas del padrón |

---

## Ver datos: dashboards y visualización

**Mantra de Shneiderman (1996):** *"Overview first, zoom and filter, then details-on-demand"*: primero el panorama, luego acercar y filtrar, y el detalle cuando se pida.

```mermaid
flowchart LR
  O["Panorama: ¿cómo vamos?"] --> Z["Acercar y filtrar: ¿dónde está el problema?"]
  Z --> D["Detalle: ¿quién es y qué hago?"]
  D -.vuelve.-> O
```

**Stephen Few (*Information Dashboard Design*):** un dashboard es *"una sola pantalla con la información necesaria para un trabajo, pensada para monitorear de un vistazo"*. Entre sus errores comunes están: pasar de una pantalla, no resaltar lo importante, el desorden visual inútil y el mal uso del color. Lo más importante debe ser lo más grande y estar en el lugar más prominente.

**Atributos preatentivos (NN/g):** el ojo capta sin esfuerzo la longitud, la posición 2D, el color, el área y el ángulo. La longitud y la posición son las que mejor comunican cantidades, por eso las barras se leen más fácil que los círculos.

**Monitorear no es lo mismo que analizar.** Few distingue los dashboards **operativos** (¿qué hago ahora?), **tácticos** (¿cómo va esta campaña?) y **estratégicos** (¿cómo va el año?). Cada tipo sirve a un actor distinto.

```mermaid
flowchart TD
  Q{¿Qué pregunta responde la pantalla?}
  Q -->|¿Qué hago ahora?| OP[Operativo: coordinador o call center]
  Q -->|¿Cómo va esta campaña?| TA[Táctico: coordinador o jefatura]
  Q -->|¿Cumplimos el año?| ES[Estratégico: dirección o financiador]
```

**Aplicación:** el panorama actual mezcla los tres tipos en la misma pantalla. Ver [[05 - Diagnóstico del portal web actual]].

---

## Ingresar datos: formularios

- **"Una cosa por página" (GOV.UK, Tim Paul, 2015):** dividir el formulario para que cada paso contenga *una* decisión o pregunta. El VA aclara que no significa un campo por página: las preguntas relacionadas pueden ir juntas.
- **Revelación progresiva y escalonada (NN/g):** mostrar primero lo esencial y lo avanzado después. La versión *escalonada* (wizard) funciona cuando los pasos son **independientes**. Falla cuando dependen entre sí y obligan a ir y volver.
- **Open Health Stack de Google (guía de captura de datos):** minimizar el texto libre, usar listas desplegables para muchas opciones y validar con mensajes claros e inmediatos. Compara dos formatos: el **scroll largo** es más rápido de navegar y el **paginado** es más preciso y accesible.
- **Saber por qué se pregunta cada cosa (blog de investigación de GOV.UK):** antes de diseñar una pregunta, saber para qué sirve el dato. Dimagi recomienda lo mismo: definir los objetivos y los datos requeridos antes de escribir preguntas.

```mermaid
flowchart TD
  F{¿Cómo son los pasos del formulario?}
  F -->|Independientes y lineales| W[Escalonado tipo wizard]
  F -->|Dependen entre sí| L[Una página con secciones]
  F -->|Algunos casos raros| PD[Revelación progresiva]
  W --> N1[Ej.: registro de persona en campo]
  L --> N2[Ej.: edición rápida en sede]
  PD --> N3[Ej.: datos de tutor solo si es menor]
```

Los ejemplos de este diagrama ilustran el *criterio*. No son decisiones tomadas.

---

## Trabajo offline y sincronización

Open Health Stack (guía de offline y sync) y web.dev coinciden en lo siguiente:

- Distinguir los estados **sin conexión, sincronizando, falló y sincronizado**.
- Mostrar el estado **solo donde importa**: en las pantallas cuyos datos cambian.
- **No presentar el modo sin conexión como un error**: es el estado normal en campo.
- El peor fallo es el **fallo silencioso**: el usuario cree que guardó y no se sincronizó nunca. Ofrecer *reintentar* y *ver pendientes*.
- Usar lenguaje simple, sin jerga técnica.

```mermaid
stateDiagram-v2
  [*] --> GuardadoLocal: registro completo
  GuardadoLocal --> EnCola: sin conexión
  GuardadoLocal --> Sincronizando: hay conexión
  EnCola --> Sincronizando: vuelve la señal
  Sincronizando --> Sincronizado: servidor confirma
  Sincronizando --> Fallido: error o conflicto
  Fallido --> Sincronizando: reintentar
  Sincronizado --> ConEstadoSEPA: llega el estado SEPA en el pull
  Sincronizado --> [*]
```

---

## Accesibilidad y entorno físico

- **WCAG 2.2, criterio 2.5.8 (AA):** objetivos táctiles de al menos 24×24 px CSS. Android recomienda **48×48 dp**.
- **Contraste:** 4.5:1 para texto normal y 3:1 para texto grande. Al sol, tomarlos como **piso, no como meta**. Probar en exteriores con dispositivos reales.
- **Tipografía:** el sistema ya usa *Atkinson Hyperlegible*, diseñada para baja visión, un buen punto de partida.
- **Alfabetización:** Dimagi recomienda pictogramas y multimedia cuando quien trabaja o es atendido tiene baja alfabetización.

---

## Marcos para nombrar necesidades

**Job stories (Alan Klement / Intercom):**
> *Cuando* [situación], *quiero* [motivación], *para* [resultado esperado].

A diferencia de la historia de usuario, que gira en torno a la persona, la job story gira en torno a la **situación**. Encaja con este proyecto porque la misma persona (el coordinador) tiene trabajos muy distintos según el momento. Se construyen a partir de entrevistas, no de suposiciones. Ver [[03 - Actores, interesados y necesidades]].

**Service blueprint (NN/g):** mapa por capas de un servicio. La **línea de visibilidad** separa lo que ve la persona atendida (frente) de lo que no ve (trastienda). Se recomienda mapear primero las acciones de frente y luego bajar por columnas. Ver [[04 - Servicio de punta a punta]].

**Principios de Desarrollo Digital (revisión 2024):** *Entender el ecosistema existente* (conectividad, costo, alfabetización digital, infraestructura), *Diseñar con las personas* (conversación, observación y co-creación) y *Diseñar para la inclusión*.
