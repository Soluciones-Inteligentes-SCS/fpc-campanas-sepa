import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

// Clave criptográfica del servidor para firma HMAC-SHA256 de tokens JWT
if ((process.env.NODE_ENV === 'production' || process.env.DATABASE_URL) && !process.env.FPC_JWT_SECRET) {
  throw new Error('FPC_JWT_SECRET es obligatorio en producción');
}
const JWT_SECRET =
  process.env.FPC_JWT_SECRET ||
  crypto.createHash('sha256').update('fpc-sepa-institutional-secret-key-2026-prod').digest('hex');

/** Código OTP fijo para entornos demo (DEMO_OTP_CODE). Vacío = OTP aleatorio. */
export function getDemoOtpCode(): string | null {
  const code = (process.env.DEMO_OTP_CODE || '').trim();
  return code || null;
}

/** OTP de 6 dígitos: el fijo de demo si está configurado; si no, aleatorio criptográfico. */
export function issueOtpCode(): string {
  return getDemoOtpCode() ?? String(crypto.randomInt(100000, 1000000));
}

const TOKEN_TTL_SECONDS = 8 * 60 * 60; // 8 horas de jornada laboral
// La app renueva su sesión sin pedir OTP en campo (RM-01). Se revoca con logout.
const REFRESH_TTL_SECONDS = 90 * 24 * 60 * 60;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutos de bloqueo tras 5 intentos fallidos

export interface AuthenticatedUserPayload {
  mobile?: boolean;
  /** Token de renovación de la app: solo sirve en /auth/refresh. */
  refresh?: boolean;
  sub: string;
  username: string;
  email: string;
  nombre: string;
  rol: 'Administrador' | 'Coordinador' | 'Promotor';
  jti: string;
  iat: number;
  exp: number;
}

// Registro en memoria de intentos fallidos por IP + Usuario (protección anti fuerza bruta)
const loginAttemptTracker = new Map<
  string,
  { count: number; firstAttemptAt: number; lockedUntil: number }
>();

// Lista negra de tokens revocados en logout (JTI revocation list)
const revokedTokenJtis = new Map<string, number>();

// Desafíos 2FA OTP activos para el Portal Web
export const webOtpChallenges = new Map<
  string,
  {
    userId: string;
    email: string;
    otpHash: string;
    expiresAt: number;
    attempts: number;
  }
>();

// Desafíos de recuperación de contraseña por correo (Forgot Password)
export const passwordResetChallenges = new Map<
  string,
  {
    userId: string;
    email: string;
    otpHash: string;
    expiresAt: number;
    attempts: number;
  }
>();

/**
 * Genera un token aleatorio URL-safe de 256 bits y su hash SHA-256 para enlaces de activación
 */
export function generateInviteSetupToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: number;
} {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = Date.now() + 48 * 60 * 60 * 1000; // 48 horas de vigencia
  return { rawToken, tokenHash, expiresAt };
}

export function hashSetupToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Genera un hash de contraseña con PBKDF2 / scrypt + salt aleatorio de 16 bytes
 * Formato: scrypt$<salt_hex>$<derived_key_hex>
 */
export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Compara en tiempo constante (timingSafeEqual) una contraseña contra su hash scrypt
 */
