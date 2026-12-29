import crypto from 'crypto';
import type { AccesoCampana, StoreState, WebCampaignModel } from '../seed-data';

type Usuario = StoreState['usuarios'][number];

/** Las fechas de campaña y de vigencia son días calendario de Perú (UTC-5, sin horario de verano). */
const OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const diaLima = (ms = Date.now()) => new Date(ms - OFFSET_MS).toISOString().slice(0, 10);
/** Primer instante del día en Lima, en ISO UTC. */
export const inicioDia = (dia: string) => new Date(Date.parse(dia + 'T00:00:00Z') + OFFSET_MS).toISOString();
/** Último instante del día en Lima, en ISO UTC. */
export const finDia = (dia: string) => new Date(Date.parse(dia + 'T00:00:00Z') + OFFSET_MS + DAY_MS - 1).toISOString();
const sumarDias = (dia: string, n: number) => new Date(Date.parse(dia + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);

const esDia = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

export interface Ventana {
  desde: string | null;
  hasta: string | null;
}

/**
 * Acceso libre a la app de campo: sin código de campaña ni ventana.
 * - Administrador: siempre.
 * - Coordinador: salvo que la web lo limite (doble rol «usa la app de campo» con acceso por campaña).
 * - Promotor: solo con acceso permanente.
 */
export const accesoLibre = (u: Usuario) =>
  u.rol === 'Administrador' ||
  (u.rol === 'Coordinador' ? !(u.usaAppCampo && !u.accesoPermanente) : Boolean(u.accesoPermanente));

/**
 * Usuario habilitado hoy: interruptor encendido y dentro de su periodo de activación.
 * El administrador siempre tiene acceso: su periodo no lo limita.
 */
export function usuarioVigente(u: Usuario | undefined, ms = Date.now()): u is Usuario {
  if (!u?.activo) return false;
  if (u.rol === 'Administrador') return true;
  const hoy = diaLima(ms);
  return (!u.vigenciaDesde || hoy >= u.vigenciaDesde) && (!u.vigenciaHasta || hoy <= u.vigenciaHasta);
}

/** Ventana de acceso de un integrante: sigue a las fechas de la campaña si estas cambian. */
export function ventanaDe(c: WebCampaignModel, a: AccesoCampana): Ventana {
  switch (a.modo) {
    case 'CAMPANA':
      return { desde: c.fechaInicio, hasta: c.fechaFin };
    case 'MARGEN': {
      const n = Math.max(0, Math.floor(a.margenDias ?? 0));
      return { desde: sumarDias(c.fechaInicio, -n), hasta: sumarDias(c.fechaFin, n) };
    }
    case 'RANGO':
      return { desde: a.desde ?? null, hasta: a.hasta ?? null };
    default:
      return { desde: null, hasta: null };
  }
}

export const dentro = (v: Ventana, ms = Date.now()) => {
  const dia = diaLima(ms);
  return (!v.desde || dia >= v.desde) && (!v.hasta || dia <= v.hasta);
};

/** La ventana en instantes ISO, para que la app la aplique sin señal. */
export const ventanaIso = (v: Ventana) => ({
  validFrom: v.desde ? inicioDia(v.desde) : null,
  validUntil: v.hasta ? finDia(v.hasta) : null,
});

const enApp = (c: WebCampaignModel) => c.visibleApp && c.estado === 'Activa';

/** Integrante del equipo de campo de la campaña. */
export const integrante = (c: WebCampaignModel, userId: string) =>
  (c.equipo ?? []).find((a) => a.usuarioId === userId);

/**
 * Campañas a las que el usuario entra ahora, con su ventana. Un usuario con acceso libre
 * ([accesoLibre]) ve todas las campañas publicadas en la app, sin ventana.
 */
export function campanasConAcceso(campanas: WebCampaignModel[], u: Usuario, ms = Date.now()) {
  if (!usuarioVigente(u, ms)) return [];
  return campanas.filter(enApp).flatMap((c) => {
    if (accesoLibre(u)) return [{ campana: c, ventana: { desde: null, hasta: null } as Ventana }];
    const a = integrante(c, u.id);
    if (!a) return [];
    const ventana = ventanaDe(c, a);
    return dentro(ventana, ms) ? [{ campana: c, ventana }] : [];
  });
}

/**
 * Puede guardar fichas de la campaña: integrante (o acceso permanente), aunque su ventana ya
 * haya cerrado, porque la app sube sin señal lo que registró dentro de ella.
 */
export const puedeEscribir = (c: WebCampaignModel | undefined, u: Usuario | undefined) =>
  !!c && !!u && (accesoLibre(u) || !!integrante(c, u.id));

/** Marca de la sede para fichas creadas fuera de la ventana o con el reloj del teléfono adelantado. */
export function alertaAcceso(
  c: WebCampaignModel,
  u: Usuario,
  createdAt: string,
  recibido = Date.now(),
): 'OUTSIDE_WINDOW' | 'CLOCK_AHEAD' | null {
  const ms = Date.parse(createdAt);
  if (!Number.isFinite(ms)) return null;
  if (ms > recibido + 10 * 60 * 1000) return 'CLOCK_AHEAD';
  if (accesoLibre(u)) return null;
  const a = integrante(c, u.id);
  return a && dentro(ventanaDe(c, a), ms) ? null : 'OUTSIDE_WINDOW';
}

// Sin caracteres que se confunden al dictarlos o leerlos: 0/O, 1/I/L.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generarCodigo(campanas: WebCampaignModel[]): string {
  const usados = new Set(campanas.map((c) => c.codigoAcceso));
  for (;;) {
    const codigo = Array.from({ length: 6 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join('');
    if (!usados.has(codigo)) return codigo;
  }
}

export const normalizarCodigo = (v: unknown) =>
  String(v ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

/** Valida el equipo que manda la web. Devuelve null si algo no es válido. */
export function limpiarEquipo(valor: unknown, usuarios: Usuario[]): AccesoCampana[] | null {
  if (valor === undefined) return null;
  if (!Array.isArray(valor)) return null;
  const vistos = new Set<string>();
  const out: AccesoCampana[] = [];
  for (const x of valor as Partial<AccesoCampana>[]) {
    if (!x || typeof x.usuarioId !== 'string' || vistos.has(x.usuarioId)) return null;
    if (!usuarios.some((u) => u.id === x.usuarioId)) return null;
    vistos.add(x.usuarioId);
    if (x.modo === 'CAMPANA' || x.modo === 'SIN_LIMITE') out.push({ usuarioId: x.usuarioId, modo: x.modo });
    else if (x.modo === 'MARGEN') {
      const n = Number(x.margenDias);
      if (!Number.isInteger(n) || n < 1 || n > 365) return null;
      out.push({ usuarioId: x.usuarioId, modo: 'MARGEN', margenDias: n });
    } else if (x.modo === 'RANGO') {
      if (!esDia(x.desde) || !esDia(x.hasta) || x.desde > x.hasta) return null;
      out.push({ usuarioId: x.usuarioId, modo: 'RANGO', desde: x.desde, hasta: x.hasta });
    } else return null;
  }
  return out;
}

/** Vigencia del usuario: ambas fechas opcionales; si están las dos, en orden. */
export function limpiarVigencia(desde: unknown, hasta: unknown): Ventana | null {
  const d = desde === null || desde === '' || desde === undefined ? null : desde;
  const h = hasta === null || hasta === '' || hasta === undefined ? null : hasta;
  if ((d !== null && !esDia(d)) || (h !== null && !esDia(h))) return null;
  if (d && h && d > h) return null;
  return { desde: d as string | null, hasta: h as string | null };
}

/**
 * Completa datos de acceso en almacenes anteriores a esta versión: cada campaña recibe su código
 * y, para no cortar el acceso de nadie, su equipo inicial son todos los promotores sin límite.
 */
export function normalizarAccesos(state: Pick<StoreState, 'campanas' | 'usuarios'>): boolean {
  let cambio = false;
  const promotores = state.usuarios.filter((u) => u.rol === 'Promotor');
  for (const c of state.campanas) {
    if (!c.codigoAcceso) {
      c.codigoAcceso = generarCodigo(state.campanas);
      cambio = true;
    }
    if (!c.equipo) {
      c.equipo = promotores.map((u) => ({ usuarioId: u.id, modo: 'SIN_LIMITE' as const }));
      cambio = true;
    }
  }
  return cambio;
}
