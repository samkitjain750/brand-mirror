import { disconnectDatabase, getPool } from '../src/db/client.js';

async function getUsersIdColumnType(pool: Awaited<ReturnType<typeof getPool>>): Promise<string> {
  const [rows] = await pool.query(
    `SELECT COLUMN_TYPE AS columnType
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'id'
     LIMIT 1`,
  );
  const columnType = (rows as { columnType?: string }[])[0]?.columnType;
  return columnType ?? 'varchar(36)';
}

async function main() {
  const pool = getPool();

  const [existing] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'audit_logs'`,
  );
  if (Number((existing as { cnt: number }[])[0]?.cnt ?? 0) > 0) {
    console.log('audit_logs table already exists.');
    return;
  }

  const userIdType = await getUsersIdColumnType(pool);

  await pool.query(`
    CREATE TABLE audit_logs (
      id VARCHAR(36) PRIMARY KEY,
      actorUserId ${userIdType} NULL,
      actorUsername VARCHAR(191) NULL,
      action VARCHAR(64) NOT NULL,
      entityType VARCHAR(64) NULL,
      entityId VARCHAR(36) NULL,
      metadata JSON NULL,
      ipAddress VARCHAR(64) NULL,
      createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX audit_logs_createdAt (createdAt),
      INDEX audit_logs_action (action),
      FOREIGN KEY (actorUserId) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  console.log(`Created audit_logs table (actorUserId ${userIdType}).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
