import { disconnectDatabase, getPool } from '../src/db/client.js';

const alters = [
  'ALTER TABLE manufacturers ADD COLUMN addressLine1 VARCHAR(191) NULL',
  'ALTER TABLE manufacturers ADD COLUMN city VARCHAR(100) NULL',
  'ALTER TABLE manufacturers ADD COLUMN state VARCHAR(100) NULL',
  'ALTER TABLE manufacturers ADD COLUMN pincode VARCHAR(20) NULL',
  'ALTER TABLE retailers ADD COLUMN addressLine1 VARCHAR(191) NULL',
  'ALTER TABLE retailers ADD COLUMN city VARCHAR(100) NULL',
  'ALTER TABLE retailers ADD COLUMN state VARCHAR(100) NULL',
  'ALTER TABLE retailers ADD COLUMN pincode VARCHAR(20) NULL',
];

async function main() {
  const pool = getPool();
  for (const sql of alters) {
    try {
      await pool.query(sql);
      console.log('OK:', sql.slice(0, 72));
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === 'ER_DUP_FIELDNAME') {
        console.log('Skip (exists):', sql.slice(0, 72));
        continue;
      }
      throw err;
    }
  }

  await pool.query(
    `UPDATE manufacturers
     SET addressLine1 = TRIM(address)
     WHERE address IS NOT NULL AND TRIM(address) != ''
       AND (addressLine1 IS NULL OR TRIM(addressLine1) = '')`,
  );
  await pool.query(
    `UPDATE retailers
     SET addressLine1 = TRIM(address)
     WHERE address IS NOT NULL AND TRIM(address) != ''
       AND (addressLine1 IS NULL OR TRIM(addressLine1) = '')`,
  );

  console.log('Address fields migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
