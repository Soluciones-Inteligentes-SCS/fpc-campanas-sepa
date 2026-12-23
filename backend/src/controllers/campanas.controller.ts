import crypto from 'crypto';
import {report} from '../sepa/report';
import { Request, Response } from 'express';
import { WebCampaignModel } from '../seed-data';
import { mapCatalog, normGeo, saveStore, store } from '../repositories/store.repository';
import { consolidateCaravanaActivities, inferFormType } from '../services/campana.service';
import { generarCodigo, limpiarEquipo } from '../services/acceso.service';
import { EncuestaInvalida, limpiarEncuesta, sincronizarEncuestas } from '../services/encuestas.service';

export async function getWebBootstrap(_req: Request, res: Response) {
  const totalCampanas = store.campanas.length;
  const campanasActivas = store.campanas.filter((c) => c.estado === 'Activa').length;
  const totalBeneficiarios = store.records.length;
  const {records,embudo,byCampaign,sync}=await report();
  const safeStore = {
    ...store,records,
    usuarios: store.usuarios.map(
      ({ passwordHash: _ph, setupTokenHash: _sth, ...u }) => u
    ),
  };

  return res.json({
    kpis: {
      campanasActivas,
      totalCampanas,
      totalBeneficiarios,
      requierenContacto: records.filter(r=>["READY","INCOMPLETE","FAILED"].includes(r.delivery)).length,
      enroladosSepa:embudo.enroladosSepa,
    },
    embudo,byCampaign,sync,
    ubigeoMapa: mapCatalog.ubigeo,
    totalEstablecimientosMapa: mapCatalog.centros.length,
    store: safeStore,
  });
}

export function getEstablecimientos(req: Request, res: Response) {
  const region = normGeo(req.query.region as string);
  const provincia = normGeo(req.query.provincia as string);
  const distrito = normGeo(req.query.distrito as string);
  const q = normGeo(req.query.q as string);
  const limit = Math.min(300, Number(req.query.limit || 200));

  const baseMatches = store.centrosSalud.filter((c) => {
    if (region && normGeo(c.region) !== region) return false;
    if (provincia && normGeo(c.provincia) !== provincia) return false;
    if (distrito && normGeo(c.distrito) !== distrito) return false;
    if (q && !normGeo(`${c.nombre} ${c.id} ${c.distrito}`).includes(q)) return false;
    return true;
  });

  const mapMatches: {
    id: string;
    nombre: string;
    region: string;
    provincia: string;
    distrito: string;
    institucion?: string;
    categoria?: string;
  }[] = [];

  for (const c of mapCatalog.centros) {
    if (region && normGeo(c.region) !== region) continue;
    if (provincia && normGeo(c.provincia) !== provincia) continue;
    if (distrito && normGeo(c.distrito) !== distrito) continue;
    if (q && !normGeo(`${c.nombre} ${c.codigoMinsa} ${c.distrito}`).includes(q)) continue;
    mapMatches.push({
      id: c.id,
      nombre: c.nombre,
      region: c.region,
      provincia: c.provincia,
      distrito: c.distrito,
      institucion: c.institucion,
      categoria: c.categoria,
    });
    if (baseMatches.length + mapMatches.length >= limit) break;
  }

  return res.json({
    totalEncontrados: baseMatches.length + mapMatches.length,
    establecimientos: [...baseMatches, ...mapMatches],
  });
}

