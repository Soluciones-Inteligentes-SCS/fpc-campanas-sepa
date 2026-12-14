import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { PNG } from 'pngjs';
import { pool } from '../src/db/postgres';
import { webRouter } from '../src/routes/web.routes';
import { signJwtToken } from '../src/services/security.service';

// Solo requiere la base de Campañas migrada; no contacta a SEPA.
test(
  'una derivación por hallazgo y envíos abiertos a todos los roles',
  { skip: process.env.SEPA_TEST_DB !== 'yes' },
  async (t) => {
    assert.ok(pool && new URL(process.env.DATABASE_URL!).hostname === '127.0.0.1');
    const portal = (await pool.query('select data from campanas.portal')).rows[0].data;
    const user = (role: string) => portal.usuarios.find((u: any) => u.rol === role && u.activo);
    const admin = user('Administrador');
    const app = express();
    app.use(express.json());
    app.use(webRouter);
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
      server.close();
      await pool!.end();
    });
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    async function call(who: any, path: string, body?: unknown, method = body ? 'POST' : 'GET') {
      const response = await fetch('http://127.0.0.1:' + port + path, {
        method,
        body: JSON.stringify(body),
        headers: { Authorization: 'Bearer ' + signJwtToken(who).token, 'Content-Type': 'application/json' },
      });
      return { status: response.status, body: await response.json() };
    }
    const campaign = portal.campanas.find((c: any) => c.form === 'ADULT');
    const dni = String(Math.floor(Math.random() * 90000000) + 10000000);
    const imported = await call(admin, '/beneficiarios/import', {
      campaignId: campaign.id,
      rows: [{ documento_identidad: dni, nombres: 'Hallazgos Prueba', resultado: 'Positivo', telefono: '999999999' }],
    });
    const id = imported.body.records[0].clientId;
    const png = new PNG({ width: 8, height: 8 });
    png.data.fill(255);
    png.data[0] = 0;
    await call(admin, '/beneficiarios/' + id + '/consent', {
      templateId: 'CONSENT-ADULT',
      version: '2026.1',
      signer: 'Prueba',
      signedAt: new Date().toISOString(),
      signatureBase64: PNG.sync.write(png).toString('base64'),
    });
    const exams = portal.cancerTypes.flatMap((t: any) => t.exams).slice(0, 3);
    assert.ok(exams.length >= 3);
    await call(admin, '/beneficiarios/' + id, {
      examResults: { [exams[0].id]: 'POSITIVE', [exams[1].id]: 'SUSPECTED', [exams[2].id]: 'NEGATIVE' },
    }, 'PUT');
    const first = await call(admin, '/sepa/derivar', { clientIds: [id] });
    assert.equal(first.status, 202, JSON.stringify(first.body));
    assert.deepEqual(first.body.results.map((r: any) => r.state), ['QUEUED', 'QUEUED']);
    const again = await call(admin, '/sepa/derivar', { clientIds: [id] });
    assert.ok(again.body.results.every((r: any) => r.existing));
    const rows = (await pool.query('SELECT examen,payload FROM campanas.derivaciones WHERE client_id=$1', [id])).rows;
    assert.deepEqual(rows.map((r) => r.examen).sort(), [exams[0].id, exams[1].id].sort());
    assert.equal(new Set(rows.map((r) => r.payload.externalReferralId)).size, 2);
    const promotor = user('Promotor');
    if (promotor) {
      const response = await call(promotor, '/sepa/derivar', { clientIds: [id] });
      assert.equal(response.status, 202);
    }
  },
);
