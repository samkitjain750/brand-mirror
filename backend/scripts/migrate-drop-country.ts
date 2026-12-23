import { disconnectDatabase, getPool } from '../src/db/client.js';

const drops = [
  'ALTER TABLE manufacturers DROP COLUMN country',
  'ALTER TABLE retailers DROP COLUMN country',
];

async function main() {
  const pool = getPool();
  for (const sql of drops) {
    try {
      await pool.query(sql);
      console.log('OK:', sql);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === 'ER_CANT_DROP_FIELD_OR_KEY') {
        console.log('Skip (already dropped):', sql);
        continue;
      }
      throw err;
    }
  }
  console.log('Country column removal complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
