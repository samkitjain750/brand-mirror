import { disconnectDatabase, getPool } from '../src/db/client.js';

async function main() {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS demo_requests (
      id VARCHAR(36) PRIMARY KEY,
      companyName VARCHAR(191) NOT NULL,
      contactPerson VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL,
      phone VARCHAR(32) NOT NULL,
      businessType VARCHAR(64) NOT NULL,
      industry VARCHAR(64) NULL,
      retailerCount VARCHAR(32) NULL,
      state VARCHAR(100) NOT NULL,
      city VARCHAR(100) NOT NULL,
      message TEXT NULL,
      status ENUM('new', 'contacted', 'demo_scheduled', 'converted', 'closed') NOT NULL DEFAULT 'new',
      notes TEXT NULL,
      assignedTo VARCHAR(191) NULL,
      demoScheduledAt DATETIME(3) NULL,
      contactedAt DATETIME(3) NULL,
      convertedAt DATETIME(3) NULL,
      createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX demo_requests_status (status),
      INDEX demo_requests_createdAt (createdAt),
      INDEX demo_requests_companyName (companyName)
    )
  `);

  console.log('OK: demo_requests table ready');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
