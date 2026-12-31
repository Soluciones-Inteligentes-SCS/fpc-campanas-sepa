import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

delete process.env.DATABASE_URL;
process.env.FPC_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-campana-ids-'));

test('códigos de campaña: nunca se repiten, aunque falten campañas o se pida uno ocupado', async (t) => {
  const { siguienteIdCampana, idsCampanaRepetidos, asegurarIdsCampanaUnicos } = await import(
    '../src/services/campana-ids'
  );

  // El caso real: con huecos en la numeración, contar campañas repetía CAM-028.
  assert.equal(siguienteIdCampana([{ id: 'CAM-017' }, { id: 'CAM-028' }]), 'CAM-029');
  assert.equal(siguienteIdCampana([]), 'CAM-017');
  assert.equal(siguienteIdCampana([{ id: 'OTRO' }, { id: 'CAM-099' }]), 'CAM-100');
  assert.deepEqual(idsCampanaRepetidos([{ id: 'CAM-028' }, { id: 'CAM-029' }, { id: 'CAM-028' }]), ['CAM-028']);
  assert.throws(() => asegurarIdsCampanaUnicos([{ id: 'CAM-028' }, { id: 'CAM-028' }]), /CAM-028/);

  const { webRouter } = await import('../src/routes/web.routes');
  const { signJwtToken } = await import('../src/services/security.service');
  const { store } = await import('../src/repositories/store.repository');

  const app = express();
  app.use(express.json());
  app.use('/api/web', webRouter);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(process.env.FPC_DATA_DIR!, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const admin = store.usuarios.find((u) => u.rol === 'Administrador')!;
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${signJwtToken(admin).token}` };
  const crear = async (body: Record<string, unknown>) => {
    const res = await fetch(`${base}/api/web/campanas`, { method: 'POST', headers, body: JSON.stringify(body) });
    assert.equal(res.status, 201);
    return ((await res.json()) as { id: string }).id;
  };

  // Borrar la penúltima deja un hueco: antes la siguiente reutilizaba un código existente.
  store.campanas.splice(1, 1);
  const ids = new Set(store.campanas.map((c) => c.id));
  const nueva = await crear({ nombre: 'Prueba sin choque', fechaInicio: '2026-12-29', fechaFin: '2027-01-07' });
  assert.ok(!ids.has(nueva), `${nueva} ya existía`);

  // Pedir un código ocupado no lo duplica.
  const otra = await crear({ id: nueva, nombre: 'Pide un código ocupado', fechaInicio: '2026-12-29', fechaFin: '2027-01-07' });
  assert.notEqual(otra, nueva);
  assert.deepEqual(idsCampanaRepetidos(store.campanas), []);
});
