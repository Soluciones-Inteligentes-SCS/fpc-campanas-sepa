import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

delete process.env.DATABASE_URL;
process.env.FPC_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-acceso-'));

test('ventanas de acceso: fechas de campaña, margen, rango y sin límite', async () => {
  const { ventanaDe, dentro, diaLima, usuarioVigente, alertaAcceso } = await import(
    '../src/services/acceso.service'
  );
  const c = { fechaInicio: '2026-12-20', fechaFin: '2026-12-25' } as any;
  assert.deepEqual(ventanaDe(c, { usuarioId: 'u', modo: 'CAMPANA' }), { desde: '2026-12-20', hasta: '2026-12-25' });
  assert.deepEqual(ventanaDe(c, { usuarioId: 'u', modo: 'MARGEN', margenDias: 7 }), {
    desde: '2026-12-13',
    hasta: '2027-01-01',
  });
  assert.deepEqual(ventanaDe(c, { usuarioId: 'u', modo: 'SIN_LIMITE' }), { desde: null, hasta: null });

  // Días de Lima (UTC-5): las 03:00 UTC del 26 aún son el 25 en Perú.
  assert.equal(diaLima(Date.parse('2026-12-26T03:00:00Z')), '2026-12-25');
  const v = { desde: '2026-12-20', hasta: '2026-12-25' };
  assert.ok(dentro(v, Date.parse('2026-12-26T04:59:00Z')));
  assert.ok(!dentro(v, Date.parse('2026-12-26T05:00:00Z')));

  const u = { id: 'u', activo: true, vigenciaDesde: '2026-12-01', vigenciaHasta: '2026-12-31' } as any;
  assert.ok(usuarioVigente(u, Date.parse('2026-12-15T12:00:00Z')));
  assert.ok(!usuarioVigente(u, Date.parse('2027-01-01T12:00:00Z')));
  assert.ok(!usuarioVigente({ ...u, activo: false }, Date.parse('2026-12-15T12:00:00Z')));

  const camp = { ...c, equipo: [{ usuarioId: 'u', modo: 'CAMPANA' }] };
  const recibido = Date.parse('2026-12-27T15:00:00Z');
  assert.equal(alertaAcceso(camp, u, '2026-12-22T15:00:00Z', recibido), null);
  assert.equal(alertaAcceso(camp, u, '2026-12-26T15:00:00Z', recibido), 'OUTSIDE_WINDOW');
  assert.equal(alertaAcceso(camp, u, '2026-12-28T15:00:00Z', recibido), 'CLOCK_AHEAD');
});

test('ingreso a la app con código de campaña, sin correo', async (t) => {
  const { mobileRouter } = await import('../src/routes/mobile.routes');
  const { store } = await import('../src/repositories/store.repository');
  const app = express();
  app.use(express.json());
  app.use('/api/mobile', mobileRouter);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(process.env.FPC_DATA_DIR!, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/mobile`;
  const login = async (body: unknown) => {
    const r = await fetch(base + '/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    });
    return { status: r.status, body: await r.json() };
  };

  const user = store.usuarios.find((u) => u.username === 'efarfan')!;
  const campana = store.campanas.find((c) => c.visibleApp && c.estado === 'Activa')!;
  // Los almacenes anteriores reciben código y equipo al cargar.
  assert.match(campana.codigoAcceso!, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.ok(campana.equipo!.some((a) => a.usuarioId === user.id));
  const cred = { email: 'efarfan', password: 'sepa2026' };

  assert.equal((await login(cred)).body.error, 'ACCESS_CODE_REQUIRED');
  assert.equal((await login({ ...cred, accessCode: 'ZZZZZZ' })).body.error, 'ACCESS_CODE_INVALID');

  // El código se acepta con minúsculas y espacios, y no se envía nada por correo.
  const ok = await login({ ...cred, accessCode: ' ' + campana.codigoAcceso!.toLowerCase() });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.accessToken && ok.body.serverTime);
  assert.equal(ok.body.access.permanent, false);

  const propio = campana.equipo!.find((a) => a.usuarioId === user.id)!;
  Object.assign(propio, { modo: 'RANGO', desde: '2020-01-01', hasta: '2020-01-05' });
  const fuera = await login({ ...cred, accessCode: campana.codigoAcceso });
  assert.equal(fuera.body.error, 'OUTSIDE_WINDOW');
  assert.equal(fuera.body.validUntil, '2020-01-06T04:59:59.999Z');

  campana.equipo = campana.equipo!.filter((a) => a.usuarioId !== user.id);
  assert.equal((await login({ ...cred, accessCode: campana.codigoAcceso })).body.error, 'NOT_ASSIGNED');

  // Opción B: el acceso permanente entra sin código.
  user.accesoPermanente = true;
  const permanente = await login(cred);
  assert.equal(permanente.status, 200);
  assert.deepEqual(permanente.body.access, { permanent: true, validUntil: null });

  // El periodo de activación acota el uso sin señal, aun con acceso permanente.
  user.vigenciaHasta = '2099-01-31';
  assert.deepEqual((await login(cred)).body.access, { permanent: true, validUntil: '2099-02-01T04:59:59.999Z' });

  user.vigenciaHasta = '2020-12-31';
  assert.equal((await login(cred)).body.error, 'ACCOUNT_OUT_OF_PERIOD');
  user.vigenciaHasta = null;
  user.activo = false;
  assert.equal((await login(cred)).body.error, 'ACCOUNT_DISABLED');
});
