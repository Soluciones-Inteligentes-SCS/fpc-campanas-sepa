import test from 'node:test';
import assert from 'node:assert/strict';
import { funnel, mobileStatus } from '../src/sepa/report';
test('una conversión por prospecto, contacto efectivo y pérdidas separadas', () => {
  const data = ['ENROLLED', 'ALREADY_ENROLLED', 'NOT_ENROLLED', 'CANCELLED', 'ENROLLED'].map(
    (status, i) => ({
      screeningResult: 'POSITIVE',
      examsTaken: [],
      delivery: 'ACCEPTED',
      sepa: {
        status,
        prospectId: i === 2 ? 'otro' : 'mismo',
        activePatient: true,
        contactAttempts: 1,
        firstContactAt: i === 0 ? '2026-01-01' : null,
        closureReason: 'UNREACHABLE',
      },
    }),
  );
  const totals = funnel(data as Parameters<typeof funnel>[0]);
  assert.equal(totals.enColaSepa, 5);
  assert.equal(totals.contactados, 1);
  assert.equal(totals.enroladosSepa, 1);
  assert.equal(totals.activos, 1);
  assert.equal(totals.previos, 1);
  assert.equal(totals.cierres.UNREACHABLE, 1);
  assert.equal(mobileStatus('ALREADY_ENROLLED'), 'ENROLLED');
  assert.equal(mobileStatus('NOT_ENROLLED'), 'REJECTED');
  assert.equal(mobileStatus('IN_CONTACT'), 'SENT');
});