export function createCampana(req: Request, res: Response) {
  const body = req.body as Partial<WebCampaignModel> & { copiarEncuestasDe?: string };
  const equipo = body.equipo === undefined ? [] : limpiarEquipo(body.equipo, store.usuarios);
  if (!equipo) return res.status(400).json({ error: 'INVALID_TEAM' });
  const nextNum = store.campanas.length + 17;
  const newId = body.id || `CAM-${String(nextNum).padStart(3, '0')}`;

  const ceco =
    store.cecos.find((c) => c.codigo === body.cecoCodigo) || store.cecos[0];

  const actividades = body.actividades || [];
  let defaults = {
    intervenciones: body.intervenciones || [],
    screenings: body.screenings || {},
    surveyIds: body.surveyIds || [],
    region: body.region || 'Lima',
    provincia: body.provincia || 'Lima',
    distrito: body.distrito || 'San Juan de Lurigancho',
    centroSalud: body.centroSalud || null,
    fechaInicio: body.fechaInicio || '2026-10-01',
    fechaFin: body.fechaFin || '2026-10-30',
    registroBeneficiarios: body.registroBeneficiarios ?? true,
    consentimiento: body.consentimiento ?? false,
    resultados: body.resultados ?? false,
  };

  if (body.tipo === 'Caravanas' && actividades.length > 0) {
    defaults = consolidateCaravanaActivities(actividades, defaults);
  }

  const form = inferFormType(defaults.intervenciones, defaults.screenings);

  const nueva: WebCampaignModel = {
    id: newId,
    nombre: body.nombre || 'Nueva Campaña',
    tipo: body.tipo || 'Campaña de salud',
    cecoCodigo: ceco.codigo,
    cecoProyecto: ceco.proyecto,
    visibleApp: body.visibleApp ?? true,
    form,
    intervenciones: defaults.intervenciones,
    screenings: defaults.screenings,
    freeTextScreenings: body.freeTextScreenings || {},
    surveyIds: defaults.surveyIds,
    region: defaults.region,
    provincia: defaults.provincia,
    distrito: defaults.distrito,
    centroPoblado: body.centroPoblado || null,
    centroSalud: defaults.centroSalud,
    fechaInicio: defaults.fechaInicio,
    fechaFin: defaults.fechaFin,
    estado: body.estado || 'Activa',
    participantesHistoricos: 0,
    registroBeneficiarios: defaults.registroBeneficiarios,
    consentimiento: defaults.consentimiento,
    resultados: defaults.resultados,
    actividades,
    codigoAcceso: generarCodigo(store.campanas),
    equipo,
    // Las encuestas se agregan después, desde la campaña; al copiar, viajan con la copia.
    ...copiaDeEncuestas(body.copiarEncuestasDe),
  };
  sincronizarEncuestas(nueva);

  store.campanas.unshift(nueva);
  saveStore();
  return res.status(201).json(nueva);
}

export function updateCampana(req: Request, res: Response) {
  const id = req.params.id;
  const idx = store.campanas.findIndex((c) => c.id === id);
  if (idx < 0) {
    return res.status(404).json({ error: 'CAMPANA_NOT_FOUND' });
  }

  const body = req.body as Partial<WebCampaignModel>;
  const current = store.campanas[idx];
  const equipo = body.equipo === undefined ? current.equipo ?? [] : limpiarEquipo(body.equipo, store.usuarios);
  if (!equipo) return res.status(400).json({ error: 'INVALID_TEAM' });
  const ceco =
    store.cecos.find((c) => c.codigo === (body.cecoCodigo || current.cecoCodigo)) ||
    store.cecos[0];

  const actividades = body.actividades ?? current.actividades;
  const tipo = body.tipo ?? current.tipo;

  let defaults = {
    intervenciones: body.intervenciones ?? current.intervenciones,
    screenings: body.screenings ?? current.screenings,
    surveyIds: body.surveyIds ?? current.surveyIds,
    region: body.region ?? current.region,
    provincia: body.provincia ?? current.provincia,
    distrito: body.distrito ?? current.distrito,
    centroSalud: body.centroSalud !== undefined ? body.centroSalud : current.centroSalud,
    fechaInicio: body.fechaInicio ?? current.fechaInicio,
    fechaFin: body.fechaFin ?? current.fechaFin,
    registroBeneficiarios: body.registroBeneficiarios ?? current.registroBeneficiarios,
    consentimiento: body.consentimiento ?? current.consentimiento,
    resultados: body.resultados ?? current.resultados,
  };

  if (tipo === 'Caravanas' && actividades.length > 0) {
    defaults = consolidateCaravanaActivities(actividades, defaults);
  }

  const form = inferFormType(defaults.intervenciones, defaults.screenings);

  const updated: WebCampaignModel = {
    ...current,
    ...body,
    id: current.id,
    tipo,
    cecoCodigo: ceco.codigo,
    cecoProyecto: ceco.proyecto,
    form,
    intervenciones: defaults.intervenciones,
    screenings: defaults.screenings,
    surveyIds: defaults.surveyIds,
    region: defaults.region,
    provincia: defaults.provincia,
    distrito: defaults.distrito,
    centroSalud: defaults.centroSalud,
    fechaInicio: defaults.fechaInicio,
    fechaFin: defaults.fechaFin,
    registroBeneficiarios: defaults.registroBeneficiarios,
    consentimiento: defaults.consentimiento,
    resultados: defaults.resultados,
    actividades,
    // El código solo cambia con «Generar código nuevo».
    codigoAcceso: current.codigoAcceso,
    equipo,
    // Las encuestas solo cambian en su editor (PUT /campanas/:id/encuestas/:tipo).
    encuestaIndividual: current.encuestaIndividual ?? null,
    encuestaGrupal: current.encuestaGrupal ?? null,
  };
  sincronizarEncuestas(updated);

  store.campanas[idx] = updated;
  saveStore();
  return res.json(updated);
}

