import test from 'node:test';
import assert from 'node:assert/strict';
import SwaggerParser from '@apidevtools/swagger-parser';
import Ajv from 'ajv';
import { openApiSpec } from '../src/openapi';
import { api } from '../src/sepa/client';
import { pool } from '../src/db/postgres';

test('OpenAPI del portal y del servicio de SEPA', async () => {
  await SwaggerParser.validate(structuredClone(openApiSpec) as any);
  const spec = await SwaggerParser.validate('../02-DOCS/campanas.openapi.yaml');
  assert.equal(Object.keys(spec.paths!).length, 10);
});

test(
  'las respuestas locales de SEPA cumplen el borrador',
  { skip: process.env.SEPA_TEST_LOCAL !== 'yes' },
  async (t) => {
    assert.ok(pool && new URL(process.env.SEPA_BASE_URL!).hostname === '127.0.0.1');
    assert.equal(new URL(process.env.DATABASE_URL!).hostname, '127.0.0.1');
    t.after(async () => {
      await pool!.end();
    });
    const spec: any = await SwaggerParser.validate('../02-DOCS/campanas.openapi.yaml');
    const ajv = new Ajv({ strict: false, validateFormats: false });
    function check(name: string, value: unknown) {
      const validate = ajv.compile(spec.components.schemas[name]);
      assert.ok(validate(value), name + ': ' + ajv.errorsText(validate.errors));
    }
    const { rows } = await pool.query(
      'SELECT payload,recibo,resumen FROM campanas.derivaciones WHERE resumen IS NOT NULL',
    );
    for (const { payload, recibo, resumen } of rows) {
      check('Referral', payload);
      if (recibo) check('Receipt', recibo);
      check('Summary', resumen);
    }
    check('Health', await api('/health'));
    check('Catalogs', await api('/catalogs'));
    check('Page', await api('/referrals/changes?cursor=0'));
    check('Results', await api('/referrals/batch', { items: [{}] }));
  },
);
