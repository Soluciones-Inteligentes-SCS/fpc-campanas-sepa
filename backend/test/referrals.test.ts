import test from 'node:test';
import assert from 'node:assert/strict';
import { missing } from '../src/sepa/referrals';

const base: any = {
  form: 'ADULT',
  age: 40,
  screeningResult: 'POSITIVE',
  fullName: 'Ana Prueba',
  phone: '999999999',
  dni: '12345678',
  documentType: 'DNI',
  evidenceId: 'e',
  consentStatus: 'SIGNED',
  sepaStatus: 'PENDING_SEND',
  guardianName: null,
};

test('el acompañante es obligatorio para menores de edad', () => {
  assert.deepEqual(missing(base), []);
  assert.ok(missing({ ...base, form: 'CHILD', age: 9 }).includes('Acompañante'));
  assert.ok(missing({ ...base, age: 15 }).includes('Acompañante'));
  assert.deepEqual(missing({ ...base, form: 'CHILD', age: 9, guardianName: 'Rosa Prueba' }), []);
});

test('en menores el celular es el del acompañante', () => {
  const r = { ...base, form: 'CHILD', age: 9, guardianName: 'Rosa', phone: '123' };
  assert.ok(missing(r).includes('Celular del acompañante'));
});
