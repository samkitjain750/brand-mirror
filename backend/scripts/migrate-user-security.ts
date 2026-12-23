import { disconnectDatabase, getPool } from '../src/db/client.js';

const alters = [
  'ALTER TABLE users ADD COLUMN emailVerified BOOLEAN NOT NULL DEFAULT FALSE',
  'ALTER TABLE users ADD COLUMN emailVerifiedAt DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN verificationCode VARCHAR(6) NULL',
  'ALTER TABLE users ADD COLUMN verificationExpiry DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN verificationAttempts INT NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN verificationLastSentAt DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN resetCode VARCHAR(6) NULL',
  'ALTER TABLE users ADD COLUMN resetExpiry DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN resetAttempts INT NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN resetRequestCount INT NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN resetRequestWindowStart DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN resetLastSentAt DATETIME(3) NULL',
  'ALTER TABLE users ADD COLUMN passwordUpdatedAt DATETIME(3) NULL',
  `CREATE TABLE IF NOT EXISTS password_reset_logs (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    email VARCHAR(191) NOT NULL,
    action ENUM('REQUEST', 'VERIFY_FAILED', 'VERIFY_SUCCESS', 'RESET_SUCCESS') NOT NULL,
    ipAddress VARCHAR(64) NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  )`,
];

async function main() {
  const pool = getPool();
  for (const sql of alters) {
    try {
      await pool.query(sql);
      console.log('OK:', sql.slice(0, 72));
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === 'ER_DUP_FIELDNAME' || code === 'ER_TABLE_EXISTS_ERROR') {
        console.log('Skip (exists):', sql.slice(0, 72));
        continue;
      }
      throw err;
    }
  }
  console.log('User security migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
