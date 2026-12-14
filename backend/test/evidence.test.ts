import test from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { attach, signature, invalidate } from '../src/services/evidence';
import { initialSeedState } from '../src/seed-data';
test('rechaza PNG vacío, inválido o uniforme y preserva el ID al repetir la firma', () => {
  const image = new PNG({ width: 10, height: 10 });
  image.data.fill(255);
  for (const value of [null, 'abc', Buffer.alloc(0), PNG.sync.write(image)])
    assert.equal(signature(value), null);
  image.data[0] = 0;
  const input = PNG.sync.write(image);
  const r = {
    ...initialSeedState.records[0],
    form: 'ADULT' as const,
    consentTemplateId: 'CONSENT-ADULT',
    consentTemplateVersion: '2026.1',
    consentStatus: 'PENDING' as const,
    consentSignerRole: 'SELF' as const,
    consentDecidedAt: new Date().toISOString(),
    consentSignerName: 'Prueba',
  };
  const sign = () => attach(r, input, initialSeedState.consentTemplates);
  assert.ok(sign());
  const id = r.evidenceId;
  assert.ok(id && sign());
  assert.equal(r.evidenceId, id);
  invalidate(r);
  assert.equal(r.evidenceId, undefined);
  r.consentDecidedAt = '2039-01-01T00:00:00Z';
  assert.equal(sign(), false);
});
