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
} from '../services/security.service';

async function challenge(user: (typeof store.usuarios)[number], res: Response) {
  const challengeId = crypto.randomUUID();
  const otp = pool ? issueOtpCode() : (getDemoOtpCode() ?? '482910');
  if (
    pool &&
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

  const response: VerifyOtpResponseDto = {
    accessToken: pool
      ? signJwtToken({ ...user, rol: 'Promotor' }, true).token
      : `fpc-access-${crypto.randomUUID()}`,
    refreshToken: `fpc-refresh-${crypto.randomUUID()}`,
    user: {
      id: user.id,
      name: user.nombre,
      email: user.email,
      role: 'PROMOTER',
    },
  };
  return res.json(response);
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
  return res.status(204).send();
}
