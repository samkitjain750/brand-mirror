import { disconnectDatabase, getPool } from '../src/db/client.js';

const INDEX_NAME = 'templates_manufacturerId_updatedAt';

async function main() {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM information_schema.statistics
     WHERE table_schema = DATABASE()
       AND table_name = 'templates'
       AND index_name = ?`,
    [INDEX_NAME],
  );
  const exists = Number((rows as { cnt: number }[])[0]?.cnt ?? 0) > 0;
  if (exists) {
    console.log(`Index ${INDEX_NAME} already exists.`);
    return;
  }

  await pool.query(
    `CREATE INDEX ${INDEX_NAME} ON templates (manufacturerId, updatedAt DESC)`,
  );
  console.log(`Created index ${INDEX_NAME}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
