import { manage, syncNow } from '../sepa/sync';
import { derivarSepa } from '../sepa/referrals';
import { scoped } from '../repositories/store.repository';
import { Router } from 'express';
import {
  createCampana,
  getEstablecimientos,
  getWebBootstrap,
  guardarEncuesta,
  quitarAdjuntoGrupal,
  quitarEncuesta,
  regenerarCodigo,
  subirAdjuntoGrupal,
  updateCampana,
  verAdjuntoGrupal,
} from '../controllers/campanas.controller';
import {
  uploadConsent,
  importBeneficiarios,
  updateBeneficiario,
  updateTestGrupal,
} from '../controllers/beneficiarios.controller';
import {
  createCeco,
  createEncuesta,
  createTamizaje,
  createTipoCampana,
  createUsuario,
  regenerateUsuarioInvite,
  toggleTamizaje,
  toggleTipoCampana,
  toggleUsuario,
  updateUsuario,
} from '../controllers/catalogos.controller';
import {
  webChangePassword,
  webCompleteSetupPassword,
  webForgotPasswordRequest,
  webGetSession,
  webGetSetupInfo,
  webLoginStep1,
  webLogout,
  webResetPasswordConfirm,
  webVerifyOtpStep2,
} from '../controllers/webAuth.controller';
import { requireWebAuth } from '../services/security.service';

export const webRouter = Router();

// 0. Autenticación Institucional Hardened (scrypt + 2FA OTP + JWT HS256 + Rate Limit)
webRouter.post('/auth/login', scoped(webLoginStep1));
webRouter.post('/auth/verify-otp', scoped(webVerifyOtpStep2));
webRouter.get('/auth/me', scoped(webGetSession));
webRouter.post('/auth/logout', scoped(webLogout));
webRouter.post('/auth/change-password', requireWebAuth(), scoped(webChangePassword));

// 0.1 Activación de cuenta por enlace de invitación y Recuperación de contraseña con validación por correo
webRouter.get('/auth/setup-info', scoped(webGetSetupInfo));
webRouter.post('/auth/setup-password', scoped(webCompleteSetupPassword));
webRouter.post('/auth/forgot-password', scoped(webForgotPasswordRequest));
webRouter.post('/auth/reset-password', scoped(webResetPasswordConfirm));

// 1. Bootstrap, Territorio y Campañas (Protegidos por JWT Institucional)
webRouter.get('/bootstrap', requireWebAuth(), scoped(getWebBootstrap));
webRouter.get('/establecimientos', requireWebAuth(), scoped(getEstablecimientos));
webRouter.post('/campanas', requireWebAuth(), scoped(createCampana));
webRouter.put('/campanas/:id', requireWebAuth(), scoped(updateCampana));
webRouter.put('/campanas/:id/encuestas/:tipo', requireWebAuth(['Administrador', 'Coordinador']), scoped(guardarEncuesta));
webRouter.delete('/campanas/:id/encuestas/:tipo', requireWebAuth(['Administrador', 'Coordinador']), scoped(quitarEncuesta));
webRouter.put('/campanas/:id/encuestas/grupal/adjunto', requireWebAuth(['Administrador', 'Coordinador']), scoped(subirAdjuntoGrupal));
webRouter.get('/campanas/:id/encuestas/grupal/adjunto', requireWebAuth(), scoped(verAdjuntoGrupal));
webRouter.delete('/campanas/:id/encuestas/grupal/adjunto', requireWebAuth(['Administrador', 'Coordinador']), scoped(quitarAdjuntoGrupal));
webRouter.post('/campanas/:id/codigo', requireWebAuth(['Administrador', 'Coordinador']), scoped(regenerarCodigo));

// 2. Padrón de Beneficiarios y Derivación al Programa SEPA
webRouter.put('/beneficiarios/:clientId', requireWebAuth(['Administrador','Coordinador']), scoped(updateBeneficiario));
webRouter.patch('/beneficiarios/:clientId/test-grupal', requireWebAuth(['Administrador','Coordinador']), scoped(updateTestGrupal));
webRouter.post('/beneficiarios/import', requireWebAuth(['Administrador','Coordinador']), scoped(importBeneficiarios));
webRouter.post('/beneficiarios/:clientId/consent', requireWebAuth(['Administrador','Coordinador']), scoped(uploadConsent));
// Prospectos y derivaciones no contienen datos sensibles: acceso para todos los roles.
webRouter.post('/sepa/derivar', requireWebAuth(), scoped(derivarSepa));
webRouter.post('/sepa/sync', requireWebAuth(), scoped(syncNow));
webRouter.post('/sepa/:id/:action', requireWebAuth(), scoped(manage));

// 3. Catálogos de Mantenimiento
webRouter.post('/catalogos/usuarios', requireWebAuth(['Administrador', 'Coordinador']), scoped(createUsuario));
webRouter.post('/catalogos/usuarios/:id/invite', requireWebAuth(['Administrador', 'Coordinador']), scoped(regenerateUsuarioInvite));
webRouter.put('/catalogos/usuarios/:id', requireWebAuth(['Administrador', 'Coordinador']), scoped(updateUsuario));
webRouter.patch('/catalogos/usuarios/:id', requireWebAuth(['Administrador', 'Coordinador']), scoped(toggleUsuario));
webRouter.post('/catalogos/tipos-campana', requireWebAuth(), scoped(createTipoCampana));
webRouter.patch('/catalogos/tipos-campana/:id', requireWebAuth(), scoped(toggleTipoCampana));
webRouter.post('/catalogos/tamizajes', requireWebAuth(), scoped(createTamizaje));
webRouter.patch('/catalogos/tamizajes/:id', requireWebAuth(), scoped(toggleTamizaje));
webRouter.post('/catalogos/cecos', requireWebAuth(), scoped(createCeco));
webRouter.post('/catalogos/encuestas', requireWebAuth(), scoped(createEncuesta));
