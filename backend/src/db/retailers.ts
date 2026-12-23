import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { execute, inClause, query, queryOne } from './client.js';
import type { StructuredAddress } from '../utils/address.js';
import { ADDRESS_UPDATE_SQL, toAddressColumns } from './addressColumns.js';
import type { RetailerStatus } from './enums.js';
import type { RetailerRow, UserRow } from './types.js';

export type RetailerWithUser = RetailerRow & {
  user: Pick<UserRow, 'id' | 'username' | 'email'>;
};

export async function findRetailerByUserId(userId: string) {
  return queryOne<RetailerRow>('SELECT * FROM retailers WHERE userId = ? LIMIT 1', [userId]);
}

export async function findRetailerById(id: string, conn?: PoolConnection) {
  return queryOne<RetailerRow>('SELECT * FROM retailers WHERE id = ? LIMIT 1', [id], conn);
}

export async function findRetailerWithManufacturerByUserId(userId: string) {
  return queryOne<
    RetailerRow & {
      manufacturer_id: string;
      manufacturer_userId: string;
      manufacturer_companyName: string;
      manufacturer_logo: string | null;
      manufacturer_address: string | null;
      manufacturer_addressLine1: string | null;
      manufacturer_city: string | null;
      manufacturer_state: string | null;
      manufacturer_pincode: string | null;
      manufacturer_phone: string | null;
    }
  >(
    `SELECT r.*,
            m.id AS manufacturer_id, m.userId AS manufacturer_userId, m.companyName AS manufacturer_companyName,
            m.logo AS manufacturer_logo, m.address AS manufacturer_address,
            m.addressLine1 AS manufacturer_addressLine1, m.city AS manufacturer_city,
            m.state AS manufacturer_state, m.pincode AS manufacturer_pincode, m.phone AS manufacturer_phone
     FROM retailers r
     JOIN manufacturers m ON m.id = r.manufacturerId
     WHERE r.userId = ?
     LIMIT 1`,
    [userId],
  );
}

export function mapRetailerWithManufacturer(row: NonNullable<Awaited<ReturnType<typeof findRetailerWithManufacturerByUserId>>>) {
  return {
    ...pickRetailer(row),
    manufacturer: {
      id: row.manufacturer_id,
      userId: row.manufacturer_userId,
      companyName: row.manufacturer_companyName,
      logo: row.manufacturer_logo,
      address: row.manufacturer_address,
      phone: row.manufacturer_phone,
    },
  };
}

