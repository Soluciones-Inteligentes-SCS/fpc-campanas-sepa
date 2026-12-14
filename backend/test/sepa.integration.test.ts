import { synchronize } from '../src/sepa/sync';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PNG } from 'pngjs';
import express from 'express';
import { pool } from '../src/db/postgres';
import { webRouter } from '../src/routes/web.routes';
import { signJwtToken } from '../src/services/security.service';
import { api } from '../src/sepa/client';
import { deliver } from '../src/sepa/outbox';

test(
  'portal → cola → SEPA local con reintento, lote y concurrencia',
  { skip: process.env.SEPA_TEST_LOCAL !== 'yes' },
  async (t) => {
    assert.ok(pool && process.env.SEPA_BASE_URL?.startsWith('http://127.0.0.1:'));
    assert.equal(new URL(process.env.DATABASE_URL!).hostname, '127.0.0.1');
    const { usuarios, campanas } = (await pool.query('select data from campanas.portal')).rows[0].data;
    const admin = usuarios.find((u: any) => u.rol === 'Administrador' && u.activo);
    const token = signJwtToken(admin).token;
    const app = express();
    app.use(express.json(), webRouter);
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
      server.close();
      await pool!.end();
    });
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    async function call(path: string, body?: unknown, method = body ? 'POST' : 'GET', expected = 200) {
      const response = await fetch('http://127.0.0.1:' + port + path, {
        method,
        body: JSON.stringify(body),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      });
      const result = await response.json();
      assert.equal(response.status, expected, JSON.stringify(result.error));
      return result;
    }
    const tenant = campanas[0].id;
    const rows = [0, 1, 2].map((i) => ({
      documento_identidad: String(Math.floor(Math.random() * 90000000) + 10000000),
      nombres: 'Prueba local ' + i,
      resultado: 'Positivo',
      telefono: '999999999',
    }));
    const imported = await call('/beneficiarios/import', { campaignId: tenant, rows });
    const ids: string[] = imported.records.map((r: any) => r.clientId);
    assert.equal(ids.length, 3);
    assert.equal(imported.records[0].consentStatus, 'PENDING');
    const send = (clientIds: string[]) => call('/sepa/derivar', { clientIds }, 'POST', 202);
    assert.equal((await send(ids)).results[0].state, 'INCOMPLETE');
    const png = new PNG({ width: 8, height: 8 });
    png.data.fill(255);
    png.data[0] = 0;
    for (const id of ids) {
      await call('/beneficiarios/' + id + '/consent', {
        templateId: 'CONSENT-ADULT',
        version: '2026.1',
        signer: 'Prueba',
        signedAt: new Date().toISOString(),
        signatureBase64: PNG.sync.write(png).toString('base64'),
      });
    }
    await Promise.all([send([ids[0]]), send([ids[0]])]);
    const fetchRows = async () =>
      (await pool!.query('SELECT * FROM campanas.derivaciones WHERE client_id=ANY($1)', [ids])).rows;
    const first = await fetchRows();
    assert.equal(first.length, 1);
    const receipt = await api('/referrals', first[0].payload);
    await deliver();
    assert.equal((await fetchRows())[0].referral_id, receipt.referralId);
    await send(ids.slice(1));
    await pool.query(
      `UPDATE campanas.derivaciones SET payload=jsonb_set(payload,'{participant,phone}','"bad"')
    WHERE client_id=$1`,
      [ids[2]],
    );
    await Promise.all([deliver(), deliver()]);
    const list = await fetchRows();
    assert.equal(list.filter((v) => v.estado === 'ACCEPTED').length, 2);
    assert.equal(list.find((v) => v.estado === 'FAILED')?.error.code, 'VALIDATION_ERROR');
    await send([ids[2]]);
    await deliver();
    assert.equal((await fetchRows()).filter((v) => v.estado === 'ACCEPTED').length, 3);
    await synchronize();
    const accepted = (await fetchRows())[0];
    const id = accepted.referral_id;
    const revision = accepted.revision;
    assert.equal(accepted.resumen.status, 'RECEIVED');
    const contact = await call('/sepa/' + id + '/contact', { phone: '988888888', revision });
    await call('/sepa/' + id + '/cancel', { reason: 'Prueba', revision }, 'POST', 409);
    await call('/sepa/' + id + '/cancel', { reason: 'Prueba', revision: contact.revision });
    await synchronize();
    assert.equal((await fetchRows()).find((r) => r.referral_id === id).resumen.status, 'CANCELLED');
    const dashboard = await call('/bootstrap');
    assert.ok(dashboard.embudo.enColaSepa >= 3);
    assert.equal(dashboard.sync.stale, false);
  },
);
