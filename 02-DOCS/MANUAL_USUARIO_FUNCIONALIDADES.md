# Manual de Usuario
**Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA**  
**Fundación Peruana de Cáncer**  
**Versión:** 1.0  

---

## 1. Introducción

El presente documento describe el funcionamiento del **Módulo de Gestión de Campañas Preventivas y Derivación al Programa SEPA** de la Fundación Peruana de Cáncer.

La plataforma permite a los equipos de coordinación planificar campañas de salud y caravanas regionales, consolidar el padrón de personas atendidas en campo, registrar los resultados de cada prueba preventiva y derivar oportunamente al **Programa SEPA** a los pacientes que presentan sospecha o diagnóstico positivo para su acompañamiento especializado.

Asimismo, las campañas que se marcan como visibles para campo quedan disponibles automáticamente en el aplicativo móvil que utilizan los promotores durante las jornadas.

---

## 2. Organización General de la Pantalla

Al ingresar al sistema, la parte superior muestra el encabezado institucional con el indicador de campañas activas en campo y la barra de navegación con las **cinco secciones operativas**:

1. **Panorama y embudo SEPA**: Indicadores generales de gestión, avance del embudo de atención y cobertura por tipo de cáncer.
2. **Campañas**: Registro, configuración territorial, edición e impresión de encuestas de campañas estándar y caravanas por días.
3. **Padrón y derivación SEPA**: Listado de beneficiarios atendidos, resultados de pruebas, carga desde plantillas Excel y envío de casos al Programa SEPA.
4. **Cobertura territorial**: Mapa interactivo de establecimientos de salud a nivel nacional.
5. **Catálogos y mantenimiento**: Administración de usuarios, tipos de campaña, pruebas de tamizaje, vínculos financieros y encuestas.

---

## 3. Operación por Sección

### 3.1 Panorama y Embudo SEPA

Esta vista ofrece a las jefaturas y coordinadores un resumen actualizado del impacto de las campañas y del flujo de derivación de pacientes.

#### Embudo de campaña y derivación al Programa SEPA
El cuadro central presenta seis indicadores que se pueden consultar por campaña:
1. **Participantes abordados**: Total de personas registradas en jornadas de tamizaje y charlas de sensibilización.
2. **Con prueba clínica**: Personas a las que se les realizó al menos un examen preventivo.
3. **Sospecha o diagnóstico**: Pacientes cuyos resultados requieren contacto prioritario y seguimiento médico.
4. **Derivaciones recibidas** incluye todos los envíos aceptados por SEPA.
5. **Contacto efectivo** requiere una fecha de primer contacto.
6. **Pacientes activos** cuenta nuevos enrolamientos atribuidos que siguen activos. SEPA puede enrolar sin haber informado una fecha de primer contacto.

Debajo del embudo se muestran cuatro indicadores resumidos:
- **Campañas activas / históricas**
- **Fichas individuales en padrón**
- **Casos que requieren contacto**
- **Tasa de enrolamiento SEPA**

#### Cuadros complementarios y accesos directos
- **Campañas recientes**: Muestra las últimas campañas registradas con su modalidad, ubicación, estado y número de participantes.
- **Población abordada por tipo de cáncer**: Presenta la distribución acumulada de personas atendidas según la línea preventiva (*Mama, Cuello Uterino, Próstata, Colon, Piel e Infantil*).
- **Botón `Revisar casos con sospecha`**: Dirige directamente al padrón filtrando a todas las personas que tienen hallazgos pendientes de atención.
- **Botón `+ Nueva campaña`**: Abre de inmediato la ventana de creación de una campaña.

---

### 3.2 Campañas

En esta sección se administran todas las jornadas preventivas de la institución.

#### Búsqueda y filtrado
La barra superior cuenta con:
- Un buscador por **nombre de campaña, código, distrito o región**.
- Un selector por **tipo de campaña** (*Campaña de salud, Caravanas, Ferias multisectoriales, Sensibilización y Charlas*).
- El botón **`Limpiar filtros`**, que aparece al aplicar cualquier criterio y permite restablecer la vista completa de todas las campañas con un solo clic.

