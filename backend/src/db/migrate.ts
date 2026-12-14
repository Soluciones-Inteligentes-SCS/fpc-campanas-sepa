import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { transaction, persistRecord, pool } from './postgres';
import type { StoreState } from '../seed-data';

async function migrate() {
  await transaction(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(81237435)');
    for (const file of ['001.sql', '002.sql'])
      await db.query(readFileSync(join(__dirname, file), 'utf8'));
    if ((await db.query('SELECT 1 FROM campanas.portal')).rowCount) return;
    if (process.env.NODE_ENV === 'production' && !process.env.FPC_IMPORT_FILE)
      throw Error('Indique FPC_IMPORT_FILE con una copia verificada de producción');
    const file =
      process.env.FPC_IMPORT_FILE ||
      join(process.env.FPC_DATA_DIR || join(__dirname, '../../data'), 'store.json');
    const { records, ...portal }: StoreState = JSON.parse(readFileSync(file, 'utf8'));
    if (
      !Array.isArray(portal.usuarios) ||
      !Array.isArray(portal.campanas) ||
      new Set(records.map((r) => r.clientId)).size !== records.length
    )
      throw Error('Origen inválido');
    await db.query('INSERT INTO campanas.portal(data) VALUES($1)', [portal]);
    for (const r of records.reverse()) {
      // La existencia de una firma histórica requiere conciliación antes de emitir constancia.
      delete r.evidenceId;
      await persistRecord(db, r);
    }
    console.log('Registros importados:', records.length);
  });
}
migrate()
  .catch((e) => {
    console.error('Migración fallida', e.code || e.message);
    process.exitCode = 1;
  })
  .finally(() => pool?.end());
