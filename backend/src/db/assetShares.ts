import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';

export async function upsertAssetShareDownload(templateId: string, retailerId: string) {
  const existing = await queryOne<{ id: string } & RowDataPacket>(
    'SELECT id FROM asset_shares WHERE templateId = ? AND retailerId = ? LIMIT 1',
    [templateId, retailerId],
  );
  if (existing) {
    await execute(
      `UPDATE asset_shares SET downloads = downloads + 1, updatedAt = CURRENT_TIMESTAMP(3)
       WHERE templateId = ? AND retailerId = ?`,
      [templateId, retailerId],
    );
    return;
  }
  const id = uuidv4();
  await execute(
    `INSERT INTO asset_shares (id, templateId, retailerId, downloads, shares, createdAt, updatedAt)
     VALUES (?, ?, ?, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [id, templateId, retailerId],
  );
}

export async function upsertAssetShareShare(templateId: string, retailerId: string) {
  const existing = await queryOne<{ id: string } & RowDataPacket>(
    'SELECT id FROM asset_shares WHERE templateId = ? AND retailerId = ? LIMIT 1',
    [templateId, retailerId],
  );
  if (existing) {
    await execute(
      `UPDATE asset_shares SET shares = shares + 1, updatedAt = CURRENT_TIMESTAMP(3)
       WHERE templateId = ? AND retailerId = ?`,
      [templateId, retailerId],
    );
    return;
  }
  const id = uuidv4();
  await execute(
    `INSERT INTO asset_shares (id, templateId, retailerId, downloads, shares, createdAt, updatedAt)
     VALUES (?, ?, ?, 0, 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [id, templateId, retailerId],
  );
}

export async function aggregateSharesForRetailer(retailerId: string) {
  return queryOne<{ downloads: number; shares: number; count: number } & RowDataPacket>(
    `SELECT COALESCE(SUM(downloads), 0) AS downloads, COALESCE(SUM(shares), 0) AS shares, COUNT(*) AS count
     FROM asset_shares WHERE retailerId = ?`,
    [retailerId],
  );
}

export async function aggregateSharesForManufacturerInRange(
  manufacturerId: string,
  start: Date,
  end: Date,
) {
  return queryOne<{ downloads: number; shares: number; count: number } & RowDataPacket>(
    `SELECT COALESCE(SUM(s.downloads), 0) AS downloads, COALESCE(SUM(s.shares), 0) AS shares, COUNT(*) AS count
     FROM asset_shares s
     JOIN templates t ON t.id = s.templateId
     WHERE t.manufacturerId = ? AND s.updatedAt >= ? AND s.updatedAt <= ?`,
    [manufacturerId, start, end],
  );
}

export async function retailerStatsByIds(retailerIds: string[]) {
  if (!retailerIds.length) return [];
  const placeholders = retailerIds.map(() => '?').join(', ');
  return query<
    RowDataPacket & {
      retailerId: string;
      downloads: number;
      shares: number;
      templatesShared: number;
      lastActivityAt: Date | null;
    }
  >(
    `SELECT retailerId,
            COALESCE(SUM(downloads), 0) AS downloads,
            COALESCE(SUM(shares), 0) AS shares,
            COUNT(DISTINCT CASE WHEN shares > 0 THEN templateId END) AS templatesShared,
            MAX(updatedAt) AS lastActivityAt
     FROM asset_shares
     WHERE retailerId IN (${placeholders})
     GROUP BY retailerId`,
    retailerIds,
  );
}

export async function monthlyStatsForRetailer(retailerId: string) {
  return query<RowDataPacket & { month: string; downloads: number; shares: number }>(
    `SELECT DATE_FORMAT(updatedAt, '%Y-%m') AS month, SUM(downloads) AS downloads, SUM(shares) AS shares
     FROM asset_shares
     WHERE retailerId = ?
     GROUP BY DATE_FORMAT(updatedAt, '%Y-%m')
     ORDER BY month DESC
     LIMIT 12`,
    [retailerId],
  );
}

export async function findRecentSharesForManufacturer(
  manufacturerId: string,
  start: Date,
  end: Date,
  limit: number,
) {
  return query<
    RowDataPacket & {
      downloads: number;
      shares: number;
      updatedAt: Date;
      storeName: string;
      templateName: string;
    }
  >(
    `SELECT s.downloads, s.shares, s.updatedAt, r.storeName, t.name AS templateName
     FROM asset_shares s
     JOIN retailers r ON r.id = s.retailerId
     JOIN templates t ON t.id = s.templateId
     WHERE t.manufacturerId = ? AND s.updatedAt >= ? AND s.updatedAt <= ?
     ORDER BY s.updatedAt DESC
     LIMIT ?`,
    [manufacturerId, start, end, limit],
  );
}
