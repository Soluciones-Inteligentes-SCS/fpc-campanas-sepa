import fs from 'fs';
import path from 'path';
import { initialSeedState, StoreState } from '../seed-data';
import { hashPassword } from '../services/security.service';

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
    (c) => !/aasasa/i.test(c.nombre) && !/^camapaña/i.test(c.nombre)
  );
  // Asegura que todos los usuarios tengan su hash criptográfico scrypt inicializado
  const defaultHash = hashPassword('FpcSepa2026!');
  for (const u of state.usuarios || []) {
    if (!u.estadoCuenta) {
      u.estadoCuenta = 'ACTIVA';
    }
    if (
      u.estadoCuenta === 'ACTIVA' &&
      (!u.passwordHash || !u.passwordHash.startsWith('scrypt$'))
    ) {
      u.passwordHash = defaultHash;
    }
    if (u.requiere2FA === undefined) {
      u.requiere2FA = true;
    }
  }
  if (!state.auditoriaAccesos) {
    state.auditoriaAccesos = [];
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

export const store: StoreState = loadStore();

export function saveStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export const otpChallenges = new Map<
  string,
  { email: string; otp: string; expiresAt: number; userId: string }
>();
