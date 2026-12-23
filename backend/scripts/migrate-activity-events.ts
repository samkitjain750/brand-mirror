import { disconnectDatabase, getPool } from '../src/db/client.js';

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS asset_activity_events (
  id VARCHAR(191) NOT NULL,
  templateId VARCHAR(191) NOT NULL,
  retailerId VARCHAR(191) NOT NULL,
  eventType ENUM('download', 'share') NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  INDEX asset_activity_events_templateId_createdAt (templateId, createdAt),
  INDEX asset_activity_events_retailerId_createdAt (retailerId, createdAt),
  INDEX asset_activity_events_createdAt (createdAt),
  CONSTRAINT asset_activity_events_templateId_fkey
    FOREIGN KEY (templateId) REFERENCES templates(id) ON DELETE CASCADE,
  CONSTRAINT asset_activity_events_retailerId_fkey
    FOREIGN KEY (retailerId) REFERENCES retailers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

async function main() {
  const pool = getPool();
  await pool.query(CREATE_TABLE);
  console.log('asset_activity_events table ready.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
