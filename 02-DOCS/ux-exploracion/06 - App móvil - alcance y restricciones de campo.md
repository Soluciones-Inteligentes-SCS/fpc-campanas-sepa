---
tags: [ux, movil, campo, registro]
---

# 06 — App móvil: alcance y restricciones de campo

← [[00 - Índice de la exploración UX]]

> [!info] Fuente
> El repositorio no tiene el código de la app. Lo que sigue sale de los contratos de `shared/mobile-dtos.ts` (obtenidos por ingeniería inversa del APK) y de las rutas `/api/mobile/*`. Describe **lo que la app puede intercambiar con el servidor**, no necesariamente cómo lo presenta hoy.

## Lo que la app ya soporta (según los contratos)

```mermaid
mindmap
  root((App pe.fpc.campanas))
    Acceso
      Login con email y contraseña
      OTP por correo
      Reenviar OTP
      Cerrar sesión
    Descarga de catálogos
      Campañas visibles en móvil
      Tipos de cáncer y exámenes
      Encuestas y preguntas
      Plantillas de consentimiento
      Estados SEPA de mis registros
    Jornada
      Abrir jornada por dispositivo
      Cerrar jornada
    Registro de persona
      Ficha adulto
      Ficha pediátrica con tutor
      Ficha de sensibilización
      Exámenes tomados
      Resultado y seguimiento
      Respuestas de encuesta
      Observación por texto
    Consentimiento
      Firma propia o de tutor
      Versión de plantilla
      Firma como imagen
    Extras
      Audio con transcripción
      Derivación SEPA desde campo
```

## Qué datos pide el registro de una persona

Campos de `RecordDto` que **ingresa o decide una persona**, sin contar los IDs técnicos ni las fechas automáticas:

```mermaid
treemap
"Registro de persona: unos 23 datos"
    "Identidad y contacto"
        "DNI": 1
        "Nombre completo": 1
        "Teléfono": 1
        "Sexo": 1
        "Edad": 1
        "Seguro SIS, EsSalud u otro": 1
    "Medidas"
        "Peso": 1
        "Talla": 1
    "Contactos adicionales"
        "Nombre del tutor": 1
        "Contacto extra": 1
        "Teléfono extra": 1
    "Clínico"
        "Síntomas previos": 1
        "Se tomó la prueba": 1
        "Exámenes tomados": 1
        "Resultado": 1
        "Indicación médica": 1
        "Seguimiento": 1
        "Aplica SEPA": 1
        "Observación": 1
    "Encuesta"
        "Respuestas por pregunta": 1
    "Consentimiento"
        "Estado": 1
        "Nombre de quien firma": 1
        "Rol propio o tutor": 1
```

