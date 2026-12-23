import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';
import type { ManufacturerPlan, ManufacturerStatus } from './enums.js';
import type { StructuredAddress } from '../utils/address.js';
import { ADDRESS_UPDATE_SQL, toAddressColumns } from './addressColumns.js';
import type { ManufacturerLogoRow, ManufacturerRow } from './types.js';

export async function findManufacturerByUserId(userId: string) {
  return queryOne<ManufacturerRow>(
    'SELECT * FROM manufacturers WHERE userId = ? LIMIT 1',
    [userId],
  );
}

export async function findManufacturerById(id: string, conn?: PoolConnection) {
  return queryOne<ManufacturerRow>('SELECT * FROM manufacturers WHERE id = ? LIMIT 1', [id], conn);
}

export async function createManufacturer(
  data: {
    userId: string;
    companyName: string;
    logo?: string | null;
    phone?: string | null;
    contactName?: string | null;
    contactEmail?: string | null;
    status?: ManufacturerStatus;
    plan?: ManufacturerPlan;
    maxRetailers?: number | null;
    maxTemplates?: number | null;
  } & StructuredAddress,
  conn?: PoolConnection,
) {
  const id = uuidv4();
  const addr = toAddressColumns(data);
  await execute(
    `INSERT INTO manufacturers (
       id, userId, companyName, logo, address, addressLine1, city, state, pincode, phone,
       contactName, contactEmail, status, plan, maxRetailers, maxTemplates,
       createdAt, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [
      id,
      data.userId,
      data.companyName,
      data.logo ?? null,
      addr.address,
      addr.addressLine1,
      addr.city,
      addr.state,
      addr.pincode,
      data.phone ?? null,
      data.contactName ?? null,
      data.contactEmail ?? null,
      data.status ?? 'ACTIVE',
      data.plan ?? 'STARTER',
      data.maxRetailers ?? null,
      data.maxTemplates ?? null,
    ],
    conn,
  );
  return findManufacturerById(id, conn);
}

export async function updateManufacturerAdmin(
  id: string,
  data: {
    companyName: string;
    contactName: string | null;
    contactEmail: string | null;
    phone: string | null;
    status: string;
    plan: string;
    maxRetailers: number | null;
    maxTemplates: number | null;
  },
  conn?: PoolConnection,
) {
  await execute(
    `UPDATE manufacturers
     SET companyName = ?, contactName = ?, contactEmail = ?, phone = ?,
         status = ?, plan = ?, maxRetailers = ?, maxTemplates = ?
     WHERE id = ?`,
    [
      data.companyName,
      data.contactName,
      data.contactEmail,
      data.phone,
      data.status,
      data.plan,
      data.maxRetailers,
      data.maxTemplates,
      id,
    ],
    conn,
  );
  return findManufacturerById(id, conn);
}

export async function updateManufacturer(
  id: string,
  data: {
    companyName: string;
    logo: string | null;
    phone: string | null;
  } & StructuredAddress,
  conn?: PoolConnection,
) {
  const addr = toAddressColumns(data);
  await execute(
    `UPDATE manufacturers SET companyName = ?, logo = ?, phone = ?, ${ADDRESS_UPDATE_SQL} WHERE id = ?`,
    [
      data.companyName,
      data.logo,
      data.phone,
      addr.addressLine1,
      addr.city,
      addr.state,
      addr.pincode,
      addr.address,
      id,
    ],
    conn,
  );
  return findManufacturerById(id, conn);
}

export async function listManufacturerLogos(manufacturerId: string) {
  return query<ManufacturerLogoRow>(
    `SELECT * FROM manufacturer_logos
     WHERE manufacturerId = ?
     ORDER BY isPrimary DESC, sortOrder ASC, createdAt ASC`,
    [manufacturerId],
  );
}

export async function countManufacturerLogos(manufacturerId: string) {
  const row = await queryOne<{ count: number } & import('mysql2/promise').RowDataPacket>(
    'SELECT COUNT(*) AS count FROM manufacturer_logos WHERE manufacturerId = ?',
    [manufacturerId],
  );
  return Number(row?.count ?? 0);
}

export async function findManufacturerLogo(manufacturerId: string, logoId: string) {
  return queryOne<ManufacturerLogoRow>(
    'SELECT * FROM manufacturer_logos WHERE id = ? AND manufacturerId = ? LIMIT 1',
    [logoId, manufacturerId],
  );
}

export async function findFirstManufacturerLogo(
  manufacturerId: string,
  primaryOnly = false,
) {
  if (primaryOnly) {
    return queryOne<ManufacturerLogoRow>(
      `SELECT * FROM manufacturer_logos
       WHERE manufacturerId = ? AND isPrimary = 1
       ORDER BY sortOrder ASC, createdAt ASC LIMIT 1`,
      [manufacturerId],
    );
  }
  return queryOne<ManufacturerLogoRow>(
    `SELECT * FROM manufacturer_logos
     WHERE manufacturerId = ?
     ORDER BY sortOrder ASC, createdAt ASC LIMIT 1`,
    [manufacturerId],
  );
}

export async function createManufacturerLogo(
  data: {
    manufacturerId: string;
    name: string;
    url: string;
    isPrimary: boolean;
    sortOrder: number;
  },
  conn?: PoolConnection,
) {
  const id = uuidv4();
  await execute(
    `INSERT INTO manufacturer_logos (
       id, manufacturerId, name, url, isPrimary, sortOrder, createdAt, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [id, data.manufacturerId, data.name, data.url, data.isPrimary, data.sortOrder],
    conn,
  );
  return queryOne<ManufacturerLogoRow>(
    'SELECT * FROM manufacturer_logos WHERE id = ? LIMIT 1',
    [id],
    conn,
  );
}

export async function deleteManufacturerLogo(id: string, conn?: PoolConnection) {
  await execute('DELETE FROM manufacturer_logos WHERE id = ?', [id], conn);
}

export async function clearPrimaryManufacturerLogos(manufacturerId: string, conn?: PoolConnection) {
  await execute(
    'UPDATE manufacturer_logos SET isPrimary = 0 WHERE manufacturerId = ?',
    [manufacturerId],
    conn,
  );
}

export async function setPrimaryManufacturerLogo(
  manufacturerId: string,
  logoId: string,
  conn?: PoolConnection,
) {
  await clearPrimaryManufacturerLogos(manufacturerId, conn);
  await execute(
    'UPDATE manufacturer_logos SET isPrimary = 1 WHERE id = ? AND manufacturerId = ?',
    [logoId, manufacturerId],
    conn,
  );
}

export async function setManufacturerLogo(id: string, logo: string | null, conn?: PoolConnection) {
  await execute('UPDATE manufacturers SET logo = ? WHERE id = ?', [logo, id], conn);
}
