import { Request, Response } from 'express';
import crypto from 'crypto';
import { LoginResponseDto, VerifyOtpResponseDto } from '../../../shared/mobile-dtos';
import { otpChallenges, store } from '../repositories/store.repository';
import { maskEmail } from '../services/campana.service';
import { getDemoOtpCode } from '../services/security.service';

const MOBILE_OTP = () => getDemoOtpCode() ?? '482910';

export function mobileLogin(req: Request, res: Response) {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  const user =
    store.usuarios.find(
      (u) =>
        u.activo &&
        (u.email.toLowerCase() === email.toLowerCase() ||
          u.username.toLowerCase() === email.toLowerCase())
    ) || {
      id: 'u-003',
      nombre: email.split('@')[0].replace(/[._]/g, ' '),
      username: email.split('@')[0],
      email: email.includes('@') ? email : `${email}@fpc.pe`,
      rol: 'Promotor' as const,
      activo: true,
    };

  if (password !== 'sepa2026' && password !== '123456') {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  const challengeId = crypto.randomUUID();
  otpChallenges.set(challengeId, {
    email: user.email,
    otp: MOBILE_OTP(),
    expiresAt: Date.now() + 300 * 1000,
    userId: user.id,
  });

  const response: LoginResponseDto = {
    challengeId,
    maskedEmail: maskEmail(user.email),
    expiresInSec: 300,
    resendAfterSec: 30,
  };

  return res.json(response);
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
    return res.status(400).json({ error: 'OTP_INVALID' });
  }

  const user = store.usuarios.find((u) => u.id === challenge.userId) || store.usuarios[2];
  otpChallenges.delete(challengeId!);

  const response: VerifyOtpResponseDto = {
    accessToken: `fpc-access-${crypto.randomUUID()}`,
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
  const email = existing?.email || 'efarfan@fpc.pe';
  const newChallengeId = crypto.randomUUID();

  otpChallenges.set(newChallengeId, {
    email,
    otp: MOBILE_OTP(),
    expiresAt: Date.now() + 300 * 1000,
    userId: existing?.userId || 'u-003',
  });

  const response: LoginResponseDto = {
    challengeId: newChallengeId,
    maskedEmail: maskEmail(email),
    expiresInSec: 300,
    resendAfterSec: 30,
  };
  return res.json(response);
}

export function mobileLogout(_req: Request, res: Response) {
  return res.status(204).send();
}