#### Cómo registrar una nueva campaña (`+ Nueva campaña`)
Al pulsar **`+ Nueva campaña`** (o **`Editar`** en una fila existente), se completan primero los datos generales:
- **Tipo de campaña**: Define la modalidad operativa.
- **Vínculo financiero (CECO / Proyecto)**: Asocia la campaña al fondo o proyecto correspondiente (por ejemplo, *804 · ASPERSUD*, *802 · MSD*, *801 · FPC*).
- **Nombre de la campaña**: Denominación oficial de la jornada.
- **Mostrar en la aplicación móvil**: Si se marca esta casilla, la campaña se publica en las tabletas de los promotores. El sistema identifica automáticamente el público objetivo de la ficha (*Adulto*, *Pediátrico*, *Adulto y Pediátrico* o *Sensibilización*) según los tamizajes seleccionados.

A continuación, el formulario se adapta según si se trata de una **Campaña estándar** o de una **Caravana**:

##### A. Registro de una Campaña Estándar
1. **Intervención y Tamizajes**:
   - Marque **Tamizaje** y/o **Sensibilización y Concientización**.
   - Si marcó *Tamizaje*, seleccione los tipos de cáncer a evaluar (*Cuello Uterino, Mama, Próstata, Colon, Infantil, Piel*) y marque las pruebas específicas dentro de cada uno (*PAP, Prueba VPH, IVAA, Mamografía, Ecografía de mama, PSA, FIT*, etc.).
   - Si marcó *Sensibilización y Concientización*, elija una o varias encuestas aplicables.
2. **Configuración territorial, Centro de salud y Fechas**:
   - Seleccione **Región**, **Provincia** y **Distrito** (el catálogo está alineado con las 25 regiones y los establecimientos del mapa territorial).
   - Ingrese el **Centro poblado** si corresponde.
   - Seleccione el **Centro de salud referente** de la provincia/distrito elegido.
   - Defina las **Fechas de inicio y fin** y las opciones de *Registro de beneficiarios*, *Consentimiento* y *Resultados*.

##### B. Registro de una Caravana (Organización detallada por días)
Cuando se selecciona el tipo **Caravanas**, la campaña se organiza mediante bloques diarios independientes (**Actividad 1 · Día 1**, **Actividad 2 · Día 2**, etc.).

En **cada día de la caravana** se configura su propio detalle operativo:
- **Día y nombre de la actividad** (por ejemplo, *Día 1: Campaña médica de descarte*, *Día 2: Charla preventiva comunitaria*).
- **Intervención del día**: *Tamizaje* y/o *Sensibilización y Concientización*.
- **Pruebas de tamizaje del día**: Selección de tipos de cáncer y exámenes específicos que se realizarán en esa fecha.
- **Encuestas del día**: Cuestionarios que se aplicarán en esa jornada.
- **Ubicación y centro de salud del día**: Región, Provincia, Distrito, Centro poblado y Centro de salud referente donde se ubicará la caravana en esa fecha.
- **Fechas de inicio y fin de la actividad** y opciones de registro, consentimiento y resultados.

Para añadir más jornadas al itinerario, pulse **`+ Agregar actividad diaria`**. Para eliminar una jornada, pulse **`Quitar día`** en la esquina superior del bloque correspondiente.

#### Consulta de detalle e impresión de encuestas (`Ver detalle`)
Al hacer clic en **`Ver detalle`** en cualquier campaña:
- **Pestaña Resumen**: Muestra la ficha consolidada de la campaña y las encuestas asignadas. Al pulsar **`Previsualizar / Imprimir`**, se genera el formato oficial imprimible con el logotipo de la Fundación Peruana de Cáncer y las casillas de respuesta para aplicación en papel cuando sea necesario.
- **Pestaña Actividades**: En el caso de las Caravanas, muestra el cronograma detallado día por día con sus pruebas, lugares y establecimientos de salud.

---

### 3.3 Padrón y Derivación SEPA

Esta sección concentra a todas las personas atendidas en las campañas, ya sea que hayan sido registradas desde las tabletas en campo o incorporadas mediante carga de archivos en oficina.

#### Filtros y restablecimiento de vista
En la barra de herramientas puede filtrar por:
- **Campaña**: Permite elegir una campaña específica o seleccionar **«Todas las campañas»** para visualizar el padrón completo.
- **Buscador rápido**: Filtra por número de **DNI, nombres o teléfono**.
- **Estado clínico / SEPA**:
  - *Todos los estados*
  - *Sospechoso o positivo*
  - *Requieren contacto*
  - *Por enviar a SEPA*
  - *Enviado a SEPA*
  - *Enrolados SEPA*
