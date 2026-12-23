import { v4 as uuidv4 } from 'uuid';
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';

export type AssetActivityEventType = 'download' | 'share';

export async function recordAssetActivityEvent(
  templateId: string,
  retailerId: string,
  eventType: AssetActivityEventType,
  createdAt?: Date,
) {
  const id = uuidv4();
  if (createdAt) {
    await execute(
      `INSERT INTO asset_activity_events (id, templateId, retailerId, eventType, createdAt)
       VALUES (?, ?, ?, ?, ?)`,
      [id, templateId, retailerId, eventType, createdAt],
    );
    return;
  }

  await execute(
    `INSERT INTO asset_activity_events (id, templateId, retailerId, eventType, createdAt)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
    [id, templateId, retailerId, eventType],
  );
}

export async function countAllTimeEventsForManufacturer(manufacturerId: string) {
  const row = await queryOne<{ downloads: number; shares: number } & RowDataPacket>(
    `SELECT
       COALESCE(SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END), 0) AS downloads,
       COALESCE(SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END), 0) AS shares
     FROM asset_activity_events e
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ?`,
    [manufacturerId],
  );

  return {
    downloads: Number(row?.downloads ?? 0),
    shares: Number(row?.shares ?? 0),
  };
}

export async function countEventsForManufacturerInRange(
  manufacturerId: string,
  start: Date,
  end: Date,
) {
  const row = await queryOne<{ downloads: number; shares: number } & RowDataPacket>(
    `SELECT
       COALESCE(SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END), 0) AS downloads,
       COALESCE(SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END), 0) AS shares
     FROM asset_activity_events e
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ? AND e.createdAt >= ? AND e.createdAt <= ?`,
    [manufacturerId, start, end],
  );

  return {
    downloads: Number(row?.downloads ?? 0),
    shares: Number(row?.shares ?? 0),
  };
}

export async function aggregateAllTimeSharesForManufacturer(manufacturerId: string) {
  return queryOne<{ downloads: number; shares: number } & RowDataPacket>(
    `SELECT COALESCE(SUM(s.downloads), 0) AS downloads, COALESCE(SUM(s.shares), 0) AS shares
     FROM asset_shares s
     JOIN templates t ON t.id = s.templateId
     WHERE t.manufacturerId = ?`,
    [manufacturerId],
  );
}
