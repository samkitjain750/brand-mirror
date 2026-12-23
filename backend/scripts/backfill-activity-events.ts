/**
 * Backfill asset_activity_events from asset_shares and seed retailer-scaled activity.
 *
 * Usage (from backend/):
 *   npm run db:backfill-activity
 *
 * Env:
 *   BACKFILL_MANUFACTURER_USERNAME — default mfg_admin
 *   BACKFILL_DOWNLOAD_RATE — share of active retailers per template (default 0.35)
 *   BACKFILL_SHARE_RATE — shares as fraction of downloads (default 0.25)
 */
import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import type { RowDataPacket } from 'mysql2/promise';
import { disconnectDatabase, execute, query, queryOne } from '../src/db/client.js';
import { countAllTimeEventsForManufacturer } from '../src/db/assetActivityEvents.js';
import { findManufacturerByUserId } from '../src/db/manufacturers.js';
import { findUserByUsername } from '../src/db/users.js';

const MFG_USERNAME = process.env.BACKFILL_MANUFACTURER_USERNAME ?? 'mfg_admin';
const DOWNLOAD_RATE = Number(process.env.BACKFILL_DOWNLOAD_RATE ?? 0.35);
const SHARE_RATE = Number(process.env.BACKFILL_SHARE_RATE ?? 0.25);

type ShareRow = RowDataPacket & {
  templateId: string;
  retailerId: string;
  downloads: number;
  shares: number;
};

type RetailerRow = RowDataPacket & { id: string };
type TemplateRow = RowDataPacket & { id: string };

function randomDateWithinDays(days: number): Date {
  const now = Date.now();
  const offsetMs = Math.floor(Math.random() * days * 24 * 60 * 60 * 1000);
  return new Date(now - offsetMs);
}

async function countEventsForPair(
  templateId: string,
  retailerId: string,
  eventType: 'download' | 'share',
) {
  const row = await queryOne<{ count: number } & RowDataPacket>(
    `SELECT COUNT(*) AS count
     FROM asset_activity_events
     WHERE templateId = ? AND retailerId = ? AND eventType = ?`,
    [templateId, retailerId, eventType],
  );
  return Number(row?.count ?? 0);
}

async function insertEvents(
  templateId: string,
  retailerId: string,
  eventType: 'download' | 'share',
  count: number,
  spreadDays: number,
) {
  if (count <= 0) return;

  const values: Array<[string, string, string, string, Date]> = [];
  for (let i = 0; i < count; i += 1) {
    values.push([uuidv4(), templateId, retailerId, eventType, randomDateWithinDays(spreadDays)]);
  }

  const chunkSize = 200;
  for (let i = 0; i < values.length; i += chunkSize) {
    const chunk = values.slice(i, i + chunkSize);
    const placeholders = chunk.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const flat = chunk.flat();
    await execute(
      `INSERT INTO asset_activity_events (id, templateId, retailerId, eventType, createdAt)
       VALUES ${placeholders}`,
      flat,
    );
  }
}

async function syncAssetSharesFromEvents(manufacturerId: string) {
  await execute(
    `DELETE s FROM asset_shares s
     JOIN templates t ON t.id = s.templateId
     WHERE t.manufacturerId = ?`,
    [manufacturerId],
  );

  await execute(
    `INSERT INTO asset_shares (id, templateId, retailerId, downloads, shares, createdAt, updatedAt)
     SELECT
       UUID(),
       e.templateId,
       e.retailerId,
       SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END),
       SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END),
       MIN(e.createdAt),
       MAX(e.createdAt)
     FROM asset_activity_events e
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ?
     GROUP BY e.templateId, e.retailerId`,
    [manufacturerId],
  );
}

async function main() {
  const user = await findUserByUsername(MFG_USERNAME);
  if (!user) throw new Error(`User not found: ${MFG_USERNAME}`);

  const manufacturer = await findManufacturerByUserId(user.id);
  if (!manufacturer) throw new Error(`Manufacturer profile not found for ${MFG_USERNAME}`);

  const shareRows = await query<ShareRow>(
    `SELECT s.templateId, s.retailerId, s.downloads, s.shares
     FROM asset_shares s
     JOIN templates t ON t.id = s.templateId
     WHERE t.manufacturerId = ?`,
    [manufacturer.id],
  );

  let migratedDownloads = 0;
  let migratedShares = 0;

  for (const row of shareRows) {
    const downloads = Number(row.downloads ?? 0);
    const shares = Number(row.shares ?? 0);
    const existingDownloads = await countEventsForPair(row.templateId, row.retailerId, 'download');
    const existingShares = await countEventsForPair(row.templateId, row.retailerId, 'share');

    const downloadGap = Math.max(0, downloads - existingDownloads);
    const shareGap = Math.max(0, shares - existingShares);

    await insertEvents(row.templateId, row.retailerId, 'download', downloadGap, 30);
    await insertEvents(row.templateId, row.retailerId, 'share', shareGap, 30);

    migratedDownloads += downloadGap;
    migratedShares += shareGap;
  }

  const [activeRetailers, templates] = await Promise.all([
    query<RetailerRow>(
      `SELECT id FROM retailers WHERE manufacturerId = ? AND status = 'ACTIVE'`,
      [manufacturer.id],
    ),
    query<TemplateRow>(
      `SELECT id FROM templates WHERE manufacturerId = ? AND visibility = 'PUBLIC'`,
      [manufacturer.id],
    ),
  ]);

  const retailerIds = activeRetailers.map((r) => r.id);
  const templateIds = templates.map((t) => t.id);

  if (!retailerIds.length || !templateIds.length) {
    console.log('No active retailers or public templates to seed.');
    return;
  }

  const targetDownloads = Math.round(retailerIds.length * DOWNLOAD_RATE * templateIds.length);
  const targetShares = Math.round(targetDownloads * SHARE_RATE);

  const current = await countAllTimeEventsForManufacturer(manufacturer.id);
  let downloadGap = Math.max(0, targetDownloads - current.downloads);
  let shareGap = Math.max(0, targetShares - current.shares);

  const seededDownloads: Array<{ templateId: string; retailerId: string }> = [];

  while (downloadGap > 0) {
    const templateId = templateIds[Math.floor(Math.random() * templateIds.length)];
    const retailerId = retailerIds[Math.floor(Math.random() * retailerIds.length)];
    await insertEvents(templateId, retailerId, 'download', 1, 7);
    seededDownloads.push({ templateId, retailerId });
    downloadGap -= 1;
  }

  while (shareGap > 0) {
    const source =
      seededDownloads.length > 0
        ? seededDownloads[Math.floor(Math.random() * seededDownloads.length)]
        : {
            templateId: templateIds[Math.floor(Math.random() * templateIds.length)],
            retailerId: retailerIds[Math.floor(Math.random() * retailerIds.length)],
          };
    await insertEvents(source.templateId, source.retailerId, 'share', 1, 7);
    shareGap -= 1;
  }

  await syncAssetSharesFromEvents(manufacturer.id);

  const final = await countAllTimeEventsForManufacturer(manufacturer.id);
  console.log('Backfill complete.');
  console.log(`  Migrated from asset_shares: +${migratedDownloads} downloads, +${migratedShares} shares`);
  console.log(`  Active retailers: ${retailerIds.length}`);
  console.log(`  Public templates: ${templateIds.length}`);
  console.log(`  Totals now: ${final.downloads} downloads, ${final.shares} shares`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
