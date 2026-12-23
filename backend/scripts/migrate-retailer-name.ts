import { disconnectDatabase, getPool } from '../src/db/client.js';

async function main() {
  const pool = getPool();
  const sql = 'ALTER TABLE retailers ADD COLUMN retailerName VARCHAR(191) NULL';
  try {
    await pool.query(sql);
    console.log('OK:', sql);
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === 'ER_DUP_FIELDNAME') {
      console.log('Skip (exists):', sql);
    } else {
      throw err;
    }
  }

  await pool.query(
    `UPDATE retailers
     SET retailerName = storeName
     WHERE retailerName IS NULL OR TRIM(retailerName) = ''`,
  );

  console.log('Retailer name migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
