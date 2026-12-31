import type { WebCampaignModel } from '../seed-data';

/**
 * Códigos de campaña (CAM-###). Son la llave con la que la app móvil, los registros y el portal
 * encuentran una campaña: nunca pueden repetirse.
 */

/** Siguiente código libre: el mayor CAM-### existente + 1 (nunca la cantidad de campañas). */
export function siguienteIdCampana(campanas: Pick<WebCampaignModel, 'id'>[]): string {
  const mayor = campanas.reduce((max, c) => {
    const n = Number(/^CAM-(\d+)$/.exec(c.id)?.[1]);
    return Number.isFinite(n) && n > max ? n : max;
  }, 16);
  return `CAM-${String(mayor + 1).padStart(3, '0')}`;
}

/** Códigos que aparecen más de una vez. */
export function idsCampanaRepetidos(campanas: Pick<WebCampaignModel, 'id'>[]): string[] {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const c of campanas) (vistos.has(c.id) ? repetidos : vistos).add(c.id);
  return [...repetidos];
}

export class CampanaRepetidaError extends Error {
  readonly code = 'CAMPAIGN_ID_DUPLICATE';
  constructor(readonly ids: string[]) {
    super(`Código de campaña repetido: ${ids.join(', ')}`);
  }
}

/** Última barrera antes de guardar: si hay códigos repetidos, no se guarda nada. */
export function asegurarIdsCampanaUnicos(campanas: Pick<WebCampaignModel, 'id'>[]): void {
  const repetidos = idsCampanaRepetidos(campanas);
  if (repetidos.length) throw new CampanaRepetidaError(repetidos);
}
