-- Adjuntos verificables (foto o PDF ≤ 3 MB) asociados al test grupal de una campaña.
CREATE TABLE IF NOT EXISTS campanas.adjuntos (
  id uuid PRIMARY KEY,
  campaign_id text NOT NULL,
  tipo text NOT NULL,
  nombre text NOT NULL,
  mime text NOT NULL,
  contenido bytea NOT NULL,
  subido timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS adjuntos_campana_tipo ON campanas.adjuntos(campaign_id, tipo);
