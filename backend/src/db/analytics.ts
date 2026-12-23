import type { RowDataPacket } from 'mysql2/promise';
import { query } from './client.js';

const eventRangeJoin = `
  FROM asset_activity_events e
  JOIN templates t ON t.id = e.templateId
  WHERE t.manufacturerId = ? AND e.createdAt >= ? AND e.createdAt <= ?
`;

export async function distinctEngagedRetailers(
  manufacturerId: string,
  start: Date,
  end: Date,
) {
  return query<{ retailerId: string } & RowDataPacket>(
    `SELECT DISTINCT e.retailerId
     ${eventRangeJoin}`,
    [manufacturerId, start, end],
  );
}

export async function timelineByDay(manufacturerId: string, start: Date, end: Date) {
  return query<RowDataPacket & { day: string; downloads: number; shares: number }>(
    `SELECT DATE(e.createdAt) AS day,
            SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END) AS downloads,
            SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END) AS shares
     ${eventRangeJoin}
     GROUP BY DATE(e.createdAt)
     ORDER BY day ASC`,
    [manufacturerId, start, end],
  );
}

export async function topRetailers(
  manufacturerId: string,
  start: Date,
  end: Date,
  limit = 10,
) {
  return query<
    RowDataPacket & { retailerId: string; retailerName: string; downloads: number; shares: number }
  >(
    `SELECT r.id AS retailerId, r.storeName AS retailerName,
            SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END) AS downloads,
            SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END) AS shares
     FROM asset_activity_events e
     JOIN retailers r ON r.id = e.retailerId
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ? AND e.createdAt >= ? AND e.createdAt <= ?
     GROUP BY r.id, r.storeName
     ORDER BY downloads DESC, shares DESC
     LIMIT ?`,
    [manufacturerId, start, end, limit],
  );
}

export async function topCampaigns(
  manufacturerId: string,
  start: Date,
  end: Date,
  limit = 10,
) {
  return query<
    RowDataPacket & {
      templateId: string;
      campaignName: string;
      downloads: number;
      shares: number;
      retailers: number;
    }
  >(
    `SELECT t.id AS templateId, t.name AS campaignName,
            SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END) AS downloads,
            SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END) AS shares,
            COUNT(DISTINCT e.retailerId) AS retailers
     ${eventRangeJoin}
     GROUP BY t.id, t.name
     ORDER BY downloads DESC, shares DESC
     LIMIT ?`,
    [manufacturerId, start, end, limit],
  );
}

export async function campaignTable(manufacturerId: string, start: Date, end: Date, limit = 10) {
  return query<
    RowDataPacket & {
      templateId: string;
      campaignName: string;
      downloads: number;
      shares: number;
      retailers: number;
      createdAt: Date;
    }
  >(
    `SELECT t.id AS templateId, t.name AS campaignName,
            COALESCE(SUM(CASE WHEN e.eventType = 'download' THEN 1 ELSE 0 END), 0) AS downloads,
            COALESCE(SUM(CASE WHEN e.eventType = 'share' THEN 1 ELSE 0 END), 0) AS shares,
            COUNT(DISTINCT e.retailerId) AS retailers,
            t.createdAt
     FROM templates t
     LEFT JOIN asset_activity_events e ON e.templateId = t.id AND e.createdAt >= ? AND e.createdAt <= ?
     WHERE t.manufacturerId = ?
     GROUP BY t.id, t.name, t.createdAt
     ORDER BY t.createdAt DESC
     LIMIT ?`,
    [start, end, manufacturerId, limit],
  );
}

export async function heatmap(manufacturerId: string, start: Date, end: Date) {
  return query<RowDataPacket & { retailerName: string; dayNum: number; value: number }>(
    `SELECT r.storeName AS retailerName, DAYOFWEEK(e.createdAt) AS dayNum, COUNT(*) AS value
     FROM asset_activity_events e
     JOIN retailers r ON r.id = e.retailerId
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ? AND e.createdAt >= ? AND e.createdAt <= ?
     GROUP BY r.storeName, DAYOFWEEK(e.createdAt)
     ORDER BY value DESC`,
    [manufacturerId, start, end],
  );
}

export async function findRecentActivityForManufacturer(
  manufacturerId: string,
  start: Date,
  end: Date,
  limit: number,
) {
  return query<
    RowDataPacket & {
      eventType: string;
      createdAt: Date;
      storeName: string;
      templateName: string;
    }
  >(
    `SELECT e.eventType, e.createdAt, r.storeName, t.name AS templateName
     FROM asset_activity_events e
     JOIN retailers r ON r.id = e.retailerId
     JOIN templates t ON t.id = e.templateId
     WHERE t.manufacturerId = ? AND e.createdAt >= ? AND e.createdAt <= ?
     ORDER BY e.createdAt DESC
     LIMIT ?`,
    [manufacturerId, start, end, limit],
  );
}
