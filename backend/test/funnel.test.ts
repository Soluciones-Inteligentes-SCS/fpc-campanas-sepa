import test from 'node:test';
import assert from 'node:assert/strict';
import { funnel, mobileStatus } from '../src/sepa/report';
test('una conversión por prospecto, contacto efectivo y pérdidas separadas', () => {
  const data = ['ENROLLED', 'ALREADY_ENROLLED', 'NOT_ENROLLED', 'CANCELLED', 'ENROLLED'].map(
    (status, i) => {
      const sepa = {
        status,
        prospectId: i === 2 ? 'otro' : 'mismo',
        activePatient: true,
        contactAttempts: 1,
        firstContactAt: i === 0 ? '2026-01-01' : null,
        closureReason: 'UNREACHABLE',
      };
      return {
        screeningResult: 'POSITIVE',
        examsTaken: [],
        delivery: 'ACCEPTED',
        sepa,
        referrals: [{ delivery: 'ACCEPTED', sepa }],
      };
    },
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

test('una ficha con dos hallazgos cuenta dos derivaciones y una sola conversión', () => {
  const sepa = (id: string) => ({ status: 'ENROLLED', prospectId: 'p', activePatient: true, contactAttempts: 0 });
  const row = {
    screeningResult: 'POSITIVE',
    examsTaken: ['a', 'b'],
    referrals: [
      { delivery: 'ACCEPTED', sepa: sepa('1') },
      { delivery: 'ACCEPTED', sepa: sepa('2') },
    ],
  };
  const totals = funnel([row] as unknown as Parameters<typeof funnel>[0]);
  assert.equal(totals.participantes, 1);
  assert.equal(totals.enColaSepa, 2);
  assert.equal(totals.enroladosSepa, 1);
});
