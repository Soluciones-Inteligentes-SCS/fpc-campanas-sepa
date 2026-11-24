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
  toggleTamizaje,
  toggleTipoCampana,
  toggleUsuario,
} from '../controllers/catalogos.controller';

export const webRouter = Router();

// 1. Bootstrap, Territorio y Campañas
webRouter.get('/bootstrap', getWebBootstrap);
webRouter.get('/establecimientos', getEstablecimientos);
webRouter.post('/campanas', createCampana);
webRouter.put('/campanas/:id', updateCampana);

// 2. Padrón de Beneficiarios y Derivación al Programa SEPA
webRouter.put('/beneficiarios/:clientId', updateBeneficiario);
webRouter.post('/beneficiarios/import', importBeneficiarios);
webRouter.post('/sepa/derivar', derivarSepa);

// 3. Catálogos de Mantenimiento
webRouter.post('/catalogos/usuarios', createUsuario);
webRouter.patch('/catalogos/usuarios/:id', toggleUsuario);
webRouter.post('/catalogos/tipos-campana', createTipoCampana);
webRouter.patch('/catalogos/tipos-campana/:id', toggleTipoCampana);
webRouter.post('/catalogos/tamizajes', createTamizaje);
webRouter.patch('/catalogos/tamizajes/:id', toggleTamizaje);
webRouter.post('/catalogos/cecos', createCeco);
webRouter.post('/catalogos/encuestas', createEncuesta);