- **Botón `Limpiar filtros`**: Restablece de inmediato todos los selectores y el buscador para volver a mostrar la totalidad de los registros sin restricciones.

#### Derivación de pacientes al Programa SEPA
1. En **Por derivar**, use **Completar datos** para resolver faltantes. Adjunte la firma PNG con nombre del firmante y fecha de Lima.
2. Seleccione fichas elegibles y pulse **Derivar a SEPA**. Verifique los datos personales, el resultado y las campañas antes de confirmar el envío.
3. **En cola** indica que falta el recibo. Si el servicio cae, el sistema reintenta automáticamente. En **No se pudo derivar** revise el motivo antes de reintentar.
4. En **En SEPA**, despliegue los intentos para consultar las fechas, historial y resultado. La confirmación de enrolamiento llega de SEPA.
5. Para corregir el celular en SEPA utilice la acción de la derivación. Un cierre por datos incorrectos permite solicitar reapertura tras corregir el contacto. La anulación exige motivo. Si cambia la revisión, actualice la ficha antes de continuar.

#### Edición de resultados de un beneficiario (`Editar`)
Al pulsar **`Editar`** en la fila de un paciente, se abre una ventana donde el coordinador puede actualizar:
- El resultado individual de cada prueba realizada (*Sospecha*, *Positivo* o *Negativo*).
- Si el paciente **Requiere seguimiento** (*Sí* / *No*).
- Documento, celular, nombre y constancia de consentimiento antes del envío. Cambiar identidad invalida la evidencia previa.

Al guardar los cambios, el sistema actualiza automáticamente el resultado global del paciente y su condición para el Programa SEPA.

#### Importación de beneficiarios mediante plantilla Excel o CSV (`Importar lista`)
Para cargar listados de pacientes registrados en jornadas externas o planillas físicas:
1. Pulse el botón **`Importar lista`**.
2. En el paso **1. Estructura oficial de la plantilla**, haga clic en **`Descargar plantilla Excel (.xlsx)`** o **`Descargar plantilla CSV (.csv)`**.
3. Complete el archivo descargado respetando las seis columnas establecidas:
   - `documento_identidad`: Número de DNI o documento.
   - `nombres`: Nombres y apellidos completos.
   - `telefono`: Número celular o fijo de contacto.
   - `resultado`: `Sospecha`, `Positivo` o `Negativo`.
   - `seguimiento`: `Sí` o `No`.
   - `consentimiento`: `Sí` o `No`.
4. En el paso **2. Adjuntar archivo Excel o CSV**, seleccione el archivo desde su equipo. El sistema validará automáticamente las filas e indicará cuántos registros están listos.
5. Pulse **`Importar registros`** para incorporarlos al padrón de la campaña.

#### Exportación de reportes (`Exportar Excel`)
Al pulsar **`Exportar Excel`**, el sistema descarga de inmediato un archivo `.xlsx` con los beneficiarios que se encuentran actualmente en pantalla según los filtros aplicados.

---

### 3.4 Cobertura Territorial

Presenta el visor cartográfico nacional con la ubicación geográfica y ficha informativa de **16,623 establecimientos de salud** distribuidos en las 25 regiones del país. Permite a los coordinadores verificar la red de centros de salud de cada provincia y distrito antes o durante la ejecución de una campaña.

---

### 3.5 Catálogos y Mantenimiento

Para mantener la integridad de los reportes institucionales, los formularios del sistema no emplean opciones ambiguas como «Otros». Cualquier nuevo elemento requerido por la operación se incorpora desde las cinco pestañas de esta sección:

1. **Usuarios**: Registro de nuevos usuarios con perfil de *Administrador*, *Coordinador* o *Promotor*, así como la activación o desactivación de cuentas existentes.
2. **Tipos de campaña**: Creación y habilitación de modalidades de campaña.
3. **Tipos de tamizaje**: Registro de nuevas líneas preventivas indicando su nombre y los exámenes específicos separados por coma.
4. **Vínculo financiero**: Alta de nuevos códigos de Centro de Costo (CECO), sigla del proyecto y descripción del fondo.
5. **Tipos de encuesta**: Creación de nuevos cuestionarios de sensibilización definiendo las preguntas y sus alternativas de respuesta.
