import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

delete process.env.DATABASE_URL;
process.env.FPC_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-reunion1612-'));

test('acuerdos 16/12: RBAC coordinador, doble rol, contacto secundario, DNI opcional y adjunto grupal <= 3MB', async (t) => {
  const { webRouter } = await import('../src/routes/web.routes');
  const { mobileRouter } = await import('../src/routes/mobile.routes');
  const { signJwtToken } = await import('../src/services/security.service');
  const { missing, effectivePhone } = await import('../src/sepa/referrals');
  const { store } = await import('../src/repositories/store.repository');

  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use(
    express.raw({
      type: ['image/png', 'image/jpeg', 'application/pdf', 'application/octet-stream'],
      limit: '15mb',
    }),
  );
  app.use('/api/web', webRouter);
  app.use('/api/mobile', mobileRouter);

  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(process.env.FPC_DATA_DIR!, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

  const admin = store.usuarios.find((u) => u.rol === 'Administrador')!;
  const coord = store.usuarios.find((u) => u.rol === 'Coordinador')!;
  const adminJwt = signJwtToken(admin).token;
  const coordJwt = signJwtToken(coord).token;

  // 1. RBAC: Coordinador puede crear Promotor pero NO crear/modificar Administrador
  const okProm = await fetch(`${base}/api/web/catalogos/usuarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${coordJwt}` },
    body: JSON.stringify({
      nombre: 'Voluntario CICE',
      email: 'voluntario.cice@gmail.com',
      username: 'voluntario.cice@gmail.com',
      rol: 'Promotor',
      vigenciaDesde: '2026-03-01',
      vigenciaHasta: '2026-03-15',
    }),
  });
  assert.equal(okProm.status, 201);

  const forbidCreate = await fetch(`${base}/api/web/catalogos/usuarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${coordJwt}` },
    body: JSON.stringify({
      nombre: 'Intento Admin',
      email: 'fake.admin@fpc.pe',
      username: 'fake.admin@fpc.pe',
      rol: 'Administrador',
    }),
  });
  assert.equal(forbidCreate.status, 403);

  const forbidToggle = await fetch(`${base}/api/web/catalogos/usuarios/${admin.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${coordJwt}` },
    body: JSON.stringify({ activo: false }),
  });
  assert.equal(forbidToggle.status, 403);

  const forbidInvite = await fetch(`${base}/api/web/catalogos/usuarios/${admin.id}/invite`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${coordJwt}` },
  });
  assert.equal(forbidInvite.status, 403);

  // 2. Doble rol: Coordinador sin usaAppCampo no entra a la app; con usaAppCampo sí entra como COORDINADOR
  const deniedMobile = await fetch(`${base}/api/mobile/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: coord.email, password: 'sepa2026' }),
  });
  assert.equal(deniedMobile.status, 403);
  assert.equal((await deniedMobile.json()).error, 'MOBILE_ACCESS_DISABLED');

  const enableDual = await fetch(`${base}/api/web/catalogos/usuarios/${coord.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminJwt}` },
    body: JSON.stringify({
      nombre: coord.nombre,
      email: coord.email,
      rol: 'Coordinador',
      usaAppCampo: true,
      accesoPermanente: true,
    }),
  });
  assert.equal(enableDual.status, 200);
  const okMobile = await fetch(`${base}/api/mobile/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: coord.email, password: 'sepa2026' }),
  });
  assert.equal(okMobile.status, 200);
  const mobileSession = await okMobile.json();
  assert.equal(mobileSession.user.role, 'COORDINADOR');

  // 3. Celular opcional + contacto secundario con tipo y DNI opcional (flag SEPA_ALLOW_WITHOUT_DOCUMENT)
  const baseRec = structuredClone(store.records[0]);
  baseRec.phone = '';
  baseRec.extraContactName = 'Lic. Ana Torres';
  baseRec.extraContactRelation = 'Enfermera';
  baseRec.extraPhone = '987654321';
  baseRec.evidenceId = 'ev-test';
  baseRec.consentStatus = 'SIGNED';
  baseRec.screeningResult = 'POSITIVE';
  baseRec.sepaStatus = 'PENDING_SEND';

  const eff = effectivePhone(baseRec);
  assert.equal(eff?.isSecondary, true);
  assert.equal(eff?.phone, '987654321');
  assert.equal(missing(baseRec).includes('Celular'), false);

  baseRec.dni = '';
  delete process.env.SEPA_ALLOW_WITHOUT_DOCUMENT;
  assert.equal(missing(baseRec).includes('Documento'), true);
  process.env.SEPA_ALLOW_WITHOUT_DOCUMENT = 'true';
  assert.equal(missing(baseRec).includes('Documento'), false);
  delete process.env.SEPA_ALLOW_WITHOUT_DOCUMENT;

  // 4. Importar Excel sin DNI (opcional) + contacto secundario
  const camp = store.campanas[0];
  const impRes = await fetch(`${base}/api/web/beneficiarios/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${coordJwt}` },
    body: JSON.stringify({
      campaignId: camp.id,
      rows: [
        {
          nombres: 'Paciente Sin DNI',
          contacto_secundario: 'Enfermera Juana',
          tipo_contacto_secundario: 'Enfermera',
          telefono_secundario: '912345678',
          resultado: 'Negativo',
        },
      ],
    }),
  });
  assert.equal(impRes.status, 200);
  const imported = store.records.find((r) => r.fullName === 'Paciente Sin DNI');
  assert.ok(imported);
  assert.equal(imported.dni, '');
  assert.equal(imported.extraContactRelation, 'Enfermera');

  // 5. Adjunto verificable en Test Grupal (PDF válido <= 3 MB, rechazo por formato y tamaño)
  await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${coordJwt}` },
    body: JSON.stringify({ nombre: 'Test taller', preguntas: [], aplicar: 10, mismoSorteo: true }),
  });

  const badMime = await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal/adjunto`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/octet-stream',
      'X-File-Name': 'malo.txt',
      Authorization: `Bearer ${coordJwt}`,
    },
    body: Buffer.from('esto no es un pdf'),
  });
  assert.equal(badMime.status, 400);

  const tooBig = await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal/adjunto`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/pdf',
      'X-File-Name': 'grande.pdf',
      Authorization: `Bearer ${coordJwt}`,
    },
    body: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(3 * 1024 * 1024 + 10)]),
  });
  assert.equal(tooBig.status, 413);

  const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
  const upOk = await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal/adjunto`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/pdf',
      'X-File-Name': 'test-mama.pdf',
      Authorization: `Bearer ${coordJwt}`,
    },
    body: pdfBytes,
  });
  assert.equal(upOk.status, 200);
  const updatedCamp = await upOk.json();
  assert.equal(updatedCamp.encuestaGrupal.adjunto.mime, 'application/pdf');
  assert.equal(updatedCamp.encuestaGrupal.adjunto.nombre, 'test-mama.pdf');

  const getOk = await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal/adjunto`, {
    headers: { Authorization: `Bearer ${coordJwt}` },
  });
  assert.equal(getOk.status, 200);
  assert.equal(getOk.headers.get('content-type'), 'application/pdf');

  const delOk = await fetch(`${base}/api/web/campanas/${camp.id}/encuestas/grupal/adjunto`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${coordJwt}` },
  });
  assert.equal(delOk.status, 200);
  assert.equal((await delOk.json()).encuestaGrupal.adjunto, null);
});