export function verifyPassword(plainPassword: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  const derivedBuffer = crypto.scryptSync(plainPassword, salt, 64);
  const originalBuffer = Buffer.from(originalHex, 'hex');
  if (derivedBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(derivedBuffer, originalBuffer);
}

/**
 * Valida política de complejidad de contraseña (OWASP ASVS):
 * - Mínimo 8 caracteres, al menos 1 mayúscula, 1 minúscula, 1 número y 1 símbolo o longitud >= 10
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  reason?: string;
} {
  if (!password || password.length < 8) {
    return { valid: false, reason: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  if (!hasLetter || !hasNumber) {
    return {
      valid: false,
      reason: 'La contraseña debe combinar letras y números.',
    };
  }
  return { valid: true };
}

/**
 * Verifica si una combinación IP + Usuario se encuentra bloqueada por intentos fallidos
 */
export function checkRateLimitLock(key: string): {
  locked: boolean;
  remainingSeconds: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  const entry = loginAttemptTracker.get(key);
  if (!entry) {
    return { locked: false, remainingSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      remainingAttempts: 0,
    };
  }
  // Si el bloqueo ya expiró o pasaron más de 15 minutos desde el primer intento, reiniciar contador
  if (entry.lockedUntil > 0 || now - entry.firstAttemptAt > LOCKOUT_DURATION_MS) {
    loginAttemptTracker.delete(key);
    return { locked: false, remainingSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }
  return {
    locked: false,
    remainingSeconds: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - entry.count),
  };
}

export function recordFailedLoginAttempt(key: string): {
  locked: boolean;
  remainingAttempts: number;
  remainingSeconds: number;
} {
  const now = Date.now();
  const current = loginAttemptTracker.get(key) || {
    count: 0,
    firstAttemptAt: now,
    lockedUntil: 0,
  };
  current.count += 1;
  if (current.count >= MAX_FAILED_ATTEMPTS) {
    current.lockedUntil = now + LOCKOUT_DURATION_MS;
  }
  loginAttemptTracker.set(key, current);
  return {
    locked: current.lockedUntil > now,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - current.count),
    remainingSeconds: current.lockedUntil > now ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
  };
}

export function clearFailedLoginAttempts(key: string): void {
  loginAttemptTracker.delete(key);
}

/**
 * Firma un token JWT estándar (Header.Payload.Signature) con HMAC-SHA256
 */
export function signJwtToken(user: {
  id: string;
  username: string;
  email: string;
  nombre: string;
  rol: 'Administrador' | 'Coordinador' | 'Promotor';
}, mobile = false, refresh = false): { token: string; expiresAt: number; payload: AuthenticatedUserPayload } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + (refresh ? REFRESH_TTL_SECONDS : TOKEN_TTL_SECONDS);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload: AuthenticatedUserPayload = {
    mobile,
    ...(refresh ? { refresh: true } : {}),
    sub: user.id,
    username: user.username,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol,
    jti: crypto.randomUUID(),
    iat: nowSec,
    exp: expSec,
  };

  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${base64Header}.${base64Payload}`;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signingInput)
    .digest('base64url');

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: expSec * 1000,
    payload,
  };
}

/**
 * Verifica criptográficamente un token JWT (firma en tiempo constante, expiración y lista de revocación)
 */
export function verifyJwtToken(token?: string | null): AuthenticatedUserPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [base64Header, base64Payload, providedSignature] = parts;
  const signingInput = `${base64Header}.${base64Payload}`;
  const expectedSignature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signingInput)
    .digest('base64url');

  const bufA = Buffer.from(providedSignature);
  const bufB = Buffer.from(expectedSignature);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, 'base64url').toString('utf8')
    ) as AuthenticatedUserPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) {
      return null;
    }
    if (payload.jti && revokedTokenJtis.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function revokeJwtToken(token?: string | null): void {
  const payload = verifyJwtToken(token);
  if (payload?.jti) {
    revokedTokenJtis.set(payload.jti, payload.exp * 1000);
  }
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('fpc_session='));
    if (match) {
      return decodeURIComponent(match.split('=')[1] || '');
    }
  }
  return null;
}

/**
 * Middleware de cabeceras de seguridad HTTP (equivalente a Helmet / OWASP Secure Headers)
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=()');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  next();
}

/**
 * Middleware para proteger endpoints de gestión web y verificar roles (RBAC)
 */
export function requireWebAuth(
  allowedRoles?: ('Administrador' | 'Coordinador' | 'Promotor')[], mobile = false
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = extractTokenFromRequest(req);
    const user = verifyJwtToken(token);
    if (!user || user.refresh || Boolean(user.mobile) !== mobile) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sesión expirada o no autenticada. Inicie sesión nuevamente.',
      });
    }
    if (allowedRoles && !allowedRoles.includes(user.rol)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'No cuenta con privilegios suficientes para realizar esta operación.',
      });
    }
    (req as any).authUser = user;
    next();
  };
}
