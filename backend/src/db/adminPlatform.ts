import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne } from './client.js';

function toNum(v: unknown) {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'string') return Number(v) || 0;
  return 0;
}

export async function getPlatformDashboardStats() {
  const row = await queryOne<
    RowDataPacket & {
      manufacturers: number;
      retailers: number;
      activeTemplates: number;
      activeCampaigns: number;
      assetsStored: number;
      downloadsThisMonth: number;
      totalDownloads: number;
    }
  >(
    `SELECT
       (SELECT COUNT(*) FROM manufacturers WHERE status = 'ACTIVE') AS manufacturers,
       (SELECT COUNT(*) FROM retailers WHERE status = 'ACTIVE') AS retailers,
       (SELECT COUNT(*) FROM templates WHERE visibility = 'PUBLIC') AS activeTemplates,
       (SELECT COUNT(*) FROM templates WHERE visibility = 'PUBLIC') AS activeCampaigns,
       (
         (SELECT COUNT(*) FROM manufacturer_logos)
         + (SELECT COUNT(*) FROM templates WHERE backgroundImage IS NOT NULL AND backgroundImage <> '')
       ) AS assetsStored,
       (
         SELECT COUNT(*)
         FROM asset_activity_events
         WHERE eventType = 'download'
           AND createdAt >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')
       ) AS downloadsThisMonth,
       (
         SELECT COUNT(*)
         FROM asset_activity_events
         WHERE eventType = 'download'
       ) AS totalDownloads`,
  );

  return {
    manufacturers: toNum(row?.manufacturers),
    retailers: toNum(row?.retailers),
    activeTemplates: toNum(row?.activeTemplates),
    activeCampaigns: toNum(row?.activeCampaigns),
    assetsStored: toNum(row?.assetsStored),
    downloadsThisMonth: toNum(row?.downloadsThisMonth),
    totalDownloads: toNum(row?.totalDownloads),
  };
}

export type ManufacturerListRow = RowDataPacket & {
  id: string;
  userId: string;
  companyName: string;
  contactName: string | null;
  contactEmail: string | null;
  phone: string | null;
  status: string;
  plan: string;
  maxRetailers: number | null;
  maxTemplates: number | null;
  createdAt: Date;
  username: string;
  userEmail: string | null;
  retailerCount: number;
  templateCount: number;
  downloadCount: number;
};

export async function listManufacturersForAdmin() {
  return query<ManufacturerListRow>(
    `SELECT
       m.id, m.userId, m.companyName, m.contactName, m.contactEmail, m.phone,
       m.status, m.plan, m.maxRetailers, m.maxTemplates, m.createdAt,
       u.username, u.email AS userEmail,
       (SELECT COUNT(*) FROM retailers r WHERE r.manufacturerId = m.id AND r.status = 'ACTIVE') AS retailerCount,
       (SELECT COUNT(*) FROM templates t WHERE t.manufacturerId = m.id) AS templateCount,
       (
         SELECT COUNT(*)
         FROM asset_activity_events e
         JOIN templates t2 ON t2.id = e.templateId
         WHERE t2.manufacturerId = m.id AND e.eventType = 'download'
       ) AS downloadCount
     FROM manufacturers m
     JOIN users u ON u.id = m.userId
     ORDER BY m.createdAt DESC`,
  );
}

export async function getManufacturerAdminDetail(manufacturerId: string) {
  const manufacturer = await queryOne<
    RowDataPacket & {
      id: string;
      userId: string;
      companyName: string;
      contactName: string | null;
      contactEmail: string | null;
      phone: string | null;
      status: string;
      plan: string;
      maxRetailers: number | null;
      maxTemplates: number | null;
      logo: string | null;
      city: string | null;
      state: string | null;
      createdAt: Date;
      username: string;
      userEmail: string | null;
    }
  >(
    `SELECT m.*, u.username, u.email AS userEmail
     FROM manufacturers m
     JOIN users u ON u.id = m.userId
     WHERE m.id = ?
     LIMIT 1`,
    [manufacturerId],
  );

  if (!manufacturer) return null;

  const stats = await queryOne<
    RowDataPacket & { retailers: number; templates: number; downloads: number; shares: number }
  >(
    `SELECT
       (SELECT COUNT(*) FROM retailers r WHERE r.manufacturerId = ? AND r.status = 'ACTIVE') AS retailers,
       (SELECT COUNT(*) FROM templates t WHERE t.manufacturerId = ?) AS templates,
       (
         SELECT COUNT(*)
         FROM asset_activity_events e
         JOIN templates t2 ON t2.id = e.templateId
         WHERE t2.manufacturerId = ? AND e.eventType = 'download'
       ) AS downloads,
       (
         SELECT COUNT(*)
         FROM asset_activity_events e
         JOIN templates t2 ON t2.id = e.templateId
         WHERE t2.manufacturerId = ? AND e.eventType = 'share'
       ) AS shares`,
    [manufacturerId, manufacturerId, manufacturerId, manufacturerId],
  );

  return {
    ...manufacturer,
    stats: {
      retailers: toNum(stats?.retailers),
      templates: toNum(stats?.templates),
      downloads: toNum(stats?.downloads),
      shares: toNum(stats?.shares),
    },
  };
}

export type AdminRetailerListRow = RowDataPacket & {
  id: string;
  storeName: string;
  retailerName: string | null;
  city: string | null;
  state: string | null;
  status: string;
  manufacturerId: string;
  manufacturerName: string;
  createdAt: Date;
};

export async function listRetailersForAdmin(filters: {
  manufacturerId?: string;
  state?: string;
  city?: string;
  status?: string;
}) {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.manufacturerId) {
    clauses.push('r.manufacturerId = ?');
    params.push(filters.manufacturerId);
  }
  if (filters.state) {
    clauses.push('r.state = ?');
    params.push(filters.state);
  }
  if (filters.city) {
    clauses.push('r.city = ?');
    params.push(filters.city);
  }
  if (filters.status) {
    clauses.push('r.status = ?');
    params.push(filters.status);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return query<AdminRetailerListRow>(
    `SELECT r.id, r.storeName, r.retailerName, r.city, r.state, r.status,
            r.manufacturerId, m.companyName AS manufacturerName, r.createdAt
     FROM retailers r
     JOIN manufacturers m ON m.id = r.manufacturerId
     ${where}
     ORDER BY r.createdAt DESC
     LIMIT 500`,
    params,
  );
}

export async function getPlatformDownloadsByMonth(months = 6) {
  return query<RowDataPacket & { month: string; downloads: number }>(
    `SELECT DATE_FORMAT(createdAt, '%Y-%m') AS month, COUNT(*) AS downloads
     FROM asset_activity_events
     WHERE eventType = 'download'
       AND createdAt >= DATE_SUB(CURRENT_DATE, INTERVAL ? MONTH)
     GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
     ORDER BY month ASC`,
    [months],
  );
}

export async function getTopManufacturersByDownloads(limit = 10) {
  return query<RowDataPacket & { manufacturerId: string; companyName: string; downloads: number }>(
    `SELECT m.id AS manufacturerId, m.companyName,
            COUNT(*) AS downloads
     FROM asset_activity_events e
     JOIN templates t ON t.id = e.templateId
     JOIN manufacturers m ON m.id = t.manufacturerId
     WHERE e.eventType = 'download'
     GROUP BY m.id, m.companyName
     ORDER BY downloads DESC
     LIMIT ?`,
    [limit],
  );
}
