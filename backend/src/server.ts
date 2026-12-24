import 'dotenv/config';
import {pool} from './db/postgres';
import { startSync } from './sepa/sync';
import { startOutbox } from './sepa/outbox';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from './openapi';
import { mobileRouter } from './routes/mobile.routes';
import { webRouter } from './routes/web.routes';
import { securityHeadersMiddleware } from './services/security.service';

const app = express();
const PORT = Number(process.env.PORT || 4000);

// Detrás de Traefik (Dokploy): confiar en el primer proxy para IP/protocolo reales
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  })
);

app.get('/health', async (_req, res) => {
  if(pool){
    try{
      const result=await pool.query('SELECT 1 FROM campanas.portal CROSS JOIN campanas.sync');
      if(!result.rowCount) throw Error();
    } catch { return res.status(503).json({status:'database_unavailable'}); }
  }
  res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
});
app.use(securityHeadersMiddleware);
app.use(express.json({ limit: '15mb' }));
app.use(
  express.raw({
    type: ['image/png', 'image/jpeg', 'application/pdf', 'audio/*', 'application/octet-stream'],
    limit: '15mb',
  })
);

// Documentación interactiva Swagger UI (`/api-docs`) y especificación JSON (`/api-docs.json`)
app.get('/api-docs.json', (_req, res) => {
  res.json(openApiSpec);
});
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'FPC Campañas & SEPA — Swagger API Docs',
    customCss: '.swagger-ui .topbar { background-color: #1c1918; border-bottom: 3px solid #e1254b; }',
    swaggerOptions: {
      docExpansion: 'list',
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  })
);

// Montaje de rutas modulares
app.use('/api/mobile', mobileRouter);
app.use('/api/web', webRouter);

app.listen(PORT, () => {
  startOutbox();
  startSync();
  console.log(`[FPC Campañas & SEPA Backend] Servidor activo en http://localhost:${PORT}`);
  console.log(`  - Swagger API Docs    : GET  http://localhost:${PORT}/api-docs`);
  console.log(`  - OpenAPI JSON Spec   : GET  http://localhost:${PORT}/api-docs.json`);
  console.log(`  - Sync Pull App Móvil : GET  http://localhost:${PORT}/api/mobile/sync/pull`);
  console.log(`  - Sync Push Record    : PUT  http://localhost:${PORT}/api/mobile/records/:clientId`);
  console.log(`  - Portal Web Bootstrap: GET  http://localhost:${PORT}/api/web/bootstrap`);
});
