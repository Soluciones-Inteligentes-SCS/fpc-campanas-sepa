import { Request, Response } from 'express';
import { usuarioVigente } from '../services/acceso.service';
import crypto from 'crypto';
import { saveStore, store } from '../repositories/store.repository';
import { maskEmail } from '../services/campana.service';
import { isSmtpConfigured, sendOtpEmail } from '../services/email.service';
import {
  getDemoOtpCode,
  issueOtpCode,
  checkRateLimitLock,
  clearFailedLoginAttempts,
  extractTokenFromRequest,
  hashPassword,
  hashSetupToken,
  passwordResetChallenges,
  recordFailedLoginAttempt,
  revokeJwtToken,
  signJwtToken,
  validatePasswordStrength,
  verifyJwtToken,
  verifyPassword,
  webOtpChallenges,
} from '../services/security.service';

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string') return xff.split(',')[0].trim();
  return req.socket.remoteAddress || '127.0.0.1';
}

function logAccessEvent(
  username: string,
  ip: string,
  evento: string,
  resultado: 'EXITO' | 'BLOQUEADO' | 'FALLIDO'
) {
  if (!store.auditoriaAccesos) store.auditoriaAccesos = [];
  store.auditoriaAccesos.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    fecha: new Date().toISOString(),
    username,
    ip,
    evento,
    resultado,
  });
  if (store.auditoriaAccesos.length > 150) {
    store.auditoriaAccesos = store.auditoriaAccesos.slice(0, 150);
  }
  saveStore();
}

