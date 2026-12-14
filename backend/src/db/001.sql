CREATE SCHEMA IF NOT EXISTS campanas;
CREATE TABLE IF NOT EXISTS campanas.portal (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS campanas.participantes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text NOT NULL, documento text NOT NULL,
  UNIQUE(tipo, documento)
);
CREATE TABLE IF NOT EXISTS campanas.registros (
  client_id text PRIMARY KEY, participante uuid REFERENCES campanas.participantes,
  campaign_id text NOT NULL, data jsonb NOT NULL, orden bigint GENERATED ALWAYS AS IDENTITY
);
CREATE INDEX IF NOT EXISTS registros_campana ON campanas.registros(campaign_id, participante);
CREATE TABLE IF NOT EXISTS campanas.consentimientos (
  id uuid PRIMARY KEY, client_id text NOT NULL REFERENCES campanas.registros,
  version text NOT NULL, firmado timestamptz NOT NULL, firmante text NOT NULL,
  rol text NOT NULL, evidencia bytea NOT NULL, plantilla text NOT NULL,
  UNIQUE(id,client_id)
);
CREATE TABLE IF NOT EXISTS campanas.derivaciones (
  id uuid PRIMARY KEY, client_id text NOT NULL UNIQUE REFERENCES campanas.registros,
  participante uuid NOT NULL REFERENCES campanas.participantes,
  evidencia uuid NOT NULL, payload jsonb NOT NULL, actor text NOT NULL,
  creado timestamptz NOT NULL DEFAULT now(),
  estado text NOT NULL CHECK(estado IN ('QUEUED','SENDING','FAILED','ACCEPTED')),
  referral_id uuid UNIQUE, prospect_id uuid, recibo jsonb, resumen jsonb,
  revision bigint, error jsonb,
  FOREIGN KEY(evidencia,client_id) REFERENCES campanas.consentimientos(id,client_id)
);
CREATE TABLE IF NOT EXISTS campanas.cola (
  id uuid PRIMARY KEY REFERENCES campanas.derivaciones, intentos integer NOT NULL DEFAULT 0,
  siguiente timestamptz NOT NULL DEFAULT now(), lease uuid
);
CREATE INDEX IF NOT EXISTS cola_siguiente ON campanas.cola(siguiente);
CREATE TABLE IF NOT EXISTS campanas.historial (
  id uuid REFERENCES campanas.derivaciones, revision bigint, resumen jsonb NOT NULL,
  recibido timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(id, revision)
);
CREATE TABLE IF NOT EXISTS campanas.auditoria (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, derivacion uuid REFERENCES campanas.derivaciones,
  actor text NOT NULL, accion text NOT NULL, fecha timestamptz NOT NULL DEFAULT now(), detalle jsonb
);
CREATE TABLE IF NOT EXISTS campanas.sync (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), cursor_text text NOT NULL DEFAULT '0',
  ultima timestamptz, error text
);
INSERT INTO campanas.sync DEFAULT VALUES ON CONFLICT DO NOTHING;
