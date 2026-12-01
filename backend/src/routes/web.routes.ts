import { Router } from 'express';
import {
  createCampana,
  getEstablecimientos,
  getWebBootstrap,
  updateCampana,
} from '../controllers/campanas.controller';
import {
  derivarSepa,
  importBeneficiarios,
  updateBeneficiario,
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
webRouter.post('/auth/login', webLoginStep1);
webRouter.post('/auth/verify-otp', webVerifyOtpStep2);
webRouter.get('/auth/me', webGetSession);
webRouter.post('/auth/logout', webLogout);
webRouter.post('/auth/change-password', requireWebAuth(), webChangePassword);

// 0.1 Activación de cuenta por enlace de invitación y Recuperación de contraseña con validación por correo
webRouter.get('/auth/setup-info', webGetSetupInfo);
webRouter.post('/auth/setup-password', webCompleteSetupPassword);
webRouter.post('/auth/forgot-password', webForgotPasswordRequest);
webRouter.post('/auth/reset-password', webResetPasswordConfirm);

// 1. Bootstrap, Territorio y Campañas (Protegidos por JWT Institucional)
webRouter.get('/bootstrap', requireWebAuth(), getWebBootstrap);
webRouter.get('/establecimientos', requireWebAuth(), getEstablecimientos);
webRouter.post('/campanas', requireWebAuth(), createCampana);
webRouter.put('/campanas/:id', requireWebAuth(), updateCampana);

// 2. Padrón de Beneficiarios y Derivación al Programa SEPA
webRouter.put('/beneficiarios/:clientId', requireWebAuth(), updateBeneficiario);
webRouter.post('/beneficiarios/import', requireWebAuth(), importBeneficiarios);
webRouter.post('/sepa/derivar', requireWebAuth(), derivarSepa);

// 3. Catálogos de Mantenimiento
webRouter.post('/catalogos/usuarios', requireWebAuth(['Administrador', 'Coordinador']), createUsuario);
webRouter.post('/catalogos/usuarios/:id/invite', requireWebAuth(['Administrador', 'Coordinador']), regenerateUsuarioInvite);
webRouter.patch('/catalogos/usuarios/:id', requireWebAuth(['Administrador', 'Coordinador']), toggleUsuario);
webRouter.post('/catalogos/tipos-campana', requireWebAuth(), createTipoCampana);
webRouter.patch('/catalogos/tipos-campana/:id', requireWebAuth(), toggleTipoCampana);
webRouter.post('/catalogos/tamizajes', requireWebAuth(), createTamizaje);
webRouter.patch('/catalogos/tamizajes/:id', requireWebAuth(), toggleTamizaje);
webRouter.post('/catalogos/cecos', requireWebAuth(), createCeco);
webRouter.post('/catalogos/encuestas', requireWebAuth(), createEncuesta);
