import { synchronize } from '../src/sepa/sync';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mobileRouter } from '../src/routes/mobile.routes';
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
    app.use(express.json());
    app.use('/mobile', mobileRouter);
    app.use(webRouter);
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
    assert.ok((await api('/health')).available);
    assert.ok((await api('/catalogs')).statuses.includes('RECEIVED'));
    assert.equal((await api('/referrals/validate', first[0].payload)).valid, true);
    await call('/sepa/derivar', { clientIds: ids, targetStatus: 'ENROLLED' }, 'POST', 400);
    const other = campanas.find((c: any) => c.id !== tenant && c.form === 'ADULT');
    const same = (await call('/beneficiarios/import', { campaignId: other.id, rows: [rows[0]] }))
      .records[0];
    const identity = await pool.query('SELECT participante FROM campanas.registros WHERE client_id=$1', [
      same.clientId,
    ]);
    assert.equal(identity.rows[0].participante, first[0].participante);
    const base = process.env.SEPA_BASE_URL;
    process.env.SEPA_BASE_URL = 'http://127.0.0.1:1';
    try {
      await deliver();
    } finally {
      process.env.SEPA_BASE_URL = base;
    }
    assert.equal((await fetchRows())[0].estado, 'QUEUED');
    await pool.query('UPDATE campanas.cola SET siguiente=now() WHERE id=$1', [first[0].id]);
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
    const cursor = async () =>
      (await pool!.query('SELECT cursor_text FROM campanas.sync')).rows[0].cursor_text;
    const before = await cursor();
    const savedFetch = global.fetch;
    const simulated = {
      ...(await fetchRows())[0].resumen,
      revision: String(BigInt(before) + 1n),
      status: 'CANCELLED',
    };
    global.fetch = async () =>
      Response.json({ items: [simulated, {}], hasMore: false, nextCursor: String(BigInt(before) + 2n) });
    try {
      await assert.rejects(synchronize());
    } finally {
      global.fetch = savedFetch;
    }
    assert.equal(await cursor(), before);
    assert.ok((await fetchRows()).every((r) => r.resumen.status === 'RECEIVED'));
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
    // Opcional en la instancia local con catálogo y agente sembrados.
    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
      const origin = new URL(process.env.SEPA_BASE_URL!).origin;
      let jwt = '';
      async function internal(path: string, body?: unknown) {
        const response = await fetch(origin + path, {
          method: body ? 'POST' : 'GET',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + jwt },
          body: JSON.stringify(body),
        });
        assert.ok(response.ok, path + ' ' + response.status);
        return response.json();
      }
      jwt = (
        await internal('/auth/login', {
          email: process.env.SEED_ADMIN_EMAIL,
          password: process.env.SEED_ADMIN_PASSWORD,
        })
      ).accessToken;
      const agents = await internal('/agents');
      const selected = (await fetchRows()).find((row) => row.resumen.status === 'RECEIVED');
      const person = selected.payload.participant;
      const second = await call('/beneficiarios/import', {
        campaignId: campanas.find((c: any) => c.id !== tenant && c.form === 'ADULT').id,
        rows: [
          {
            documento_identidad: person.documentNumber,
            nombres: person.fullName,
            resultado: 'Positivo',
            telefono: person.phone,
          },
        ],
      });
      const secondId = second.records[0]?.clientId ?? same.clientId;
      await call('/beneficiarios/' + secondId + '/consent', {
        templateId: 'CONSENT-ADULT',
        version: '2026.1',
        signer: 'Prueba',
        signedAt: new Date().toISOString(),
        signatureBase64: PNG.sync.write(png).toString('base64'),
      });
      await send([secondId]);
      await deliver();
      const otherReferral = (
        await pool.query('SELECT * FROM campanas.derivaciones WHERE client_id=$1', [secondId])
      ).rows[0];
      assert.equal(otherReferral.prospect_id, selected.prospect_id);
      assert.equal(otherReferral.recibo.result, 'EXISTING_PROSPECT');
      await internal('/enrollments', {
        prospectReferralId: selected.referral_id,
        patient: {
          fullName: person.fullName,
          primaryPhone: person.phone,
          birthDate: '1998-05-02',
          dni: person.documentNumber,
          documentType: 'DNI',
        },
        followUp: { type: 'CALL', agentId: agents[0].id, completedAt: new Date().toISOString() },
        affiliationType: 'SELF',
        healthPhase: 'SIGNS_AND_SYMPTOMS',
        contacts: [{ role: 'PRIMARY', source: 'PATIENT' }],
        symptomReport: {
          hasDiscomfort: false,
          checkupMotivation: 'Control',
          hasMedicalConsultation: false,
          noMedicalConsultationReason: 'Pendiente',
        },
      });
      await synchronize();
      const after = await call('/bootstrap');
      assert.equal(after.embudo.enroladosSepa, dashboard.embudo.enroladosSepa + 1);
      assert.equal(after.embudo.previos, dashboard.embudo.previos + 1);
      assert.equal(
        after.store.records.find((r: any) => r.clientId === selected.client_id).sepa.status,
        'ENROLLED',
      );
      assert.equal(
        after.store.records.find((r: any) => r.clientId === secondId).sepa.status,
        'ALREADY_ENROLLED',
      );
    }
    const pull = 'http://127.0.0.1:' + port + '/mobile/sync/pull';
    assert.equal((await fetch(pull)).status, 401);
    const mobileToken = signJwtToken({ ...admin, rol: 'Promotor' }, true).token;
    const response = await fetch(pull, { headers: { Authorization: 'Bearer ' + mobileToken } });
    assert.equal(response.status, 200);
    assert.equal(
      (await response.json()).recordStatuses.find((r: any) => r.clientId === accepted.client_id)
        .sepaStatus,
      'REJECTED',
    );
    assert.equal(
      (
        await fetch('http://127.0.0.1:' + port + '/bootstrap', {
          headers: { Authorization: 'Bearer ' + mobileToken },
        })
      ).status,
      401,
    );
  },
);
