import { Request, Response } from 'express';
import crypto from 'crypto';
import { LoginResponseDto, VerifyOtpResponseDto } from '../../../shared/mobile-dtos';
import { otpChallenges, store } from '../repositories/store.repository';
import { maskEmail } from '../services/campana.service';
import { pool } from '../db/postgres';
import { sendOtpEmail } from '../services/email.service';
import {
  verifyPassword,
  signJwtToken,
  issueOtpCode,
  revokeJwtToken,
  extractTokenFromRequest,
  getDemoOtpCode,
  verifyJwtToken,
} from '../services/security.service';
import { RefreshRequestDto } from '../../../shared/mobile-dtos';

function sessionFor(user: (typeof store.usuarios)[number]): VerifyOtpResponseDto {
  return {
    accessToken: pool
      ? signJwtToken({ ...user, rol: 'Promotor' }, true).token
      : `fpc-access-${crypto.randomUUID()}`,
    refreshToken: pool
      ? signJwtToken({ ...user, rol: 'Promotor' }, true, true).token
      : `fpc-refresh-${crypto.randomUUID()}`,
    user: { id: user.id, name: user.nombre, email: user.email, role: 'PROMOTER' },
  };
}

async function challenge(user: (typeof store.usuarios)[number], res: Response) {
  const challengeId = crypto.randomUUID();
  const otp = issueOtpCode();
  if (
    !getDemoOtpCode() &&
    !(await sendOtpEmail({ to: user.email, nombre: user.nombre, otpCode: otp, purpose: 'LOGIN_2FA' }))
      .sent
  ) {
    return res.status(503).json({ error: 'SMTP_UNAVAILABLE' });
  }
  otpChallenges.set(challengeId, {
    email: user.email,
    otp,
    expiresAt: Date.now() + 300000,
    userId: user.id,
    attempts: 0,
  });
  const result: LoginResponseDto = {
    challengeId,
    maskedEmail: maskEmail(user.email),
    expiresInSec: 300,
    resendAfterSec: 30,
  };
  return res.json(result);
}

export async function mobileLogin(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = store.usuarios.find(
    (u) =>
      u.activo && [u.email, u.username].some((x) => x.toLowerCase() === String(email).toLowerCase()),
  );
  if (
    !user ||
    typeof password !== 'string' ||
    !(pool ? verifyPassword(password, user.passwordHash) : ['sepa2026', '123456'].includes(password))
  )
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  return challenge(user, res);
}

export function mobileVerifyOtp(req: Request, res: Response) {
  const { challengeId, otp } = req.body as { challengeId?: string; otp?: string };
  const challenge = challengeId ? otpChallenges.get(challengeId) : undefined;

  if (!challenge) {
    return res.status(400).json({ error: 'OTP_EXPIRED' });
  }
  if (Date.now() > challenge.expiresAt) {
    otpChallenges.delete(challengeId!);
    return res.status(400).json({ error: 'OTP_EXPIRED' });
  }
  if (otp !== challenge.otp) {
    if (++challenge.attempts >= 5) otpChallenges.delete(challengeId!);
    return res.status(400).json({ error: 'OTP_INVALID' });
  }

  const user = store.usuarios.find((u) => u.id === challenge.userId);
  if (!user?.activo) return res.status(403).json({ error: 'ACCOUNT_DISABLED' });
  otpChallenges.delete(challengeId!);

  return res.json(sessionFor(user));
}

export function mobileResendOtp(req: Request, res: Response) {
  const { challengeId } = req.body as { challengeId?: string };
  const existing = challengeId ? otpChallenges.get(challengeId) : undefined;
  const user = store.usuarios.find((u) => u.activo && u.id === existing?.userId);
  if (!existing || !user || existing.expiresAt < Date.now())
    return res.status(400).json({ error: 'OTP_EXPIRED' });
  otpChallenges.delete(challengeId!);
  return challenge(user, res);
}

export function mobileLogout(req: Request, res: Response) {
  revokeJwtToken(extractTokenFromRequest(req));
  const refresh = (req.body as Partial<RefreshRequestDto> | undefined)?.refreshToken;
  if (typeof refresh === 'string') revokeJwtToken(refresh);
  return res.status(204).send();
}

/**
 * POST /api/mobile/auth/refresh — renueva la sesión sin OTP. Rota el token de renovación:
 * el anterior queda revocado. Una cuenta desactivada en la web ya no puede renovar.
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
  if (!user?.activo) return res.status(401).json({ error: 'SESSION_REVOKED' });
  revokeJwtToken(refreshToken);
  return res.json(sessionFor(user));
}
