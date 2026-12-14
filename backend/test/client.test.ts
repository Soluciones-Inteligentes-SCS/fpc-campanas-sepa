import test from 'node:test';
import assert from 'node:assert/strict';
import { internal } from '../src/sepa/client';

test('HTTP interno solo con la opción activa y un nombre de servicio sin puntos', () => {
  const url = (u: string) => new URL(u);
  delete process.env.SEPA_INTERNAL_NETWORK;
  assert.equal(internal(url('http://fpc-backend:3000/x')), false);
  process.env.SEPA_INTERNAL_NETWORK = 'yes';
  assert.equal(internal(url('http://fpc-backend:3000/x')), true);
  assert.equal(internal(url('http://example.com/x')), false);
  assert.equal(internal(url('http://10.0.0.5:3000/x')), false);
  assert.equal(internal(url('https://fpc-backend/x')), false);
});