function pickRetailer(row: RetailerRow) {
  return {
    id: row.id,
    userId: row.userId,
    manufacturerId: row.manufacturerId,
    storeName: row.storeName,
    retailerName: row.retailerName,
    logo: row.logo,
    address: row.address,
    addressLine1: row.addressLine1,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    phone: row.phone,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createRetailer(
  data: {
    userId: string;
    manufacturerId: string;
    storeName: string;
    retailerName?: string | null;
    phone?: string | null;
    status?: RetailerStatus;
  } & StructuredAddress,
  conn?: PoolConnection,
) {
  const id = uuidv4();
  const addr = toAddressColumns(data);
  await execute(
    `INSERT INTO retailers (
       id, userId, manufacturerId, storeName, retailerName, phone, address, addressLine1, city, state, pincode, status, createdAt, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [
      id,
      data.userId,
      data.manufacturerId,
      data.storeName,
      data.retailerName?.trim() || data.storeName,
      data.phone ?? null,
      addr.address,
      addr.addressLine1,
      addr.city,
      addr.state,
      addr.pincode,
      data.status ?? 'ACTIVE',
    ],
    conn,
  );
  return findRetailerById(id, conn);
}

export async function findRetailerForManufacturer(manufacturerId: string, retailerId: string) {
  return queryOne<RetailerRow>(
    'SELECT * FROM retailers WHERE id = ? AND manufacturerId = ? LIMIT 1',
    [retailerId, manufacturerId],
  );
}

export type RetailerListFilters = {
  search?: string;
  status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
  groupIds?: string[];
  page?: number;
  limit?: number;
};

function buildRetailerFilterClauses(manufacturerId: string, filters: Omit<RetailerListFilters, 'page' | 'limit'>) {
  const where: string[] = ['r.manufacturerId = ?'];
  const params: unknown[] = [manufacturerId];

  const search = filters.search?.trim();
  if (search) {
    where.push('(LOWER(r.storeName) LIKE ? OR LOWER(COALESCE(r.retailerName, "")) LIKE ?)');
    const q = `%${search.toLowerCase()}%`;
    params.push(q, q);
  }

  if (filters.status === 'ACTIVE') {
    where.push("r.status = 'ACTIVE'");
  } else if (filters.status === 'INACTIVE') {
    where.push("r.status <> 'ACTIVE'");
  }

  if (filters.groupIds?.length) {
    where.push(
      `EXISTS (
        SELECT 1 FROM retailer_group_members m
        WHERE m.retailerId = r.id AND m.groupId IN (${inClause(filters.groupIds.length)})
      )`,
    );
    params.push(...filters.groupIds);
  }

  return { whereSql: where.join(' AND '), params };
}

async function attachUsersAndGroups(retailers: RetailerRow[]) {
  if (!retailers.length) return [];

  const users = await query<RowDataPacket & Pick<UserRow, 'id' | 'username' | 'email'>>(
    `SELECT id, username, email FROM users WHERE id IN (${inClause(retailers.length)})`,
    retailers.map((r) => r.userId),
  );
  const userById = new Map(users.map((u) => [u.id, u]));

  const ids = retailers.map((r) => r.id);
  const memberships = await query<
    RowDataPacket & {
      retailerId: string;
      groupId: string;
      group_id: string;
      group_manufacturerId: string;
      group_name: string;
      group_color: string | null;
    }
  >(
    `SELECT m.retailerId, m.groupId, g.id AS group_id, g.manufacturerId AS group_manufacturerId,
            g.name AS group_name, g.color AS group_color
     FROM retailer_group_members m
     JOIN retailer_groups g ON g.id = m.groupId
     WHERE m.retailerId IN (${inClause(ids.length)})`,
    ids,
  );

  const groupsByRetailer = new Map<string, Array<{ group: { id: string; name: string; color: string | null } }>>();
  for (const row of memberships) {
    const list = groupsByRetailer.get(row.retailerId) ?? [];
    list.push({
      group: { id: row.group_id, name: row.group_name, color: row.group_color },
    });
    groupsByRetailer.set(row.retailerId, list);
  }

  return retailers.map((r) => ({
    ...r,
    user: userById.get(r.userId)!,
    groupMemberships: groupsByRetailer.get(r.id) ?? [],
  }));
}

export async function countRetailersForManufacturer(
  manufacturerId: string,
  filters: Omit<RetailerListFilters, 'page' | 'limit'> = {},
) {
  const { whereSql, params } = buildRetailerFilterClauses(manufacturerId, filters);
  const row = await queryOne<RowDataPacket & { cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM retailers r WHERE ${whereSql}`,
    params,
  );
  return Number(row?.cnt ?? 0);
}

export async function listRetailersForManufacturerPaginated(
  manufacturerId: string,
  filters: RetailerListFilters,
) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 24));
  const offset = (page - 1) * limit;
  const { whereSql, params } = buildRetailerFilterClauses(manufacturerId, filters);

  const retailers = await query<RetailerRow>(
    `SELECT r.* FROM retailers r WHERE ${whereSql} ORDER BY r.storeName ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  const [items, total] = await Promise.all([
    attachUsersAndGroups(retailers),
    countRetailersForManufacturer(manufacturerId, filters),
  ]);

  return { items, total, page, limit };
}

export async function listRetailersForManufacturer(manufacturerId: string) {
  const retailers = await query<RetailerRow>(
    'SELECT * FROM retailers WHERE manufacturerId = ? ORDER BY createdAt DESC',
    [manufacturerId],
  );
  return attachUsersAndGroups(retailers);
}

export async function updateRetailer(
  id: string,
  data: Partial<
    Pick<RetailerRow, 'storeName' | 'retailerName' | 'phone' | 'status' | 'logo'> & StructuredAddress
  >,
  conn?: PoolConnection,
) {
  const current = await findRetailerById(id);
  if (!current) return null;

  const merged: StructuredAddress = {
    addressLine1: data.addressLine1 !== undefined ? data.addressLine1 : current.addressLine1,
    city: data.city !== undefined ? data.city : current.city,
    state: data.state !== undefined ? data.state : current.state,
    pincode: data.pincode !== undefined ? data.pincode : current.pincode,
    address: data.address !== undefined ? data.address : current.address,
  };
  const addr = toAddressColumns(merged);

  await execute(
    `UPDATE retailers SET storeName = ?, retailerName = ?, phone = ?, status = ?, logo = ?, ${ADDRESS_UPDATE_SQL} WHERE id = ?`,
    [
      data.storeName ?? current.storeName,
      data.retailerName !== undefined ? data.retailerName : current.retailerName,
      data.phone !== undefined ? data.phone : current.phone,
      data.status ?? current.status,
      data.logo !== undefined ? data.logo : current.logo,
      addr.addressLine1,
      addr.city,
      addr.state,
      addr.pincode,
      addr.address,
      id,
    ],
    conn,
  );
  return findRetailerById(id, conn);
}

export async function updateRetailerLogoByUserId(userId: string, logo: string, conn?: PoolConnection) {
  await execute('UPDATE retailers SET logo = ? WHERE userId = ?', [logo, userId], conn);
}

export async function listRetailerUserIdsForManufacturer(
  manufacturerId: string,
  groupIds?: string[],
) {
  if (groupIds?.length) {
    return query<{ userId: string } & RowDataPacket>(
      `SELECT DISTINCT r.userId
       FROM retailers r
       JOIN retailer_group_members m ON m.retailerId = r.id
       WHERE r.manufacturerId = ? AND m.groupId IN (${inClause(groupIds.length)})`,
      [manufacturerId, ...groupIds],
    );
  }
  return query<{ userId: string } & RowDataPacket>(
    'SELECT userId FROM retailers WHERE manufacturerId = ?',
    [manufacturerId],
  );
}

export async function countRetailers(whereSql: string, params: unknown[]) {
  const row = await queryOne<{ count: number } & RowDataPacket>(
    `SELECT COUNT(*) AS count FROM retailers WHERE ${whereSql}`,
    params,
  );
  return Number(row?.count ?? 0);
}
