-- Origen con dos valores: «App de campo» e «Importado». Lo cargado en el portal cuenta como importado.
UPDATE campanas.registros SET data = jsonb_set(data, '{origen}', '"IMPORTACION_EXCEL"')
WHERE data->>'origen' = 'WEB_MANUAL';
