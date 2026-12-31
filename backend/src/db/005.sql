-- Los códigos de campaña (CAM-###) no pueden repetirse dentro del portal. Una campaña con el
-- código de otra cerraba la app móvil y mezclaba datos en el portal. La base rechaza el cambio
-- aunque algún camino del backend se salte la validación.
CREATE OR REPLACE FUNCTION campanas.portal_ids_campana_unicos() RETURNS trigger AS $$
DECLARE repetido text;
BEGIN
  SELECT c->>'id' INTO repetido
    FROM jsonb_array_elements(coalesce(NEW.data->'campanas', '[]'::jsonb)) AS c
   GROUP BY c->>'id'
  HAVING count(*) > 1
   LIMIT 1;
  IF repetido IS NOT NULL THEN
    RAISE EXCEPTION 'Código de campaña repetido: %', repetido USING ERRCODE = 'unique_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS portal_ids_campana_unicos ON campanas.portal;
CREATE TRIGGER portal_ids_campana_unicos
  BEFORE INSERT OR UPDATE ON campanas.portal
  FOR EACH ROW EXECUTE FUNCTION campanas.portal_ids_campana_unicos();
