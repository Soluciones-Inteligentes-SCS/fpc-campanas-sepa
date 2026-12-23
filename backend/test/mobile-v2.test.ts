import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

// Sin base de datos: el almacén JSON vive en una carpeta temporal.
delete process.env.DATABASE_URL;
process.env.FPC_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-mobile-v2-'));

test('contrato móvil v2: actividades, padrón, resultado por prueba y edición por sección', async (t) => {
  const { mobileRouter } = await import('../src/routes/mobile.routes');
  const { store } = await import('../src/repositories/store.repository');
  const { findings } = await import('../src/services/mobile-records.service');
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api/mobile', mobileRouter);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(process.env.FPC_DATA_DIR!, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/mobile`;
  async function call(method: string, url: string, body?: unknown) {
    const r = await fetch(base + url, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    });
    return { status: r.status, body: r.status === 204 ? null : await r.json() };
  }

  // 1. Cada campaña publicada trae al menos una actividad con sus interruptores.
  const pull = await call('GET', '/sync/pull');
  assert.equal(pull.status, 200);
  assert.ok(pull.body.campaigns.length > 0);
  for (const c of pull.body.campaigns) {
    assert.ok(c.activities.length >= 1, c.id);
    for (const a of c.activities) {
      assert.match(a.startDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(typeof a.requiresConsent, 'boolean');
      if (!Object.keys(a.screenings).length) assert.equal(a.acceptsResults, false);
    }
  }
  const campaign = pull.body.campaigns.find((c: any) => c.form === 'ADULT');
  const activity = campaign.activities[0];
  const exams = Object.values(campaign.screenings).flat() as string[];
  assert.ok(exams.length >= 1);

  // 2. Alta v2 con resultado por prueba: una pendiente (null) y una sospechosa.
  const clientId = 'v2-' + Date.now();
  const dni = String(10000000 + Math.floor(Math.random() * 89999999));
  const now = new Date().toISOString();
  const record = {
    clientId, campaignId: campaign.id, workdayId: 'wd-1', form: 'ADULT', dni,
    fullName: 'Prueba V2', phone: '987654321', sex: 'FEMALE', age: 40, weightKg: null,
    heightCm: null, insurance: 'SIS', guardianName: null, extraContactName: null, extraPhone: null,
    priorSymptoms: null, testTaken: true, screeningResult: null, medicalIndication: null,
    followUp: false, appliesSepa: false, examsTaken: exams.slice(0, 2), observationText: null,
    surveyAnswers: {}, consentStatus: 'PENDING', consentTemplateId: null, consentTemplateVersion: null,
    consentSignerName: null, consentSignerRole: null, consentDecidedAt: null, createdAt: now, updatedAt: now,
    activityId: activity.id, documentType: 'DNI',
    examResults: { [exams[0]]: 'SUSPECTED', ...(exams[1] ? { [exams[1]]: null } : {}) },
  };
  const put = await call('PUT', '/records/' + clientId, record);
  assert.equal(put.status, 200, JSON.stringify(put.body));
  const saved = store.records.find((r) => r.clientId === clientId)!;
  assert.deepEqual(saved.examResults, { [exams[0]]: 'SUSPECTED' });
  assert.equal(saved.screeningResult, 'SUSPECTED');
  assert.equal(saved.activityId, activity.id);
  assert.equal(saved.examResultOrigins?.[exams[0]], 'FIELD');

  // 3. El padrón la trae con su hallazgo en revisión y lo que falta para SEPA.
  const roster = await call('GET', '/participants?campaignIds=' + campaign.id);
  const p = roster.body.participants.find((x: any) => x.clientId === clientId);
  assert.ok(p);
  assert.equal(p.findings.length, 1);
  assert.equal(p.findings[0].stage, 'IN_REVIEW');
  assert.ok(p.missingForSepa.includes('Constancia firmada'));
  assert.equal(p.signatureBase64, undefined);
  const contactVersion = p.sectionVersions.contact;
  assert.ok(contactVersion >= 1);

  // 4. Edición por sección: corrige el celular y sube la versión de esa sección.
  const patch = await call('PATCH', '/records/' + clientId, {
    section: 'contact', baseVersion: contactVersion, values: { phone: '912345678' },
  });
  assert.equal(patch.status, 200, JSON.stringify(patch.body));
  assert.equal(patch.body.phone, '912345678');
  assert.equal(patch.body.sectionVersions.contact, contactVersion + 1);

  // 5. Con la versión vieja hay conflicto y se devuelve lo vigente.
  const stale = await call('PATCH', '/records/' + clientId, {
    section: 'contact', baseVersion: contactVersion, values: { phone: '999999999' },
  });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.current.phone, '912345678');

  // 6. Valores inválidos no se guardan.
  const bad = await call('PATCH', '/records/' + clientId, {
    section: 'contact', baseVersion: contactVersion + 1, values: { phone: '12345' },
  });
  assert.equal(bad.status, 400);

  // 7. Se puede editar un registro importado en la web (antes el PUT lo rechazaba).
  const web = store.records.find((r) => r.origen !== 'APP_MOVIL' && r.campaignId === campaign.id);
  if (web) {
    const v = web.sectionVersions?.observation ?? 0;
    const obs = await call('PATCH', '/records/' + web.clientId, {
      section: 'observation', baseVersion: v, values: { observationText: 'Desde la app' },
    });
    assert.equal(obs.status, 200, JSON.stringify(obs.body));
  }

  // 8. Etapas por hallazgo según la derivación y SEPA.
  const r = { ...saved, examResults: { a: 'POSITIVE', b: 'SUSPECTED', c: 'NEGATIVE' } } as any;
  const stages = findings(r, [
    { examen: 'a', delivery: 'ACCEPTED', sepa: { status: 'IN_CONTACT', firstContactAt: '2026-12-15' } },
    { examen: 'b', delivery: 'ACCEPTED', sepa: { status: 'NOT_ENROLLED', closureReason: 'UNREACHABLE', contactAttempts: 3 } },
  ]);
  assert.deepEqual(stages.map((f) => f.stage), ['CONTACTED', 'NOT_ENROLLED']);
  assert.equal(stages[1].contactAttempts, 3);

  // 9. Renovación de sesión en modo demo y rechazo de tokens ajenos.
  const refreshed = await call('POST', '/auth/refresh', { refreshToken: 'fpc-refresh-x' });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.body.refreshToken);
  assert.equal((await call('POST', '/auth/refresh', { refreshToken: 'otro' })).status, 401);
});

test('un token de renovación no sirve como token de acceso', async () => {
  const { signJwtToken, requireWebAuth } = await import('../src/services/security.service');
  const user = { id: 'u1', username: 'p', email: 'p@fpc.pe', nombre: 'P', rol: 'Promotor' as const };
  const run = (token: string) => {
    let status = 200;
    const res: any = { status: (s: number) => ((status = s), res), json: () => res };
    requireWebAuth(undefined, true)({ headers: { authorization: 'Bearer ' + token } } as any, res, () => {});
    return status;
  };
  assert.equal(run(signJwtToken(user, true).token), 200);
  assert.equal(run(signJwtToken(user, true, true).token), 401);
});
