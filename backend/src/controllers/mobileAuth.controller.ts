import { Request, Response } from 'express';
import crypto from 'crypto';
import { MobileSessionDto, RefreshRequestDto } from '../../../shared/mobile-dtos';
import { saveStore, store } from '../repositories/store.repository';
import { pool } from '../db/postgres';
import {
  verifyPassword,
  signJwtToken,
  revokeJwtToken,
  extractTokenFromRequest,
  verifyJwtToken,
  checkRateLimitLock,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
} from '../services/security.service';
import {
  accesoLibre,
  campanasConAcceso,
  dentro,
  finDia,
  integrante,
  normalizarCodigo,
  usuarioVigente,
  ventanaDe,
  ventanaIso,
} from '../services/acceso.service';

type Usuario = (typeof store.usuarios)[number];

/**
 * Hasta cuándo abre la app con PIN: el fin de la ventana más larga entre sus campañas abiertas,
 * acotado por el fin de su periodo de activación.
 */
function accesoDe(user: Usuario): MobileSessionDto['access'] {
  const libre = accesoLibre(user);
  const ventanas = libre
    ? [{ hasta: null }]
    : campanasConAcceso(store.campanas, user).map((x) => x.ventana);
  const campanas = ventanas.some((v) => !v.hasta) ? null : (ventanas.map((v) => v.hasta!).sort().pop() ?? null);
  // El administrador no tiene tope; los demás, el fin de su periodo de activación.
  const periodo = user.rol === 'Administrador' ? null : (user.vigenciaHasta ?? null);
  const tope = [campanas, periodo].filter((x): x is string => !!x).sort()[0];
  return { permanent: libre, validUntil: tope ? finDia(tope) : null };
}

const mobileRoleOf = (rol: Usuario['rol']): MobileSessionDto['user']['role'] =>
  rol === 'Administrador' ? 'ADMINISTRADOR' : rol === 'Coordinador' ? 'COORDINADOR' : 'PROMOTER';

function sessionFor(user: Usuario): MobileSessionDto {
  return {
    accessToken: pool
      ? signJwtToken(user, true).token
      : `fpc-access-${crypto.randomUUID()}`,
    refreshToken: pool
      ? signJwtToken(user, true, true).token
      : `fpc-refresh-${crypto.randomUUID()}`,
    user: { id: user.id, name: user.nombre, email: user.email, role: mobileRoleOf(user.rol) },
    serverTime: new Date().toISOString(),
    access: accesoDe(user),
  };
}

/**
 * POST /api/mobile/auth/login — usuario, contraseña y código de la campaña (no lo necesita quien
 * tiene acceso libre, ver `accesoLibre`). Sin correo: el promotor entra una vez con señal antes de viajar y luego abre la app con su PIN.
 */
export function mobileLogin(req: Request, res: Response) {
  const { email, password, accessCode } = (req.body ?? {}) as Record<string, unknown>;
  const id = String(email ?? '')
    .trim()
    .toLowerCase();
  const key = 'mobile:' + id;
  const lock = checkRateLimitLock(key);
  if (lock.locked) return res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', retryAfterSec: lock.remainingSeconds });

  const user = store.usuarios.find((u) => [u.email, u.username].some((x) => x.toLowerCase() === id));
  const okPassword =
    !!user &&
    typeof password === 'string' &&
    (pool ? verifyPassword(password, user.passwordHash) : ['sepa2026', '123456'].includes(password));
  if (!user || !okPassword) {
    recordFailedLoginAttempt(key);
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }
  if (!user.activo) return res.status(403).json({ error: 'ACCOUNT_DISABLED' });
  if (!usuarioVigente(user)) return res.status(403).json({ error: 'ACCOUNT_OUT_OF_PERIOD' });
  // Todos los roles entran a la app. Administrador y coordinador (salvo que la web lo limite)
  // entran sin código ni ventana; el promotor, con el código de su campaña.
  if (!accesoLibre(user)) {
    const code = normalizarCodigo(accessCode);
    if (!code) return res.status(400).json({ error: 'ACCESS_CODE_REQUIRED' });
    const c = store.campanas.find((x) => x.visibleApp && x.estado === 'Activa' && x.codigoAcceso === code);
    if (!c) {
      // Un código equivocado cuenta como intento fallido: frena que se prueben códigos.
      recordFailedLoginAttempt(key);
      return res.status(403).json({ error: 'ACCESS_CODE_INVALID' });
    }
    const a = integrante(c, user.id);
    if (!a) return res.status(403).json({ error: 'NOT_ASSIGNED', campaignName: c.nombre });
    const v = ventanaDe(c, a);
    if (!dentro(v)) return res.status(403).json({ error: 'OUTSIDE_WINDOW', campaignName: c.nombre, ...ventanaIso(v) });
  }

  clearFailedLoginAttempts(key);
  user.ultimoAcceso = new Date().toISOString();
  saveStore();
  return res.json(sessionFor(user));
}

export function mobileLogout(req: Request, res: Response) {
  revokeJwtToken(extractTokenFromRequest(req));
  const refresh = (req.body as Partial<RefreshRequestDto> | undefined)?.refreshToken;
  if (typeof refresh === 'string') revokeJwtToken(refresh);
  return res.status(204).send();
}

/**
 * POST /api/mobile/auth/refresh — renueva la sesión sin código. Rota el token de renovación.
 * Sigue funcionando después de cerrar la ventana para que la app suba lo que registró sin
 * señal; lo que la app puede abrir lo dicen `access` y las campañas de /sync/pull.
 */
export function mobileRefresh(req: Request, res: Response) {
  const { refreshToken } = (req.body ?? {}) as Partial<RefreshRequestDto>;
  if (typeof refreshToken !== 'string') return res.status(400).json({ error: 'INVALID_REFRESH' });
  if (!pool) {
    // Modo demo sin base: tokens opacos, sin verificación.
    if (!refreshToken.startsWith('fpc-refresh-')) return res.status(401).json({ error: 'SESSION_REVOKED' });
    const demo = store.usuarios.find((u) => u.activo && u.rol === 'Promotor') ?? store.usuarios[0];
    return res.json(sessionFor(demo));
  }
  const payload = verifyJwtToken(refreshToken);
  if (!payload?.refresh || !payload.mobile) return res.status(401).json({ error: 'SESSION_REVOKED' });
  const user = store.usuarios.find((u) => u.id === payload.sub);
  if (!usuarioVigente(user)) return res.status(401).json({ error: 'SESSION_REVOKED' });
  if (!accesoLibre(user) && !store.campanas.some((c) => integrante(c, user.id)))
    return res.status(401).json({ error: 'SESSION_REVOKED' });
  revokeJwtToken(refreshToken);
  return res.json(sessionFor(user));
}
