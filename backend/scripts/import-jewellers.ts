/**
 * Import retailers from ../jewellers_contacts.xlsx (via jewellers-import.json).
 * Creates city-based retailer groups and assigns each retailer to their city group.
 *
 * Usage (from backend/):
 *   npm run import:jewellers
 *
 * Env:
 *   IMPORT_RETAILER_PASSWORD — default 123 (same as seed retailers)
 *   IMPORT_MANUFACTURER_USERNAME — default mfg_admin
 */
import 'dotenv/config';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Role } from '../src/db/enums.js';
import { disconnectDatabase } from '../src/db/client.js';
import { findManufacturerByUserId } from '../src/db/manufacturers.js';
import { findUserByUsername } from '../src/db/users.js';
import { isPhoneAvailable } from '../src/utils/contactUniqueness.js';
import { isUsernameAvailable } from '../src/utils/username.js';
import { retailersService } from '../src/modules/retailers/retailers.service.js';
import type { JwtPayload } from '../src/types/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_PATH = path.join(__dirname, 'jewellers-import.json');
const PYTHON_EXPORT = path.join(__dirname, 'export-jewellers-for-import.py');

const DEFAULT_PASSWORD = process.env.IMPORT_RETAILER_PASSWORD ?? '123';
const MFG_USERNAME = process.env.IMPORT_MANUFACTURER_USERNAME ?? 'mfg_admin';

const CITY_COLORS: Record<string, string> = {
  Jaipur: '#2F7DFF',
  Bhilwara: '#7B4DFF',
  Bikaner: '#5BE7FF',
  Chittor: '#F59E0B',
  Ajmer: '#10B981',
  Kota: '#6366F1',
  Dungarpur: '#EC4899',
  Pushkar: '#14B8A6',
  Other: '#94A3B8',
};

type ImportRow = {
  storeName: string;
  phone: string;
  city: string;
  username: string;
};

function exportJson(): void {
  execSync(`python3 "${PYTHON_EXPORT}"`, { stdio: 'inherit', cwd: path.join(__dirname, '..') });
}

async function main(): Promise<void> {
  if (process.env.IMPORT_SKIP_EXPORT === '1') {
    console.log('Skipping Excel export (IMPORT_SKIP_EXPORT=1).');
  } else {
    exportJson();
  }
  const rows: ImportRow[] = JSON.parse(readFileSync(JSON_PATH, 'utf-8'));
  console.log(`\nImporting ${rows.length} jewellers as retailers...\n`);

  const mfgUser = await findUserByUsername(MFG_USERNAME);
  if (!mfgUser || mfgUser.role !== Role.MANUFACTURER) {
    throw new Error(`Manufacturer user "${MFG_USERNAME}" not found. Run npm run db:seed first.`);
  }

  const manufacturer = await findManufacturerByUserId(mfgUser.id);
  if (!manufacturer) throw new Error('Manufacturer profile missing');

  const authUser: JwtPayload = {
    userId: mfgUser.id,
    role: Role.MANUFACTURER,
    username: mfgUser.username,
  };

  const existingGroups = await retailersService.findGroups(authUser);
  const groupIdByCity = new Map<string, string>();
  for (const g of existingGroups) {
    groupIdByCity.set(g.name.toLowerCase(), g.id);
  }

  const retailerIdsByCity = new Map<string, string[]>();
  let created = 0;
  let skipped = 0;
  const skipReasons: Record<string, number> = {};

  const bump = (reason: string) => {
    skipped += 1;
    skipReasons[reason] = (skipReasons[reason] ?? 0) + 1;
  };

  for (const row of rows) {
    const username = row.username.trim().toLowerCase();
    if (!(await isUsernameAvailable(username))) {
      bump('username_taken');
      continue;
    }
    if (!(await isPhoneAvailable(row.phone))) {
      bump('phone_taken');
      continue;
    }

    try {
      const retailer = await retailersService.create(authUser, {
        storeName: row.storeName,
        username,
        password: DEFAULT_PASSWORD,
        phone: row.phone,
        addressLine1: row.city ? `Main Market, ${row.city}` : undefined,
        city: row.city || undefined,
        state: 'Rajasthan',
      });

      const city = row.city || 'Other';
      const list = retailerIdsByCity.get(city) ?? [];
      list.push(retailer.id);
      retailerIdsByCity.set(city, list);
      created += 1;

      if (created % 50 === 0) {
        console.log(`  … ${created} retailers created`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Username') || msg.includes('Phone')) {
        bump('validation_conflict');
      } else {
        console.error(`Failed ${row.username}:`, msg);
        bump('error');
      }
    }
  }

  console.log(`\nRetailers created: ${created}`);
  if (skipped) {
    console.log(`Skipped: ${skipped}`);
    for (const [k, v] of Object.entries(skipReasons)) {
      console.log(`  ${k}: ${v}`);
    }
  }

  console.log('\nCity groups:');
  for (const [city, retailerIds] of [...retailerIdsByCity.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    if (!retailerIds.length) continue;

    let groupId = groupIdByCity.get(city.toLowerCase());
    if (!groupId) {
      const group = await retailersService.createGroup(authUser, {
        name: city,
        color: CITY_COLORS[city] ?? CITY_COLORS.Other,
        retailerIds,
      });
      groupId = group!.id;
      groupIdByCity.set(city.toLowerCase(), groupId);
      console.log(`  + Created group "${city}" (${retailerIds.length} retailers)`);
    } else {
      const existing = existingGroups.find((g) => g.id === groupId);
      const existingIds =
        existing?.members?.map((m) => m.retailer.id) ?? [];
      const merged = [...new Set([...existingIds, ...retailerIds])];
      await retailersService.updateGroup(authUser, groupId, { retailerIds: merged });
      console.log(`  ↻ Updated group "${city}" (${retailerIds.length} new, ${merged.length} total)`);
    }
  }

  console.log(`\nDone. Default retailer password: ${DEFAULT_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
