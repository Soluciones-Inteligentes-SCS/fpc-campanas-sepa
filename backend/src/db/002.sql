-- Una derivación por cada hallazgo positivo o sospechoso de una ficha.
ALTER TABLE campanas.derivaciones ADD COLUMN IF NOT EXISTS examen text NOT NULL DEFAULT '';
ALTER TABLE campanas.derivaciones DROP CONSTRAINT IF EXISTS derivaciones_client_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS derivaciones_client_examen ON campanas.derivaciones(client_id, examen);
