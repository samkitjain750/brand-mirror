/**
 * Import RCM retailers from transformed CDR spreadsheet.
 *
 * Usage (from backend/):
 *   npm run import:rcm-retailers
 *
 * Env:
 *   IMPORT_RETAILER_PASSWORD — default 123
 *   IMPORT_MANUFACTURER_USERNAME — default rcm_admin
 *   IMPORT_SKIP_EXPORT — set 1 to skip re-parsing xlsx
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
const JSON_PATH = path.join(__dirname, 'rcm-retailers-import.json');
const PYTHON_EXPORT = path.join(__dirname, 'export-rcm-retailers-for-import.py');

const DEFAULT_PASSWORD = process.env.IMPORT_RETAILER_PASSWORD ?? '123';
const MFG_USERNAME = process.env.IMPORT_MANUFACTURER_USERNAME ?? 'rcm_admin';

const GROUP_COLORS = [
  '#2F7DFF',
  '#7B4DFF',
  '#5BE7FF',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
  '#94A3B8',
];

type ImportRow = {
  storeName: string;
  phone: string;
  language: string;
  username: string;
  storeCode: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
};

function exportJson(): void {
  execSync(`python3 "${PYTHON_EXPORT}"`, { stdio: 'inherit', cwd: path.join(__dirname, '..') });
}

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % GROUP_COLORS.length;
  }
  return GROUP_COLORS[hash] ?? GROUP_COLORS[0];
}

async function upsertGroup(
  authUser: JwtPayload,
  existingGroups: Awaited<ReturnType<typeof retailersService.findGroups>>,
  groupIdByName: Map<string, string>,
  name: string,
  retailerIds: string[],
) {
  if (!retailerIds.length) return;

  const key = name.toLowerCase();
  let groupId = groupIdByName.get(key);
  if (!groupId) {
    const group = await retailersService.createGroup(authUser, {
      name,
      color: colorFor(name),
      retailerIds,
    });
    groupId = group!.id;
    groupIdByName.set(key, groupId);
    console.log(`  + Created group "${name}" (${retailerIds.length} retailers)`);
    return;
  }

  const existing = existingGroups.find((g) => g.id === groupId);
  const existingIds = existing?.members?.map((m) => m.retailer.id) ?? [];
  const merged = [...new Set([...existingIds, ...retailerIds])];
  await retailersService.updateGroup(authUser, groupId, { retailerIds: merged });
  console.log(`  ↻ Updated group "${name}" (${retailerIds.length} new, ${merged.length} total)`);
}

async function main(): Promise<void> {
  if (process.env.IMPORT_SKIP_EXPORT === '1') {
    console.log('Skipping Excel export (IMPORT_SKIP_EXPORT=1).');
  } else {
    exportJson();
  }

  const rows: ImportRow[] = JSON.parse(readFileSync(JSON_PATH, 'utf-8'));
  console.log(`\nImporting ${rows.length} RCM retailers...\n`);

  const mfgUser = await findUserByUsername(MFG_USERNAME);
  if (!mfgUser || mfgUser.role !== Role.MANUFACTURER) {
    throw new Error(`Manufacturer user "${MFG_USERNAME}" not found. Run npm run db:seed-rcm first.`);
  }

  const manufacturer = await findManufacturerByUserId(mfgUser.id);
  if (!manufacturer) throw new Error('RCM manufacturer profile missing');

  const authUser: JwtPayload = {
    userId: mfgUser.id,
    role: Role.MANUFACTURER,
    username: mfgUser.username,
  };

  const existingGroups = await retailersService.findGroups(authUser);
  const groupIdByName = new Map<string, string>();
  for (const g of existingGroups) {
    groupIdByName.set(g.name.toLowerCase(), g.id);
  }

  const retailerIdsByState = new Map<string, string[]>();
  const retailerIdsByLanguage = new Map<string, string[]>();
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
        retailerName: row.storeName,
        username,
        password: DEFAULT_PASSWORD,
        phone: row.phone,
        addressLine1: row.addressLine1 || undefined,
        city: row.city || undefined,
        state: row.state || undefined,
        pincode: row.pincode || undefined,
      });

      if (row.state) {
        const list = retailerIdsByState.get(row.state) ?? [];
        list.push(retailer.id);
        retailerIdsByState.set(row.state, list);
      }

      if (row.language) {
        const list = retailerIdsByLanguage.get(row.language) ?? [];
        list.push(retailer.id);
        retailerIdsByLanguage.set(row.language, list);
      }

      created += 1;
      if (created % 25 === 0) {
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

  console.log('\nState groups:');
  for (const [state, retailerIds] of [...retailerIdsByState.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    await upsertGroup(authUser, existingGroups, groupIdByName, state, retailerIds);
  }

  console.log('\nLanguage groups:');
  for (const [language, retailerIds] of [...retailerIdsByLanguage.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    await upsertGroup(authUser, existingGroups, groupIdByName, language, retailerIds);
  }

  console.log(`\nDone. Default retailer password: ${DEFAULT_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
