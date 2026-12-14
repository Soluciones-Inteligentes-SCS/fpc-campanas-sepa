# Persistencia de Campañas

Usar una base PostgreSQL 16 propia. El esquema operativo `campanas` es independiente del DDL histórico de referencia `schema.sql`. La migración versionada vive en `backend/src/db/001.sql` para incluirla en la imagen de Dokploy.

1. Detener escrituras, respaldar la base y copiar el archivo de estado del volumen. Usar una copia verificada, nunca las credenciales de demostración.
2. En backend definir `DATABASE_URL` y `FPC_IMPORT_FILE` (ruta absoluta del JSON de origen). Ejecutar `npm run migrate`. La primera ejecución importa el archivo y las siguientes conservan los datos. Una falla revierte la transacción.
3. Verificar los totales en `campanas.registros` y documentos sin vincular con `participante IS NULL`. Revisar las evidencias históricas antes de derivar. Arrancar con la misma DATABASE_URL. Sin ella se mantiene el modo JSON local.
4. Para revertir antes de admitir tráfico, retirar DATABASE_URL y restaurar la copia. Después de recibir escrituras, respaldar y reconciliar la base antes de cualquier reversión.

El portal conserva catálogos, usuarios y campañas en un documento JSONB. Cada registro tiene su propia fila y una referencia de identidad por tipo y número. Las escrituras del portal se serializan sobre la fila de configuración. Este adaptador transitorio carga el padrón en memoria por solicitud. Medir tiempos y paginar antes de crecer a padrones grandes.
