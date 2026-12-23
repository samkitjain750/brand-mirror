/**
 * Parse retailer addressLine1 / address into structured columns.
 *
 * Handles common import patterns:
 *   "Jaipur, Rajasthan"                              -> city + state
 *   "Main Market, Jaipur, Rajasthan"                 -> line1 + city + state
 *   "213, Shastri Nagar, Surat, Gujarat, 395003"     -> line1 + city + state + pincode
 *
 * Usage (from backend/):
 *   npm run db:backfill-retailer-address-columns
 */
import 'dotenv/config';
import type { RowDataPacket } from 'mysql2/promise';
import { disconnectDatabase, execute, query } from '../src/db/client.js';
import { formatFullAddress } from '../src/utils/address.js';

type RetailerRow = RowDataPacket & {
  id: string;
  storeName: string;
  addressLine1: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
};

type ParsedAddress = {
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
};

function splitParts(value: string) {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function looksLikePincode(value: string) {
  return /^\d{4,8}$/.test(value);
}

/** True when structured fields are already populated. */
function hasStructuredFields(row: RetailerRow) {
  const city = row.city?.trim();
  const state = row.state?.trim();
  const pincode = row.pincode?.trim();
  return Boolean(city && state) || Boolean(city && pincode) || Boolean(state && pincode);
}

export function parseRetailerAddress(full: string): ParsedAddress | null {
  const parts = splitParts(full);
  if (!parts.length) return null;

  if (parts.length >= 4 && looksLikePincode(parts[parts.length - 1])) {
    return {
      addressLine1: parts.slice(0, parts.length - 3).join(', ') || null,
      city: parts[parts.length - 3] ?? null,
      state: parts[parts.length - 2] ?? null,
      pincode: parts[parts.length - 1] ?? null,
    };
  }

  if (parts.length === 3) {
    if (looksLikePincode(parts[2])) {
      return {
        addressLine1: parts[0] || null,
        city: parts[1] || null,
        state: null,
        pincode: parts[2] || null,
      };
    }
    return {
      addressLine1: parts[0] || null,
      city: parts[1] || null,
      state: parts[2] || null,
      pincode: null,
    };
  }

  if (parts.length === 2) {
    return {
      addressLine1: null,
      city: parts[0] || null,
      state: parts[1] || null,
      pincode: null,
    };
  }

  if (parts.length === 1) {
    return {
      addressLine1: null,
      city: parts[0] || null,
      state: null,
      pincode: null,
    };
  }

  return null;
}

async function main() {
  const rows = await query<RetailerRow>(
    `SELECT id, storeName, addressLine1, address, city, state, pincode
     FROM retailers
     ORDER BY createdAt ASC`,
  );

  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    if (hasStructuredFields(row)) {
      skipped += 1;
      continue;
    }

    const source = (row.addressLine1 ?? row.address ?? '').trim();
    if (!source) {
      skipped += 1;
      continue;
    }

    const parsed = parseRetailerAddress(source);
    if (!parsed) {
      failed += 1;
      console.log(`Skip (unparsed): ${row.storeName} — ${source}`);
      continue;
    }

    const legacyAddress = formatFullAddress(parsed) || source;

    await execute(
      `UPDATE retailers
       SET address = ?,
           addressLine1 = ?,
           city = ?,
           state = ?,
           pincode = ?,
           updatedAt = NOW()
       WHERE id = ?`,
      [
        legacyAddress,
        parsed.addressLine1,
        parsed.city,
        parsed.state,
        parsed.pincode,
        row.id,
      ],
    );
    updated += 1;
  }

  console.log('Retailer address backfill complete.');
  console.log(`  Total retailers: ${rows.length}`);
  console.log(`  Updated: ${updated}`);
  console.log(`  Skipped (already structured / empty): ${skipped}`);
  console.log(`  Failed to parse: ${failed}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
