import { asegurarIdsCampanaUnicos } from '../services/campana-ids';
import fs from 'fs';
import path from 'path';
import { initialSeedState, StoreState } from '../seed-data';
import { hashPassword } from '../services/security.service';
import { normalizarAccesos, usuarioVigente } from '../services/acceso.service';
import { normalizarEncuestas } from '../services/encuestas.service';

const DATA_DIR = process.env.FPC_DATA_DIR || path.join(__dirname, '..', '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const MAP_CATALOG_PATH = path.join(__dirname, '..', 'map-establecimientos.json');

export interface MapEstablecimiento {
  id: string;
  codigoMinsa: string;
  nombre: string;
  region: string;
  provincia: string;
  distrito: string;
  institucion: string;
  categoria: string;
  direccion: string;
}

export let mapCatalog: {
  ubigeo: Record<string, Record<string, string[]>>;
  centros: MapEstablecimiento[];
} = { ubigeo: {}, centros: [] };

try {
  if (fs.existsSync(MAP_CATALOG_PATH)) {
    mapCatalog = JSON.parse(fs.readFileSync(MAP_CATALOG_PATH, 'utf8'));
  }
} catch (err) {
  console.error('Error loading map-establecimientos.json:', err);
}

export function normGeo(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function sanitizeStore(state: StoreState): StoreState {
  if (!state.centrosSalud || state.centrosSalud.length < initialSeedState.centrosSalud.length) {
    const byId = new Map(initialSeedState.centrosSalud.map((c) => [c.id, c]));
    for (const c of state.centrosSalud || []) byId.set(c.id, c);
    state.centrosSalud = Array.from(byId.values());
  }
  state.campanas = (state.campanas || []).filter(
    (c) => !/aasasa/i.test(c.nombre) && !/^camapaña/i.test(c.nombre),
  );
  // Asegura que todos los usuarios tengan su hash criptográfico scrypt inicializado
  const defaultHash = hashPassword('FpcSepa2026!');
  for (const u of state.usuarios || []) {
    if (!u.estadoCuenta) {
      u.estadoCuenta = 'ACTIVA';
    }
    if (u.estadoCuenta === 'ACTIVA' && (!u.passwordHash || !u.passwordHash.startsWith('scrypt$'))) {
      u.passwordHash = defaultHash;
    }
    if (u.requiere2FA === undefined) {
      u.requiere2FA = true;
    }
  }
  if (!state.auditoriaAccesos) {
    state.auditoriaAccesos = [];
  }
  normalizarAccesos(state);
  normalizarEncuestas(state);
  for (const r of state.records || []) if (r.origen === 'WEB_MANUAL') r.origen = 'IMPORTACION_EXCEL';
  // Acuerdo reunión 16/12: el código de ASPERSUD es 803 (no 804)
  for (const ce of state.cecos || []) {
    if (ce.codigo === '804' && /aspersud/i.test(ce.proyecto)) ce.codigo = '803';
  }
  for (const camp of state.campanas || []) {
    if (camp.cecoCodigo === '804' && /aspersud/i.test(camp.cecoProyecto || '')) camp.cecoCodigo = '803';
  }
  return state;
}

function loadStore(): StoreState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const clean = sanitizeStore(structuredClone(initialSeedState));
    fs.writeFileSync(STORE_PATH, JSON.stringify(clean, null, 2), 'utf8');
    return clean;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = sanitizeStore(JSON.parse(raw) as StoreState);
    fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2), 'utf8');
    return parsed;
  } catch {
    return sanitizeStore(structuredClone(initialSeedState));
  }
}

import { AsyncLocalStorage } from 'node:async_hooks';
import type { RequestHandler } from 'express';
import type { PoolClient } from 'pg';
import { persistRecord, pool, transaction } from '../db/postgres';

let local: StoreState | undefined;
const context = new AsyncLocalStorage<{ state: StoreState; db: PoolClient; dirty: boolean }>();
export const currentDb = () => context.getStore()?.db;
function state() {
  const value = context.getStore()?.state ?? (pool ? undefined : (local ??= loadStore()));
  if (!value) throw Error('Operación fuera de transacción');
  return value;
}

