import { Router } from 'express';
import {
  mobileLogin,
  mobileLogout,
  mobileResendOtp,
  mobileVerifyOtp,
} from '../controllers/mobileAuth.controller';
import {
  mobilePutAudio,
  mobilePutRecord,
  mobilePutSignature,
  mobilePutWorkday,
  mobileSepaReferral,
  mobileSyncPull,
} from '../controllers/mobileSync.controller';

export const mobileRouter = Router();

// 1. Autenticación Móvil OTP (2 pasos)
mobileRouter.post('/auth/login', mobileLogin);
mobileRouter.post('/auth/verify-otp', mobileVerifyOtp);
mobileRouter.post('/auth/resend-otp', mobileResendOtp);
mobileRouter.post('/auth/logout', mobileLogout);

// 2. Sincronización Pull & Push (Room SQLite campanas.db)
mobileRouter.get('/sync/pull', mobileSyncPull);
mobileRouter.put('/workdays/:clientId', mobilePutWorkday);
mobileRouter.put('/records/:clientId', mobilePutRecord);
mobileRouter.put('/records/:clientId/signature', mobilePutSignature);
mobileRouter.put('/records/:clientId/audio', mobilePutAudio);
mobileRouter.post('/records/:clientId/sepa-referral', mobileSepaReferral);
