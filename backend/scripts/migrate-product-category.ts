import { disconnectDatabase, getPool } from '../src/db/client.js';

async function main() {
  const pool = getPool();
  const sql =
    'ALTER TABLE exhibition_leads MODIFY COLUMN productCategory VARCHAR(255) NULL';
  await pool.query(sql);
  console.log('OK:', sql);
  console.log('Product category column migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