// Los controladores existentes acceden al estado de su propia solicitud.
export const store = new Proxy({} as StoreState, {
  get: (_, key) => Reflect.get(state(), key),
  set: (_, key, value) => Reflect.set(state(), key, value),
  ownKeys: () => Reflect.ownKeys(state()),
  getOwnPropertyDescriptor: (_, key) => Reflect.getOwnPropertyDescriptor(state(), key),
});

export function scoped(handler: RequestHandler): RequestHandler {
  return async (req, res, next) => {
    const send = res.json.bind(res);
    try {
      if (!pool) return await handler(req, res, next);
      let response: unknown;
      let ready = false;
      res.json = (body) => {
        response = body;
        ready = true;
        return res;
      };
      await transaction(async (db) => {
        const readOnly = req.method === 'GET' || !!req.params.action;
        // Las consultas a SEPA no deben tomar el bloqueo de escritura del portal.
        const lock = req.params.action ? '' : readOnly ? 'FOR SHARE' : 'FOR UPDATE';
        const portal = (await db.query('SELECT data FROM campanas.portal ' + lock)).rows[0].data;
        const user = (req as typeof req & { authUser?: { sub: string; rol: string; mobile?: boolean } })
          .authUser;
        if (
          user &&
          !portal.usuarios.some(
            (u: StoreState['usuarios'][number]) =>
              u.id === user.sub && usuarioVigente(u) && (user.mobile || user.rol === u.rol),
          )
        ) {
          res.status(403).json({ error: 'ACCOUNT_DISABLED' });
          return;
        }
        const selected = req.params.clientId
          ? [req.params.clientId]
          : req.path === '/sepa/derivar'
            ? Array.isArray(req.body?.clientIds)
              ? req.body.clientIds.filter((id: unknown) => typeof id === 'string').slice(0, 1000)
              : []
            : null;
        // La app baja el padrón por /participants: sin los registros respondía siempre vacío.
        const all = ['/bootstrap', '/sync/pull', '/participants', '/beneficiarios/import'].includes(req.path);
        const field = readOnly ? "data - 'signatureBase64' - 'audioBase64'" : 'data';
        const records =
          all || selected
            ? (
                await db.query(
                  'SELECT ' +
                    field +
                    ' AS data FROM campanas.registros ' +
                    (selected ? 'WHERE client_id=ANY($1) ' : '') +
                    'ORDER BY orden DESC',
                  selected ? [selected] : [],
                )
              ).rows.map((r) => r.data)
            : [];
        const previous = new Map(
          readOnly ? [] : records.map((r) => [r.clientId, JSON.stringify(r)] as const),
        );
        const scope = { state: { ...portal, records } as StoreState, db, dirty: false };
        await context.run(scope, async () => {
          await handler(req, res, next);
        });
        if (!scope.dirty) return;
        if (readOnly) throw Error('Escritura inesperada');
        const { records: updated, ...data } = scope.state;
        asegurarIdsCampanaUnicos(data.campanas ?? []);
        await db.query('UPDATE campanas.portal SET data=$1', [data]);
        for (const record of updated.slice().reverse()) {
          if (previous.get(record.clientId) !== JSON.stringify(record)) await persistRecord(db, record);
        }
      });
      if (ready) send(response);
    } catch (err) {
      console.error('Error procesando solicitud', (err as { code?: string }).code);
      // Código de campaña repetido (validación del backend o restricción de la base).
      const code = (err as { code?: string }).code;
      if (!res.headersSent && (code === 'CAMPAIGN_ID_DUPLICATE' || code === '23505')) {
        res.status(409);
        send({ error: 'CAMPAIGN_ID_DUPLICATE' });
        return;
      }
      if (!res.headersSent && (err as { code?: string }).code === 'REFERRAL_LOCKED') {
        res.status(409);
        send({ error: 'REFERRAL_LOCKED' });
        return;
      }
      if (!res.headersSent) {
        res.status(500);
        send({ error: 'REQUEST_FAILED' });
      }
    }
  };
}

export function saveStore(): void {
  const scope = context.getStore();
  if (scope) {
    scope.dirty = true;
    return;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  asegurarIdsCampanaUnicos(store.campanas);
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export const otpChallenges = new Map<
  string,
  { email: string; otp: string; attempts: number; expiresAt: number; userId: string }
>();