> [!question] Preguntas que abre este inventario
> - ¿**Todos** estos datos se capturan en el mismo momento? Probablemente no: el resultado de un PAP o de una mamografía llega días después (ver [[04 - Servicio de punta a punta#Puntos de dolor probables (marcados en el blueprint)|D3]]).
> - ¿Cuáles son **obligatorios** para que el registro sirva a SEPA? Como mínimo: DNI, nombre, teléfono y consentimiento.
> - ¿Peso y talla se usan para algo, o se piden "por si acaso"? GOV.UK y Dimagi coinciden: **saber para qué sirve cada dato antes de pedirlo**.

## Cómo cambia el registro según la ficha

El servidor deduce la ficha (`form`) a partir de los tamizajes de la campaña. Cada ficha implica un camino distinto:

```mermaid
flowchart TD
  C[Campaña seleccionada] --> F{Tipo de ficha}
  F -->|ADULT| A[Firma la propia persona]
  F -->|CHILD| N[Menor: requiere tutor y firma del tutor]
  F -->|AWARENESS| S[Sin prueba clínica, solo encuesta]
  A --> X[Exámenes y resultado]
  N --> X
  S --> E[Respuestas de encuesta]
  X --> E
  E --> G[Guardar en el dispositivo]
```

## El entorno de campo en Perú

```mermaid
xychart
  title "Hogares rurales con acceso a internet en Perú (Osiptel), %"
  x-axis ["2019", "2024"]
  y-axis "Porcentaje" 0 --> 100
  bar [41.5, 83]
```

- **Cobertura móvil:** al cierre de 2025, el **86.02 % del área poblada** tenía cobertura garantizada en al menos una tecnología (Osiptel). Se mide por **área**, no por localidad.
- **Localidades:** según una presentación del MTC (con datos de 2023), la mayoría de las localidades **sin cobertura reportada** de 4G, 5G o fibra son rurales (99.7 %).
- **Implicancia:** las caravanas van justamente a zonas alejadas. Hay que asumir que **trabajar sin conexión es el estado normal**, no la excepción. El piloto con ODK en Liberia rural llegó a diseñar la sincronización **evitando la red celular** a propósito.

### Restricciones físicas y humanas (hipótesis por observar)

| Factor | Pregunta de investigación | Por qué importa |
|---|---|---|
| Luz solar | ¿Se trabaja al aire libre? | El contraste mínimo de WCAG no basta al sol |
| Una mano | ¿Sostienen el equipo y un formulario o una muestra a la vez? | Tamaño y alcance de los controles (ley de Fitts) |
| Dispositivo | ¿Celular propio, tableta institucional o compartido? | Tamaño de pantalla, sesión y privacidad |
| Batería | ¿Cuántas horas dura una jornada? ¿Hay dónde cargar? | Consumo de la app y de la sincronización |
| Idioma | ¿Hay zonas quechua o aimara hablantes? | El consentimiento debe entenderse; el audio puede ayudar |
| Alfabetización | ¿La persona atendida lee el consentimiento o se lo leen? | Existe `plainText` además de `legalText` en la plantilla |
| Volumen | ¿Cuántas personas por jornada y por promotor? | Define cuánto pesa cada segundo del registro |
| Sesión | ¿Qué pasa si el token expira sin señal para recibir el OTP? | Bloqueo total en campo |

## Espacio de funcionalidades por explorar

No son propuestas: son **preguntas sobre qué podría necesitar la app**. Cada una se valida con usuarios antes de considerarla. La ubicación en el gráfico es una estimación.

```mermaid
quadrantChart
  title Funcionalidades candidatas, valor y certeza estimados
  x-axis Poca evidencia de necesidad --> Mucha evidencia
  y-axis Poco valor estimado --> Mucho valor estimado
  quadrant-1 Validar primero
  quadrant-2 Investigar
  quadrant-3 Postergar
  quadrant-4 Confirmar alcance
  Ver pendientes de envío: [0.8, 0.85]
  Buscar persona ya registrada: [0.6, 0.8]
  Editar un registro guardado: [0.65, 0.75]
  Autocompletar por DNI: [0.4, 0.7]
  Registrar resultado diferido: [0.45, 0.85]
  Resumen de mi jornada: [0.35, 0.45]
  Ver estado SEPA de mis casos: [0.3, 0.5]
  Formulario en papel de respaldo: [0.5, 0.4]
  Audio para observaciones: [0.25, 0.35]
  Metas por promotor: [0.15, 0.3]
```

### Notas sobre algunas candidatas

- **Autocompletar por DNI (RENIEC):** el SIHCE del MINSA consulta RENIEC por servicio. El acceso formal requiere un **convenio con RENIEC o un intermediario acreditado**, y la consulta necesita conexión, lo que choca con el trabajo offline. Además aplica la Ley 29733. Es valioso, pero tiene restricciones legales y técnicas por verificar.
- **Buscar persona ya registrada:** evita duplicados si alguien vuelve otro día de la caravana. Requiere decidir qué datos de otras personas guarda el dispositivo, lo que es una cuestión de privacidad.
- **Ver pendientes de envío:** es la contramedida al **fallo silencioso** que señalan Open Health Stack y la guía offline de web.dev.
- **Formulario en papel de respaldo:** la web ya imprime encuestas. ¿Existe hoy un flujo de papel → Excel → importación? Si existe, es un **competidor real** de la app y conviene entender por qué se usa.

## Lo que significa "registrar y editar debe ser sumamente sencillo"

Para que esa meta se pueda medir, conviene traducirla a criterios observables, y fijar el número en la investigación, no antes:

| Criterio | Cómo se mediría |
|---|---|
| Tiempo por registro | Cronometrar en jornada real, del inicio al guardado |
| Errores por registro | Teléfonos o DNI inválidos detectados después en sede |
| Correcciones | Cuántos registros se editan después y por quién |
| Abandono | Registros iniciados y no terminados |
| Confianza | ¿El promotor sabe sin dudar si su trabajo se envió? |
| Usabilidad percibida | Cuestionario SUS: el estudio eNav obtuvo ≈75 como referencia de "aceptable" |
