/**
 * Multiply all download/share activity by a factor (default 4).
 * Updates asset_activity_events (source of truth for charts) then rebuilds asset_shares (retailer totals).
 *
 * Usage: SCALE_FACTOR=4 npm run db:scale-activity
 */
import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import type { RowDataPacket } from 'mysql2/promise';
import { disconnectDatabase, execute, query } from '../src/db/client.js';
import { countAllTimeEventsForManufacturer } from '../src/db/assetActivityEvents.js';

const SCALE_FACTOR = Math.max(1, Number(process.env.SCALE_FACTOR ?? 4));
const EXTRA_COPIES = SCALE_FACTOR - 1;

type EventRow = RowDataPacket & {
  templateId: string;
  retailerId: string;
  eventType: 'download' | 'share';
  createdAt: Date;
};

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
  if (EXTRA_COPIES <= 0) {
    console.log('SCALE_FACTOR is 1 — nothing to do.');
    return;
  }

  const before = await query<{ manufacturerId: string; downloads: number; shares: number } & RowDataPacket>(
    `SELECT t.manufacturerId,
            SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END) AS downloads,
            SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END) AS shares
     FROM asset_activity_events e
     JOIN templates t ON t.id = e.templateId
     GROUP BY t.manufacturerId`,
  );

  console.log(`Scaling activity events ×${SCALE_FACTOR} (${EXTRA_COPIES} extra copies per event)…`);

  const events = await query<EventRow>(
    `SELECT templateId, retailerId, eventType, createdAt FROM asset_activity_events`,
  );

  let inserted = 0;
  const chunk: Array<[string, string, string, string, Date]> = [];

  const flush = async () => {
    if (!chunk.length) return;
    const placeholders = chunk.map(() => '(?, ?, ?, ?, ?)').join(', ');
    await execute(
      `INSERT INTO asset_activity_events (id, templateId, retailerId, eventType, createdAt)
       VALUES ${placeholders}`,
      chunk.flat(),
    );
    inserted += chunk.length;
    chunk.length = 0;
  };

  for (const row of events) {
    for (let i = 0; i < EXTRA_COPIES; i += 1) {
      const jitterMs = Math.floor(Math.random() * 60 * 60 * 1000);
      const createdAt = new Date(new Date(row.createdAt).getTime() + jitterMs);
      chunk.push([uuidv4(), row.templateId, row.retailerId, row.eventType, createdAt]);
      if (chunk.length >= 200) await flush();
    }
  }
  await flush();

  console.log(`Inserted ${inserted.toLocaleString()} duplicate events.`);

  const manufacturers = await query<{ id: string } & RowDataPacket>(`SELECT id FROM manufacturers`);
  for (const m of manufacturers) {
    await syncAssetSharesFromEvents(m.id);
  }

  console.log('Rebuilt asset_shares for all manufacturers.');

  for (const m of manufacturers) {
    const totals = await countAllTimeEventsForManufacturer(m.id);
    const prev = before.find((b) => b.manufacturerId === m.id);
    console.log(
      `  ${m.id}: ${prev?.downloads ?? 0}→${totals.downloads} downloads, ${prev?.shares ?? 0}→${totals.shares} shares`,
    );
  }

  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
