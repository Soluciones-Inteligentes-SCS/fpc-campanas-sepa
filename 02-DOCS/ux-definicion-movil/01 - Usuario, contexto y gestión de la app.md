---
tags: [ux, movil, usuarios, estrategia]
---

# 01 — Usuario, contexto y gestión de la app

← [[00 - Índice de la definición UX móvil]]

Plano de **estrategia**. Una sola persona usa la app; otra la configura sin tocarla.

## El promotor (usuario de la app)

| | |
|---|---|
| **Quién** | Promotora, promotor o voluntario de la FPC. Registra todo, también la parte clínica (D10) |
| **Dónde** | De pie, en un local comunal, una plaza o un establecimiento de salud. Hay una fila de participantes, sol, ruido y señal intermitente |
| **Con qué** | Su **teléfono personal** de gama baja, unos 360 dp de ancho, con frecuencia con una sola mano libre |
| **Cuánto** | Decenas de participantes por jornada; en caravana, varios días y lugares seguidos |
| **Qué quiere** | Atender a la persona que tiene delante sin hacerla esperar, y saber al final del día que todo llegó |
| **Qué le frustra** | Pasos que no aplican, campos obligatorios que no conoce en el momento (el resultado de un PAP), quedar bloqueado sin señal, no saber si lo que registró se envió, tener que rehacer todo para corregir un número |

### Escenarios

| # | Escenario | Lo que la app debe hacer |
|---|---|---|
| E1 | **La fila.** Llega la siguiente persona; hay 20 detrás | Un toque desde Hoy para empezar; la campaña y la actividad ya están elegidas; guardar y empezar el siguiente sin volver |
| E2 | **La persona vuelve.** Alguien atendido ayer en la caravana vuelve hoy para otra prueba | Al escribir su documento aparece; se abre su ficha y se agrega lo de hoy, sin duplicar |
| E3 | **El número equivocado.** Al final del día nota que un celular tiene un dígito mal | Buscar, abrir la ficha, tocar Contacto, corregir, listo. No importa si el día ya terminó |
| E4 | **Sin señal todo el día.** Caravana en zona rural | Todo funciona; el estado de envío dice «Sin conexión · 34 por enviar» sin alarmar; al llegar a señal se envía solo |
| E5 | **El resultado llega después.** El IVAA sale al rato; el PAP, semanas después | Guardar con «Resultado pendiente»; agregar el IVAA desde la ficha; el PAP lo carga la sede con lo que envía el médico |
| E6 | **¿Qué pasó con la señora del positivo?** | Seguimiento muestra su avance en SEPA (en revisión, enviado, contactado, paciente activo, no enrolado) |
| E7 | **Un menor.** Llega una niña con su madre | La app pide acompañante (nombre, parentesco, celular) y la firma del acompañante; el celular del acompañante es el de contacto |
| E8 | **No acepta.** La persona no quiere participar o no autoriza el contacto | Se registra la negativa con respeto, sin pedir más datos, y cuenta como abordada |

## La sede (gestiona la app desde la web)

El coordinador **nunca usa la app**, pero decide todo lo que la app muestra. Por eso la app no necesita actualizarse cuando cambia una campaña.

```mermaid
flowchart LR
  subgraph Web["Portal web (coordinador)"]
    C1[Crea la campaña<br/>tipo, financiador, ficha]
    C2[Define actividades<br/>día, fechas, lugar, establecimiento]
    C3[Por actividad: pruebas, encuestas,<br/>consentimiento sí/no, resultados sí/no]
    C4[Marca «Visible en la app»]
    C5[Configuración: catálogo de cáncer y pruebas,<br/>encuestas, plantillas de consentimiento]
    C6[Usuarios: crea cuentas de promotor]
  end
  subgraph App["App (promotor)"]
    A1[Ve la campaña y sus actividades]
    A2[El registro arma sus pasos<br/>según la actividad]
    A3[Registra y corrige]
  end
  subgraph Sede["Portal web (después)"]
    S1[Participantes: revisa lo que llega]
    S2[Confirma derivaciones a SEPA]
    S3[Importa resultados del médico]
  end
  C1 --> C2 --> C3 --> C4 --> A1 --> A2 --> A3 --> S1 --> S2
  C5 --> A2
  C6 --> App
  S3 -.resultado visible en la ficha.-> App
  S2 -.avance visible en Seguimiento.-> App
```

### Qué controla cada ajuste de la web en la app

| Ajuste en la web | Efecto en la app |
|---|---|
| `visibleApp` y estado «Activa» | La campaña aparece en Campañas y se puede registrar en ella |
| Ficha (`ADULT`, `CHILD`, `AWARENESS`) | Campos de identidad: infantil pide acompañante, peso y talla; sensibilización no pide seguro |
| Actividad: fechas | Qué actividad se preselecciona hoy |
| Actividad: lugar y establecimiento | Qué ve el promotor como «dónde estoy» y qué se guarda en el registro |
| Actividad: `registroBeneficiarios` | Si es falso, la actividad se ve pero no se registra en ella (charla sin padrón) |
| Actividad: `consentimiento` | Si es verdadero, el registro incluye el paso de consentimiento |
| Actividad: pruebas (`screenings`) | Paso Pruebas con esas pruebas; sin pruebas no hay paso |
| Actividad: `resultados` | Si es verdadero, cada prueba admite resultado en campo; si es falso, el resultado solo llega desde la web |
| Actividad: encuestas (`surveyIds`) | Paso Encuesta con esas preguntas, en ese orden |
| Plantillas de consentimiento | Texto simple y texto legal; la versión se guarda sola |

## Matriz de permisos en la app

| Acción | Promotor |
|---|---|
| Ver campañas publicadas y sus actividades | Sí |
| Ver el padrón de esas campañas | Sí, con datos mínimos de contacto (sin firma, sin audio de otros) |
| Registrar un participante | Sí, en actividades con registro |
| Editar una sección de cualquier participante del padrón | Sí, salvo lo que bloquee el servidor (ver [[03 - Arquitectura y navegación de la app#Reglas de edición|reglas de edición]]) |
| Cargar un resultado en campo | Solo si la actividad tiene `resultados` |
| Derivar a SEPA o cambiar un caso en SEPA | No. Lo hace la sede |
| Borrar un participante | No. Se pide a la sede |
