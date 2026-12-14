---
tags: [ux, contexto]
---

# 01 — Contexto y objetivos del proyecto

← [[00 - Índice de la exploración UX]]

## Qué es el sistema

La **Fundación Peruana de Cáncer (FPC)** organiza campañas preventivas: jornadas de tamizaje (pruebas de detección) y de sensibilización (charlas y encuestas), en centros de salud y comunidades de las 25 regiones. Las personas con resultado sospechoso o positivo se derivan al **Programa SEPA**, que las acompaña (navegación de pacientes) por medio de un call center.

El sistema tiene tres piezas:

| Pieza | Quién la usa | Para qué |
|---|---|---|
| **Portal web** (Next.js) | Sede: administradores, coordinadores, jefaturas | Planificar campañas, ver el padrón, derivar a SEPA, mantener catálogos |
| **App Android** `pe.fpc.campanas` | Promotores en campo | Abrir la jornada, registrar personas, pedir el consentimiento, aplicar encuestas, sincronizar |
| **API** (Express) | Ambas | Sincronizar datos (pull/push), autenticar con OTP |

**Objetivo declarado:** que en la web y en el móvil sea fácil **observar datos** e **ingresar información de forma coherente**.

## Ecosistema

```mermaid
flowchart LR
  subgraph Campo
    P[Promotor] --> APP[App Android offline]
    B[Persona atendida] -.consentimiento y datos.-> P
  end
  subgraph Sede FPC
    C[Coordinador] --> WEB[Portal web]
    J[Jefatura] --> WEB
    A[Administrador] --> WEB
  end
  subgraph SEPA
    CC[Call center SEPA] --> ENR[Enrolamiento]
  end
  subgraph Externos
    EESS[16 623 establecimientos de salud]
    CECO[Financiadores por CECO]
  end
  APP <-->|sync pull y push| API[(API y base de datos)]
  WEB <--> API
  WEB -->|derivación| CC
  CC -.estado SEPA.-> API
  EESS -.catálogo territorial.-> API
  CECO -.vínculo financiero.-> WEB
```

> [!question] Por validar
> No sabemos si el call center SEPA usa este portal, otra herramienta o una hoja de cálculo. Tampoco sabemos si los financiadores (MSD, ASPERSUD…) reciben reportes. Las dos cosas cambian quién "observa datos". Ver [[08 - Puntos clave, riesgos y preguntas abiertas]].

## Modelo de dominio (simplificado)

Sale de `shared/mobile-dtos.ts` y del manual de usuario. Sirve para ver **cuántos conceptos** maneja el usuario, que es una fuente directa de carga cognitiva.

```mermaid
erDiagram
  CAMPANA ||--o{ ACTIVIDAD_DIA : "caravana tiene"
  CAMPANA }o--|| CECO : "financiada por"
  CAMPANA }o--|| TIPO_CAMPANA : "es de"
  CAMPANA ||--o{ TAMIZAJE : "incluye"
  CAMPANA ||--o{ ENCUESTA : "aplica"
  CAMPANA }o--|| UBICACION : "se realiza en"
  UBICACION }o--|| ESTABLECIMIENTO : "referente"
  TAMIZAJE ||--o{ EXAMEN : "contiene"
  JORNADA ||--o{ REGISTRO : "agrupa"
  CAMPANA ||--o{ REGISTRO : "recibe"
  REGISTRO ||--o| CONSENTIMIENTO : "requiere"
  REGISTRO ||--o{ RESPUESTA : "responde"
  REGISTRO ||--o| DERIVACION_SEPA : "puede generar"
  REGISTRO }o--|| FICHA : "usa formato"
```

Conceptos que el usuario tiene que entender: **campaña, tipo, caravana, actividad diaria, intervención, tamizaje, examen, encuesta, CECO, ubicación (región → provincia → distrito → centro poblado), establecimiento, ficha (adulto / pediátrica / sensibilización), jornada, registro, consentimiento, resultado, seguimiento, derivación y estado SEPA**. Son unos 19. Ver la [[02 - Fundamentos de UX aplicables#Leyes de UX relevantes|ley de Tesler]]: esa complejidad no desaparece, solo puede moverse de lugar.

## El embudo clínico SEPA

Es el **corazón del negocio**: el motivo por el que existe el sistema.

```mermaid
flowchart LR
  E1[Participantes abordados] --> E2[Con prueba clínica]
  E2 --> E3[Sospecha o diagnóstico]
  E3 --> E4[En cola de contacto SEPA]
  E4 --> E5[Enrolados en SEPA]
  E1 -.solo sensibilización.-> X1((sale del embudo))
  E2 -.negativo.-> X2((sale del embudo))
  E4 -.rechaza o no contactable.-> X3((pérdida))
```

> [!important] Por qué importa para la UX
> Cada flecha del embudo es un **traspaso entre personas** (promotor → coordinador → call center). En salud, las pérdidas ocurren en los traspasos. Una pregunta de diseño clave, sin resolver todavía, es **quién es responsable de cada traspaso y cómo se entera de que tiene algo pendiente**. Ver [[04 - Servicio de punta a punta]].

## Restricciones de negocio conocidas

- **Contrato con el APK:** los DTO de `shared/mobile-dtos.ts` no se pueden cambiar sin coordinación (`REVIEW.md`). Esto limita qué datos puede capturar la app sin una nueva versión.
- **Catálogos cerrados:** el manual dice que los formularios evitan la opción «Otros». Ayuda a la coherencia de los datos, pero obliga a mantener los catálogos al día.
- **Datos sensibles de salud:** hay consentimiento informado (adulto y tutor), firma y audio. Aplica la Ley 29733 de protección de datos personales.
- **Territorio grande:** 25 regiones, 196 provincias, 1 874 distritos y 16 623 establecimientos. Elegir una ubicación es una tarea con muchísimas opciones (ver la ley de Hick).
