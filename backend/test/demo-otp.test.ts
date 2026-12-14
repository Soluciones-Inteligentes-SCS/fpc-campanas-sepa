import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDemoOtpCode, issueOtpCode } from '../src/services/security.service';

test('el OTP de demo solo se activa por configuración explícita, también con Postgres', () => {
  const original = process.env;
  try {
    process.env = { ...original };
    for (const postgres of [true, false]) {
      if (postgres) process.env.DATABASE_URL = 'postgresql://localhost/demo';
      else delete process.env.DATABASE_URL;

      process.env.DEMO_OTP_CODE = ' 482910 ';
      assert.equal(issueOtpCode(), '482910');

      for (const empty of [undefined, '', '   ']) {
        if (empty === undefined) delete process.env.DEMO_OTP_CODE;
        else process.env.DEMO_OTP_CODE = empty;
        assert.equal(getDemoOtpCode(), null);
        const codes = Array.from({ length: 8 }, () => issueOtpCode());
        for (const code of codes) assert.match(code, /^\d{6}$/);
        assert.ok(new Set(codes).size > 1);
      }
    }
  } finally {
    process.env = original;
  }
});
