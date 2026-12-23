import { disconnectDatabase, getPool } from '../src/db/client.js';

const manufacturerColumns = [
  "ALTER TABLE manufacturers ADD COLUMN contactName VARCHAR(191) NULL",
  "ALTER TABLE manufacturers ADD COLUMN contactEmail VARCHAR(191) NULL",
  "ALTER TABLE manufacturers ADD COLUMN status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE'",
  "ALTER TABLE manufacturers ADD COLUMN plan ENUM('STARTER', 'PROFESSIONAL', 'ENTERPRISE') NOT NULL DEFAULT 'STARTER'",
  'ALTER TABLE manufacturers ADD COLUMN maxRetailers INT NULL',
  'ALTER TABLE manufacturers ADD COLUMN maxTemplates INT NULL',
];

async function runAlter(pool: Awaited<ReturnType<typeof getPool>>, sql: string) {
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
}

async function main() {
  const pool = getPool();

  try {
    await pool.query(
      "ALTER TABLE users MODIFY role ENUM('SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'MANUFACTURER', 'RETAILER') NOT NULL",
    );
    console.log('OK: users.role enum expanded');
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === 'ER_PARSE_ERROR' || code === 'ER_INVALID_DEFAULT') {
      console.log('Note: users.role enum may already include platform roles');
    } else {
      throw err;
    }
  }

  for (const sql of manufacturerColumns) {
    await runAlter(pool, sql);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id VARCHAR(36) PRIMARY KEY,
      actorUserId VARCHAR(36) NULL,
      actorUsername VARCHAR(191) NULL,
      action VARCHAR(64) NOT NULL,
      entityType VARCHAR(64) NULL,
      entityId VARCHAR(36) NULL,
      metadata JSON NULL,
      ipAddress VARCHAR(64) NULL,
      createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX audit_logs_createdAt (createdAt),
      INDEX audit_logs_action (action)
    )
  `);
  console.log('OK: audit_logs table (without FK — see migrate-audit-logs.ts)');

  await pool.query("UPDATE users SET role = 'SUPER_ADMIN' WHERE role = 'ADMIN'");
  console.log('OK: existing ADMIN users upgraded to SUPER_ADMIN');

  console.log('Admin platform migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
