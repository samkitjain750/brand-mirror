import type { RowDataPacket } from 'mysql2/promise';
import { queryOne } from './client.js';
import { normalizePhoneDigits } from '../utils/phone.js';

export type PhoneConflictSource = 'retailer' | 'manufacturer';

export async function findPhoneConflict(
  phone: string,
  exclude?: { retailerId?: string; manufacturerId?: string },
): Promise<{ source: PhoneConflictSource; id: string } | null> {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return null;

  const retailerParams: unknown[] = [digits];
  let retailerSql = `SELECT id FROM retailers
     WHERE phone IS NOT NULL
       AND REGEXP_REPLACE(phone, '[^0-9]', '') = ?`;
  if (exclude?.retailerId) {
    retailerSql += ' AND id <> ?';
    retailerParams.push(exclude.retailerId);
  }
  retailerSql += ' LIMIT 1';

  const retailer = await queryOne<RowDataPacket & { id: string }>(retailerSql, retailerParams);
  if (retailer) return { source: 'retailer', id: retailer.id };

  const mfgParams: unknown[] = [digits];
  let mfgSql = `SELECT id FROM manufacturers
     WHERE phone IS NOT NULL
       AND REGEXP_REPLACE(phone, '[^0-9]', '') = ?`;
  if (exclude?.manufacturerId) {
    mfgSql += ' AND id <> ?';
    mfgParams.push(exclude.manufacturerId);
  }
  mfgSql += ' LIMIT 1';

  const manufacturer = await queryOne<RowDataPacket & { id: string }>(mfgSql, mfgParams);
  if (manufacturer) return { source: 'manufacturer', id: manufacturer.id };

  return null;
}
