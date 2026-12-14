---
tags: [ux, servicio, blueprint, journey]
---

# 04 — Servicio de punta a punta

← [[00 - Índice de la exploración UX]]

La web y la app no son dos productos: son **dos ventanas a un mismo servicio**. Para entender dónde se rompe la experiencia hay que mirar el servicio completo, desde que se planifica una campaña hasta que una persona entra al Programa SEPA.

## Service blueprint (hipótesis)

Las capas van de arriba (lo que ve la persona atendida) hacia abajo (lo que no ve). La **línea de visibilidad** separa frente y trastienda.

```mermaid
flowchart LR
  subgraph L1[Persona atendida]
    direction LR
    a1[Se entera de la campaña] --> a2[Hace la fila] --> a3[Da sus datos y firma] --> a4[Recibe la prueba] --> a5[Espera el resultado] --> a6[Recibe la llamada SEPA] --> a7[Se enrola o no]
  end
  subgraph L2[Frente: promotor en campo]
    direction LR
    b1[Convoca con el EESS] --> b2[Abre la jornada] --> b3[Registra en la app] --> b4[Toma consentimiento y firma] --> b5[Marca los exámenes]
  end
  subgraph LV[Línea de visibilidad]
    lv[ ]
  end
  subgraph L3[Trastienda: sede FPC]
    direction LR
    c1[Planifica la campaña] --> c2[Publica en la app] --> c3[Revisa el padrón] --> c4[Carga resultados de laboratorio] --> c5[Deriva a SEPA]
  end
  subgraph L4[Trastienda: call center SEPA]
    direction LR
    d1[Recibe la cola] --> d2[Llama] --> d3[Registra el resultado]
  end
  subgraph L5[Soporte: sistemas]
    direction LR
    e1[Catálogos y EESS] --> e2[Sync pull] --> e3[Sync push] --> e4[Estado SEPA]
  end
  c2 --> e2 --> b2
  b3 --> e3 --> c3
  c5 --> d1
  d3 --> e4
  a3 -.-> b3
  a6 -.-> d2
```

### Puntos de dolor probables (marcados en el blueprint)

| # | Momento | Riesgo | Tipo |
|---|---|---|---|
| D1 | b3 Registro en la app | Lentitud: la fila crece y se sacrifica calidad del dato | Velocidad |
| D2 | b3 → e3 Sync push | El registro no llega y nadie se entera (fallo silencioso) | Confianza |
| D3 | a5 → c4 Resultado | Muchos exámenes (PAP, VPH, mamografía) dan resultado **días después**. ¿Quién lo ingresa y dónde? | Traspaso |
| D4 | c5 Derivación | Teléfono equivocado o incompleto: SEPA no puede contactar | Calidad |
| D5 | d3 → e4 Resultado SEPA | ¿Quién registra el enrolamiento o el rechazo? La web solo tiene «Marcar enrolado» | Traspaso |
| D6 | c1 Planificación | 35 campos en un solo modal para crear una campaña | Carga cognitiva |

> [!question] D3 es crítico
> El `RecordDto` tiene `screeningResult` y `testTaken`, pero las pruebas de laboratorio y de imagen no dan resultado en el momento. **¿El resultado lo registra el promotor después, el coordinador desde la web o lo trae un laboratorio?** La respuesta cambia dónde debe vivir la tarea "registrar resultado".

## Viaje del promotor en una jornada (hipótesis)

Puntuación de 1 (muy mal) a 5 (muy bien), según cómo se sentiría probablemente en cada paso. **Hay que validarla observando una jornada real.**

```mermaid
journey
  title Una jornada de campaña para el promotor
  section Antes
    Revisar la campaña asignada: 3: Promotor
    Sincronizar con señal en la sede: 3: Promotor
    Viajar al punto de atención: 2: Promotor
  section Durante
    Abrir la jornada: 4: Promotor
    Registrar a la primera persona: 3: Promotor
    Registrar con fila larga: 1: Promotor
    Leer y firmar el consentimiento: 2: Promotor, Persona
    Aplicar la encuesta: 2: Promotor, Persona
    Corregir un dato mal escrito: 2: Promotor
    Registrar a un menor con tutor: 2: Promotor, Persona
  section Después
    Cerrar la jornada: 4: Promotor
    Buscar señal para sincronizar: 1: Promotor
    Confirmar que todo se envió: 2: Promotor
```

## Ciclo de vida de un registro

Se reconstruyó con los enums de `shared/mobile-dtos.ts` (`ConsentStatusType`, `ScreeningResultType`, `RemoteSepaStatusType`) y con el manual. **Cada estado es algo que alguien tiene que poder ver y, a veces, cambiar.**

```mermaid
stateDiagram-v2
  [*] --> Borrador: promotor inicia
  Borrador --> ConsentPendiente: datos básicos
  ConsentPendiente --> Rechazado: REFUSED
  ConsentPendiente --> Firmado: SIGNED
  Rechazado --> [*]
  Firmado --> SoloSensibilizacion: ficha AWARENESS
  Firmado --> PruebaTomada: testTaken
  SoloSensibilizacion --> [*]
  PruebaTomada --> ResultadoPendiente
  ResultadoPendiente --> Negativo: NEGATIVE
  ResultadoPendiente --> Sospechoso: SUSPECTED
  ResultadoPendiente --> Positivo: POSITIVE
  Negativo --> [*]
  Sospechoso --> PorDerivar: appliesSepa
  Positivo --> PorDerivar: appliesSepa
  PorDerivar --> EnviadoSEPA: SENT
  EnviadoSEPA --> Enrolado: ENROLLED
  EnviadoSEPA --> RechazadoSEPA: REJECTED
  Enrolado --> [*]
  RechazadoSEPA --> [*]
```

**Observaciones:**
- Hay unos **14 estados posibles**. La web los colapsa en filtros («Sospechoso o positivo», «Requieren contacto», «Por enviar a SEPA»…) cuyos nombres no coinciden uno a uno con los estados. Es una fuente de confusión.
- `ResultadoPendiente` no tiene nombre propio en el sistema actual, pero según D3 podría ser el estado **más poblado**.
- Los estados de trastienda (`EnviadoSEPA`, `Enrolado`) le llegan al promotor por el `pull` (`RecordStatusDto`). ¿Al promotor le sirve saberlo? Puede motivarlo: el estudio de CommCare en India vio que el reconocimiento social motivaba a los trabajadores.

## Secuencia de sincronización actual

```mermaid
flowchart TD
  L[Login con email y contraseña] --> O[Verificar OTP por correo]
  O --> T[Recibe access y refresh token]
  T --> P[GET sync pull: campañas, tamizajes, encuestas, consentimientos y estados]
  P --> W[PUT workday: abre jornada]
  W --> R[PUT record por cada persona]
  R --> S[PUT firma]
  R --> A[PUT audio]
  R --> D[POST derivación SEPA desde el móvil]
  W --> C[PUT workday: cierra jornada]
```

> [!note] Implicancia de UX
> El login necesita un **OTP por correo**. En campo y sin señal, ¿cuánto dura la sesión? Si expira a mitad de la jornada y no hay señal para recibir el OTP, el promotor queda bloqueado. Es una restricción de seguridad con un impacto directo en la experiencia.
