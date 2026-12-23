import { ActivityDto, CampaignDto } from '../../../shared/mobile-dtos';
import { ActivityModel, WebCampaignModel } from '../seed-data';

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return `${email.slice(0, 2)}•••@fpc.pe`;
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}•••@${domain}`;
}

export function inferFormType(
  intervenciones: ('SCREENING' | 'AWARENESS')[],
  screenings: Record<string, string[]>
): 'ADULT' | 'CHILD' | 'AWARENESS' {
  const hasScreening =
    intervenciones.includes('SCREENING') &&
    Object.values(screenings).some((exams) => exams && exams.length > 0);
  if (!hasScreening) return 'AWARENESS';
  if (screenings['INFANTIL'] && screenings['INFANTIL'].length > 0) return 'CHILD';
  return 'ADULT';
}

export function consolidateCaravanaActivities(
  actividades: ActivityModel[],
  defaults: {
    intervenciones: ('SCREENING' | 'AWARENESS')[];
    screenings: Record<string, string[]>;
    surveyIds: string[];
    region: string;
    provincia: string;
    distrito: string;
    centroSalud: { id: string; nombre: string; distrito: string } | null;
    fechaInicio: string;
    fechaFin: string;
    registroBeneficiarios: boolean;
    consentimiento: boolean;
    resultados: boolean;
  }
) {
  if (!actividades || actividades.length === 0) return defaults;

  const intSet = new Set<'SCREENING' | 'AWARENESS'>();
  const mergedScreenings: Record<string, Set<string>> = {};
  const surveySet = new Set<string>();

  for (const act of actividades) {
    (act.intervenciones || []).forEach((i) => intSet.add(i));
    (act.surveyIds || []).forEach((s) => surveySet.add(s));
    for (const [k, list] of Object.entries(act.screenings || {})) {
      if (!mergedScreenings[k]) mergedScreenings[k] = new Set();
      (list || []).forEach((ex) => mergedScreenings[k].add(ex));
    }
  }

  const inicios = actividades.map((a) => a.fechaInicio).filter(Boolean).sort();
  const fines = actividades.map((a) => a.fechaFin).filter(Boolean).sort();

  return {
    intervenciones: Array.from(intSet),
    screenings: Object.fromEntries(
      Object.entries(mergedScreenings).map(([k, s]) => [k, Array.from(s)])
    ),
    surveyIds: Array.from(surveySet),
    region: actividades[0].region || defaults.region,
    provincia: actividades[0].provincia || defaults.provincia,
    distrito: actividades[0].distrito || defaults.distrito,
    centroSalud: actividades[0].centroSalud || defaults.centroSalud,
    fechaInicio: inicios.length > 0 ? inicios[0] : defaults.fechaInicio,
    fechaFin: fines.length > 0 ? fines[fines.length - 1] : defaults.fechaFin,
    registroBeneficiarios: actividades.some((a) => a.registroBeneficiarios),
    consentimiento: actividades.some((a) => a.consentimiento),
    resultados: actividades.some((a) => a.resultados),
  };
}

export function projectToMobileCampaignDto(c: WebCampaignModel): CampaignDto {
  let interventions = [...c.intervenciones];
  let screenings: Record<string, string[]> = { ...c.screenings };
  let surveyIds = [...c.surveyIds];

  if (c.tipo === 'Caravanas' && c.actividades.length > 0) {
    const intSet = new Set<'SCREENING' | 'AWARENESS'>(interventions);
    const mergedScreenings: Record<string, Set<string>> = {};
    const surveySet = new Set<string>(surveyIds);

    for (const [k, list] of Object.entries(screenings)) {
      mergedScreenings[k] = new Set(list);
    }
    for (const act of c.actividades) {
      act.intervenciones.forEach((i) => intSet.add(i));
      act.surveyIds.forEach((s) => surveySet.add(s));
      for (const [cancerId, exams] of Object.entries(act.screenings || {})) {
        if (!mergedScreenings[cancerId]) mergedScreenings[cancerId] = new Set();
        exams.forEach((e) => mergedScreenings[cancerId].add(e));
      }
    }
    interventions = Array.from(intSet);
    screenings = Object.fromEntries(
      Object.entries(mergedScreenings).map(([k, set]) => [k, Array.from(set)])
    );
    surveyIds = Array.from(surveySet);
  }

  const form = inferFormType(interventions, screenings);

  return {
    id: c.id,
    name: c.nombre,
    type: c.tipo,
    form,
    costCenter: {
      code: c.cecoCodigo,
      name: c.cecoProyecto,
    },
    region: c.region,
    province: c.provincia,
    district: c.distrito,
    populatedCenter: c.centroPoblado,
    interventions,
    screenings,
    freeTextScreenings: c.freeTextScreenings || {},
    surveyIds,
    startDate: day(c.fechaInicio),
    endDate: day(c.fechaFin),
    activities: projectActivities(c),
  };
}

const day = (value: string | null | undefined) => (value || '').slice(0, 10);

/**
 * Actividades de la campaña para la app. Una campaña sin actividades se publica
 * como una sola actividad con sus datos generales, para que la app trate igual a todas.
 */
export function projectActivities(c: WebCampaignModel): ActivityDto[] {
  const source: ActivityModel[] = c.actividades?.length
    ? c.actividades
    : [
        {
          id: `${c.id}-A1`,
          dia: 1,
          nombre: c.nombre,
          intervenciones: c.intervenciones,
          screenings: c.screenings,
          surveyIds: c.surveyIds,
          region: c.region,
          provincia: c.provincia,
          distrito: c.distrito,
          centroPoblado: c.centroPoblado,
          centroSalud: c.centroSalud,
          fechaInicio: c.fechaInicio,
          fechaFin: c.fechaFin,
          registroBeneficiarios: c.registroBeneficiarios,
          consentimiento: c.consentimiento,
          resultados: c.resultados,
        },
      ];
  return source.map((a) => {
    const screenings = Object.fromEntries(
      Object.entries(a.screenings || {}).filter(([, exams]) => exams?.length),
    );
    const screening = (a.intervenciones || []).includes('SCREENING') && Object.keys(screenings).length > 0;
    return {
      id: a.id,
      day: a.dia,
      name: a.nombre,
      startDate: day(a.fechaInicio || c.fechaInicio),
      endDate: day(a.fechaFin || a.fechaInicio || c.fechaFin),
      region: a.region || c.region,
      province: a.provincia || c.provincia,
      district: a.distrito || c.distrito,
      populatedCenter: a.centroPoblado ?? null,
      healthFacility: a.centroSalud
        ? { id: a.centroSalud.id, name: a.centroSalud.nombre, district: a.centroSalud.distrito }
        : null,
      interventions: a.intervenciones || [],
      screenings: screening ? screenings : {},
      surveyIds: a.surveyIds || [],
      registersParticipants: a.registroBeneficiarios !== false,
      requiresConsent: Boolean(a.consentimiento),
      acceptsResults: screening && Boolean(a.resultados),
    };
  });
}