function setHttpOnlySessionCookie(res: Response, token: string, maxAgeSec = 8 * 3600) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieParts = [
    `fpc_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) cookieParts.push('Secure');
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

export async function webLoginStep1(req: Request, res: Response) {
  const { identifier, username, password } = req.body as {
    identifier?: string;
    username?: string;
    password?: string;
  };
  const cleanId = String(identifier || username || '').trim().toLowerCase();
  const ip = getClientIp(req);
  const rateKey = `${ip}|${cleanId || 'anon'}`;

  const lockStatus = checkRateLimitLock(rateKey);
  if (lockStatus.locked) {
    logAccessEvent(
      cleanId || 'desconocido',
      ip,
      'Intento de acceso con cuenta temporalmente bloqueada por fuerza bruta',
      'BLOQUEADO'
    );
    return res.status(429).json({
      error: 'ACCOUNT_LOCKED',
      message: `Demasiados intentos fallidos. Por seguridad, el acceso está bloqueado durante ${Math.ceil(
        lockStatus.remainingSeconds / 60
      )} minutos (${lockStatus.remainingSeconds}s).`,
      remainingSeconds: lockStatus.remainingSeconds,
    });
  }

  if (!cleanId || !password) {
    return res.status(400).json({
      error: 'MISSING_CREDENTIALS',
      message: 'Ingrese su usuario o correo institucional y su contraseña.',
    });
  }

  const user = store.usuarios.find(
    (u) =>
      u.username.toLowerCase() === cleanId || u.email.toLowerCase() === cleanId
  );

  if (user && user.estadoCuenta === 'PENDIENTE_ACTIVACION') {
    logAccessEvent(
      cleanId,
      ip,
      'Intento de acceso en cuenta pendiente de configurar contraseña',
      'FALLIDO'
    );
    return res.status(403).json({
      error: 'PENDING_ACTIVATION',
      message:
        'Su cuenta aún no ha sido activada. Utilice el enlace de activación enviado por el Administrador o recupere su contraseña.',
    });
  }

  // Validación criptográfica scrypt en tiempo constante
  const passwordOk = user
    ? verifyPassword(password, user.passwordHash)
    : false;

  if (!user || !passwordOk) {
    const fail = recordFailedLoginAttempt(rateKey);
    logAccessEvent(
      cleanId,
      ip,
      `Credenciales inválidas (intentos restantes: ${fail.remainingAttempts})`,
      fail.locked ? 'BLOQUEADO' : 'FALLIDO'
    );
    return res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: fail.locked
        ? 'Cuenta bloqueada por 15 minutos tras 5 intentos fallidos.'
        : `Credenciales incorrectas. Intentos restantes antes del bloqueo temporal: ${fail.remainingAttempts}.`,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  if (!user.activo) {
    logAccessEvent(cleanId, ip, 'Intento de acceso con cuenta desactivada', 'FALLIDO');
    return res.status(403).json({
      error: 'ACCOUNT_DISABLED',
      message: 'Su cuenta se encuentra inactiva. Contacte al Administrador del sistema.',
    });
  }
  if (!usuarioVigente(user)) {
    logAccessEvent(cleanId, ip, 'Intento de acceso fuera del periodo de activación', 'FALLIDO');
    return res.status(403).json({
      error: 'ACCOUNT_OUT_OF_PERIOD',
      message: 'Tu cuenta no está habilitada en estas fechas. Contacta al Administrador del sistema.',
    });
  }

  // Si el usuario tiene activado el segundo factor 2FA (por defecto activo para máxima seguridad)
  if (user.requiere2FA !== false) {
    const challengeId = crypto.randomUUID();
    // Generamos un código OTP criptográficamente aleatorio de 6 dígitos
    const randomOtp = issueOtpCode();
    webOtpChallenges.set(challengeId, {
      userId: user.id,
      email: user.email,
      otpHash: hashPassword(randomOtp),
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutos de validez
      attempts: 0,
    });

    const emailResult = await sendOtpEmail({
      to: user.email,
      nombre: user.nombre,
      otpCode: randomOtp,
      purpose: 'LOGIN_2FA',
    });

    logAccessEvent(
      user.username,
      ip,
      emailResult.sent
        ? `Credenciales primarias verificadas. Código 2FA enviado por SMTP a ${maskEmail(user.email)}.`
        : 'Credenciales primarias verificadas (scrypt). Desafío 2FA OTP emitido.',
      'EXITO'
    );

    return res.json({
      requires2FA: true,
      challengeId,
      maskedEmail: maskEmail(user.email),
      expiresInSec: 300,
      emailSent: emailResult.sent,
      userPreview: {
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
      // Si SMTP está configurado y envió el correo real, no autocompletamos el código en pantalla
      demoOtpCode: process.env.DATABASE_URL || emailResult.sent || getDemoOtpCode() ? undefined : randomOtp,
    });
  }

  // Si no requiere 2FA, emitir sesión inmediatamente
  clearFailedLoginAttempts(rateKey);
  user.ultimoAcceso = new Date().toISOString();
  saveStore();

  const { token, expiresAt } = signJwtToken(user);
  setHttpOnlySessionCookie(res, token);
  logAccessEvent(user.username, ip, 'Inicio de sesión exitoso', 'EXITO');

  return res.json({
    requires2FA: false,
    token,
    accessToken: token,
    expiresAt,
    user: {
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      email: user.email,
      rol: user.rol,
    },
  });
}

export function webVerifyOtpStep2(req: Request, res: Response) {
  const { challengeId, otp, otpCode } = req.body as {
    challengeId?: string;
    otp?: string;
    otpCode?: string;
  };
  const rawOtp = otp || otpCode;
  const ip = getClientIp(req);

  if (!challengeId || !rawOtp) {
    return res.status(400).json({
      error: 'MISSING_OTP',
      message: 'Ingrese el código de verificación de 6 dígitos.',
    });
  }

  const challenge = webOtpChallenges.get(challengeId);
  if (!challenge || Date.now() > challenge.expiresAt) {
    if (challengeId) webOtpChallenges.delete(challengeId);
    return res.status(400).json({
      error: 'OTP_EXPIRED',
      message: 'El código de seguridad ha expirado. Vuelva a iniciar sesión.',
    });
  }

  challenge.attempts += 1;
  if (challenge.attempts > 5) {
    webOtpChallenges.delete(challengeId);
    logAccessEvent(
      challenge.email,
      ip,
      'Desafío 2FA cancelado por exceso de intentos OTP',
      'BLOQUEADO'
    );
    return res.status(429).json({
      error: 'OTP_MAX_ATTEMPTS',
      message: 'Se superó el límite de intentos para este código. Inicie sesión nuevamente.',
    });
  }

  const cleanOtp = String(rawOtp).trim();
  const isValidOtp = verifyPassword(cleanOtp, challenge.otpHash);

  if (!isValidOtp) {
    logAccessEvent(challenge.email, ip, 'Código 2FA OTP incorrecto', 'FALLIDO');
    return res.status(401).json({
      error: 'OTP_INVALID',
      message: `Código de verificación incorrecto (${5 - challenge.attempts} intentos restantes).`,
    });
  }

  webOtpChallenges.delete(challengeId);
  const user = store.usuarios.find((u) => u.id === challenge.userId);
  if (!user || !user.activo) {
    return res.status(403).json({
      error: 'ACCOUNT_DISABLED',
      message: 'Usuario no disponible.',
    });
  }

  clearFailedLoginAttempts(`${ip}|${user.username.toLowerCase()}`);
  clearFailedLoginAttempts(`${ip}|${user.email.toLowerCase()}`);
  user.ultimoAcceso = new Date().toISOString();
  saveStore();

  const { token, expiresAt } = signJwtToken(user);
  setHttpOnlySessionCookie(res, token);
  logAccessEvent(
    user.username,
    ip,
    'Autenticación multifactor (2FA OTP + JWT HS256) completada con éxito',
    'EXITO'
  );

  return res.json({
    token,
    accessToken: token,
    expiresAt,
    user: {
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      email: user.email,
      rol: user.rol,
    },
  });
}

export function webGetSession(req: Request, res: Response) {
  const token = extractTokenFromRequest(req);
  const payload = verifyJwtToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
  const user = store.usuarios.find((u) => u.id === payload.sub);
  if (!user || !user.activo) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
  return res.json({
    authenticated: true,
    expiresAt: payload.exp * 1000,
    user: {
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      email: user.email,
      rol: user.rol,
      ultimoAcceso: user.ultimoAcceso,
    },
  });
}

export function webLogout(req: Request, res: Response) {
  const token = extractTokenFromRequest(req);
  const payload = verifyJwtToken(token);
  const ip = getClientIp(req);
  if (token) {
    revokeJwtToken(token);
  }
  if (payload) {
    logAccessEvent(payload.username, ip, 'Cierre de sesión manual (JWT revocado)', 'EXITO');
  }
  res.setHeader(
    'Set-Cookie',
    'fpc_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'
  );
  return res.json({ status: 'LOGGED_OUT' });
}

export function webChangePassword(req: Request, res: Response) {
  const authUser = (req as any).authUser;
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };
  const ip = getClientIp(req);

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      error: 'MISSING_FIELDS',
      message: 'Complete la contraseña actual y la nueva contraseña.',
    });
  }

  const user = store.usuarios.find((u) => u.id === authUser?.sub);
  if (!user) {
    return res.status(404).json({ error: 'USER_NOT_FOUND' });
  }

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    logAccessEvent(user.username, ip, 'Intento fallido de cambio de contraseña', 'FALLIDO');
    return res.status(401).json({
      error: 'INVALID_CURRENT_PASSWORD',
      message: 'La contraseña actual ingresada no es correcta.',
    });
  }

  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return res.status(400).json({
      error: 'WEAK_PASSWORD',
      message: strength.reason,
    });
  }

  user.passwordHash = hashPassword(newPassword);
  saveStore();
  logAccessEvent(user.username, ip, 'Contraseña actualizada con hash scrypt', 'EXITO');

  return res.json({
    status: 'PASSWORD_UPDATED',
    message: 'Contraseña actualizada correctamente.',
  });
}

/**
 * 1. Valida el token del enlace de invitación/configuración de contraseña enviado a un nuevo usuario
 */
export function webGetSetupInfo(req: Request, res: Response) {
  const rawToken = String(req.query.token || '').trim();
  if (!rawToken) {
    return res.status(400).json({
      error: 'MISSING_TOKEN',
      message: 'Enlace de activación inválido.',
    });
  }

  const tokenHash = hashSetupToken(rawToken);
  const user = store.usuarios.find((u) => u.setupTokenHash === tokenHash);

  if (
    !user ||
    !user.setupTokenExpiresAt ||
    Date.now() > user.setupTokenExpiresAt
  ) {
    return res.status(400).json({
      error: 'INVALID_OR_EXPIRED_TOKEN',
      message:
        'El enlace de configuración ha expirado o ya fue utilizado. Solicite un nuevo enlace al Administrador.',
    });
  }

  return res.json({
    valid: true,
    nombre: user.nombre,
    username: user.username,
    email: user.email,
    maskedEmail: maskEmail(user.email),
    rol: user.rol,
  });
}

/**
 * 2. El usuario invitado confirma su correo institucional y establece su propia contraseña
 */
export function webCompleteSetupPassword(req: Request, res: Response) {
  const { token, email, newPassword } = req.body as {
    token?: string;
    email?: string;
    newPassword?: string;
  };
  const ip = getClientIp(req);

  if (!token || !email || !newPassword) {
    return res.status(400).json({
      error: 'MISSING_FIELDS',
      message:
        'Complete la validación de su correo institucional y su nueva contraseña.',
    });
  }

  const tokenHash = hashSetupToken(String(token).trim());
  const user = store.usuarios.find((u) => u.setupTokenHash === tokenHash);

  if (
    !user ||
    !user.setupTokenExpiresAt ||
    Date.now() > user.setupTokenExpiresAt
  ) {
    return res.status(400).json({
      error: 'INVALID_OR_EXPIRED_TOKEN',
      message:
        'El enlace de configuración ha expirado o ya fue utilizado. Solicite un nuevo enlace al Administrador.',
    });
  }

  // Validación del correo institucional del usuario
  if (user.email.toLowerCase() !== String(email).trim().toLowerCase()) {
    logAccessEvent(
      user.username,
      ip,
      'Fallo de validación de correo al configurar contraseña por invitación',
      'FALLIDO'
    );
    return res.status(401).json({
      error: 'EMAIL_MISMATCH',
      message:
        'El correo ingresado no coincide con el correo registrado para esta invitación.',
    });
  }

  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return res.status(400).json({
      error: 'WEAK_PASSWORD',
      message: strength.reason,
    });
  }

  user.passwordHash = hashPassword(newPassword);
  user.estadoCuenta = 'ACTIVA';
  user.setupTokenHash = null;
  user.setupTokenExpiresAt = null;
  user.ultimoAcceso = new Date().toISOString();
  saveStore();

  const { token: jwtToken, expiresAt } = signJwtToken(user);
  setHttpOnlySessionCookie(res, jwtToken);
  logAccessEvent(
    user.username,
    ip,
    'Cuenta activada y contraseña configurada mediante enlace de invitación',
    'EXITO'
  );

  return res.json({
    status: 'ACCOUNT_ACTIVATED',
    message: 'Su contraseña ha sido configurada correctamente.',
    token: jwtToken,
    accessToken: jwtToken,
    expiresAt,
    user: {
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      email: user.email,
      rol: user.rol,
    },
  });
}

/**
 * 3. Solicitud de recuperación de contraseña ("¿Olvidaste tu contraseña?") con código al correo
 */
export async function webForgotPasswordRequest(req: Request, res: Response) {
  const { email } = req.body as { email?: string };
  const cleanEmail = String(email || '').trim().toLowerCase();
  const ip = getClientIp(req);

  if (!cleanEmail) {
    return res.status(400).json({
      error: 'MISSING_EMAIL',
      message: 'Ingrese su correo electrónico institucional o usuario.',
    });
  }

  const user = store.usuarios.find(
    (u) =>
      u.email.toLowerCase() === cleanEmail ||
      u.username.toLowerCase() === cleanEmail
  );

  if (!user || !user.activo) {
    logAccessEvent(
      cleanEmail,
      ip,
      'Solicitud de recuperación de contraseña para cuenta no encontrada o inactiva',
      'FALLIDO'
    );
    return res.status(404).json({
      error: 'USER_NOT_FOUND',
      message:
        'No se encontró una cuenta activa asociada al correo ingresado.',
    });
  }

  const challengeId = crypto.randomUUID();
  const randomOtp = issueOtpCode();
  passwordResetChallenges.set(challengeId, {
    userId: user.id,
    email: user.email,
    otpHash: hashPassword(randomOtp),
    expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutos de validez
    attempts: 0,
  });

  const emailResult = await sendOtpEmail({
    to: user.email,
    nombre: user.nombre,
    otpCode: randomOtp,
    purpose: 'PASSWORD_RESET',
  });

  logAccessEvent(
    user.username,
    ip,
    emailResult.sent
      ? `Código de recuperación enviado por SMTP a ${maskEmail(user.email)}`
      : `Código de recuperación de contraseña emitido al correo ${maskEmail(user.email)}`,
    'EXITO'
  );

  return res.json({
    status: 'RESET_OTP_SENT',
    challengeId,
    maskedEmail: maskEmail(user.email),
    expiresInSec: 600,
    emailSent: emailResult.sent,
    demoOtpCode: process.env.DATABASE_URL || emailResult.sent || getDemoOtpCode() ? undefined : randomOtp,
  });
}

/**
 * 4. Confirmación de recuperación de contraseña validando el código enviado al correo
 */
export function webResetPasswordConfirm(req: Request, res: Response) {
  const { challengeId, otp, otpCode, newPassword } = req.body as {
    challengeId?: string;
    otp?: string;
    otpCode?: string;
    newPassword?: string;
  };
  const rawOtp = otp || otpCode;
  const ip = getClientIp(req);

  if (!challengeId || !rawOtp || !newPassword) {
    return res.status(400).json({
      error: 'MISSING_FIELDS',
      message: 'Ingrese el código de verificación y su nueva contraseña.',
    });
  }

  const challenge = passwordResetChallenges.get(challengeId);
  if (!challenge || Date.now() > challenge.expiresAt) {
    if (challengeId) passwordResetChallenges.delete(challengeId);
    return res.status(400).json({
      error: 'RESET_EXPIRED',
      message:
        'El código de recuperación ha expirado. Solicite uno nuevo.',
    });
  }

  challenge.attempts += 1;
  if (challenge.attempts > 5) {
    passwordResetChallenges.delete(challengeId);
    logAccessEvent(
      challenge.email,
      ip,
      'Recuperación de contraseña bloqueada por exceso de intentos OTP',
      'BLOQUEADO'
    );
    return res.status(429).json({
      error: 'MAX_ATTEMPTS',
      message:
        'Superó el número máximo de intentos. Solicite un nuevo código.',
    });
  }

  if (!verifyPassword(String(rawOtp).trim(), challenge.otpHash)) {
    logAccessEvent(
      challenge.email,
      ip,
      'Código OTP de recuperación de contraseña incorrecto',
      'FALLIDO'
    );
    return res.status(401).json({
      error: 'INVALID_OTP',
      message: `Código de verificación incorrecto (${5 - challenge.attempts} intentos restantes).`,
    });
  }

  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return res.status(400).json({
      error: 'WEAK_PASSWORD',
      message: strength.reason,
    });
  }

  const user = store.usuarios.find((u) => u.id === challenge.userId);
  if (!user || !user.activo) {
    return res.status(403).json({
      error: 'ACCOUNT_DISABLED',
      message: 'La cuenta no se encuentra activa.',
    });
  }

  passwordResetChallenges.delete(challengeId);
  user.passwordHash = hashPassword(newPassword);
  user.estadoCuenta = 'ACTIVA';
  user.setupTokenHash = null;
  user.setupTokenExpiresAt = null;
  clearFailedLoginAttempts(`${ip}|${user.username.toLowerCase()}`);
  clearFailedLoginAttempts(`${ip}|${user.email.toLowerCase()}`);
  saveStore();

  logAccessEvent(
    user.username,
    ip,
    'Contraseña restablecida con éxito mediante validación por correo',
    'EXITO'
  );

  return res.json({
    status: 'PASSWORD_RESET_SUCCESS',
    message:
      'Su contraseña ha sido actualizada correctamente. Ya puede iniciar sesión.',
  });
}
