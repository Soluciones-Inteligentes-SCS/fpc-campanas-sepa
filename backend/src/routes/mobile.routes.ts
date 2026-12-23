import { pool } from '../db/postgres';
import { requireWebAuth } from '../services/security.service';
import { scoped } from '../repositories/store.repository';
import { Router } from 'express';
import {
  mobileLogin,
  mobileLogout,
  mobileRefresh,
  mobileResendOtp,
  mobileVerifyOtp,
} from '../controllers/mobileAuth.controller';
import {
  mobilePutAudio,
  mobilePutRecord,
  mobilePutSignature,
  mobilePutWorkday,
  mobileParticipants,
  mobilePatchRecord,
  mobileSepaReferral,
  mobileSyncPull,
} from '../controllers/mobileSync.controller';

export const mobileRouter = Router();

// 1. Autenticación Móvil OTP (2 pasos)
mobileRouter.post('/auth/login', scoped(mobileLogin));
mobileRouter.post('/auth/verify-otp', scoped(mobileVerifyOtp));
mobileRouter.post('/auth/resend-otp', scoped(mobileResendOtp));
mobileRouter.post('/auth/logout', scoped(mobileLogout));
mobileRouter.post('/auth/refresh', scoped(mobileRefresh));

// 2. Sincronización Pull & Push (Room SQLite campanas.db)
if (pool) mobileRouter.use(requireWebAuth(undefined,true));
mobileRouter.get('/sync/pull', scoped(mobileSyncPull));
mobileRouter.put('/workdays/:clientId', scoped(mobilePutWorkday));
mobileRouter.get('/participants', scoped(mobileParticipants));
mobileRouter.put('/records/:clientId', scoped(mobilePutRecord));
mobileRouter.patch('/records/:clientId', scoped(mobilePatchRecord));
mobileRouter.put('/records/:clientId/signature', scoped(mobilePutSignature));
mobileRouter.put('/records/:clientId/audio', scoped(mobilePutAudio));
mobileRouter.post('/records/:clientId/sepa-referral', scoped(mobileSepaReferral));
