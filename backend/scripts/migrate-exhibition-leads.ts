import { disconnectDatabase, getPool } from '../src/db/client.js';

async function main() {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS exhibition_leads (
      id VARCHAR(36) PRIMARY KEY,
      firstName VARCHAR(191) NULL,
      lastName VARCHAR(191) NULL,
      designation VARCHAR(191) NULL,
      companyName VARCHAR(191) NOT NULL,
      mobileNumber VARCHAR(32) NULL,
      whatsappNumber VARCHAR(32) NULL,
      email VARCHAR(191) NULL,
      website VARCHAR(512) NULL,
      instagramHandle VARCHAR(191) NULL,
      address TEXT NULL,
      city VARCHAR(100) NULL,
      state VARCHAR(100) NULL,
      country VARCHAR(100) NULL,
      businessType VARCHAR(64) NULL,
      productCategory VARCHAR(255) NULL,
      retailerNetworkSize VARCHAR(32) NULL,
      multiCityDealers ENUM('Yes', 'No') NULL,
      statesServed VARCHAR(191) NULL,
      marketingCreativesFrequency VARCHAR(32) NULL,
      wantsPersonalizedCreatives ENUM('Yes', 'No', 'Maybe') NULL,
      sendsFestivalCreatives ENUM('Yes', 'No') NULL,
      hasMarketingTeam ENUM('Yes', 'No') NULL,
      marketingTeamSize VARCHAR(32) NULL,
      wantsDemo ENUM('Yes', 'No') NULL,
      immediateRequirement ENUM('Yes', 'No') NULL,
      score INT NOT NULL DEFAULT 0,
      tier ENUM('hot', 'warm', 'cold') NOT NULL DEFAULT 'cold',
      whatsappSentAt DATETIME(3) NULL,
      source VARCHAR(64) NOT NULL DEFAULT 'exhibition_scan',
      rawOcrText TEXT NULL,
      createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX exhibition_leads_tier (tier),
      INDEX exhibition_leads_createdAt (createdAt),
      INDEX exhibition_leads_companyName (companyName)
    )
  `);
  console.log('OK: exhibition_leads table ready');

  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