/** POST /campanas/:id/codigo — código nuevo si el anterior circuló de más. Las sesiones ya abiertas siguen. */
export function regenerarCodigo(req: Request, res: Response) {
  const c = store.campanas.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'CAMPANA_NOT_FOUND' });
  c.codigoAcceso = generarCodigo(store.campanas);
  saveStore();
  return res.json({ codigoAcceso: c.codigoAcceso });
}

/** PUT /campanas/:id/encuestas/:tipo — crea o reemplaza la encuesta individual o grupal. */
export function guardarEncuesta(req: Request, res: Response) {
  const c = store.campanas.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'CAMPANA_NOT_FOUND' });
  const tipo = req.params.tipo;
  if (tipo !== 'individual' && tipo !== 'grupal') return res.status(404).json({ error: 'NOT_FOUND' });
  try {
    if (tipo === 'individual') {
      const e = limpiarEncuesta(req.body, 'individual');
      // Conserva el id: las fichas ya respondidas apuntan a él.
      c.encuestaIndividual = { ...e, id: c.encuestaIndividual?.id ?? e.id };
    } else {
      const e = limpiarEncuesta(req.body, 'grupal');
      c.encuestaGrupal = { ...e, id: c.encuestaGrupal?.id ?? e.id };
    }
  } catch (err) {
    if (err instanceof EncuestaInvalida)
      return res.status(400).json({ error: 'INVALID_SURVEY', message: err.detalle });
    throw err;
  }
  sincronizarEncuestas(c);
  saveStore();
  return res.json(c);
}

/** DELETE /campanas/:id/encuestas/:tipo — quita la encuesta; las respuestas ya guardadas se conservan. */
export function quitarEncuesta(req: Request, res: Response) {
  const c = store.campanas.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'CAMPANA_NOT_FOUND' });
  if (req.params.tipo === 'individual') c.encuestaIndividual = null;
  else if (req.params.tipo === 'grupal') c.encuestaGrupal = null;
  else return res.status(404).json({ error: 'NOT_FOUND' });
  sincronizarEncuestas(c);
  saveStore();
  return res.json(c);
}

function copiaDeEncuestas(fuenteId: unknown) {
  const f = typeof fuenteId === 'string' ? store.campanas.find((c) => c.id === fuenteId) : undefined;
  const copia = <T extends { id: string }>(e: T | null | undefined): T | null =>
    e ? { ...structuredClone(e), id: `ENC-${crypto.randomUUID().slice(0, 8)}` } : null;
  return { encuestaIndividual: copia(f?.encuestaIndividual), encuestaGrupal: copia(f?.encuestaGrupal) };
}
