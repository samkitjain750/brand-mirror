/**
 * Assign random proprietor names to retailerName for all retailers.
 * Store names are left unchanged.
 *
 * Usage (from backend/):
 *   npm run db:backfill-retailer-names
 *
 * Env:
 *   BACKFILL_RETAILER_NAMES_SEED — optional numeric seed for reproducible output
 *   BACKFILL_RETAILER_NAMES_FORCE — set to 1 to overwrite existing retailerName values
 */
import 'dotenv/config';
import type { RowDataPacket } from 'mysql2/promise';
import { disconnectDatabase, execute, query } from '../src/db/client.js';

const FORCE = process.env.BACKFILL_RETAILER_NAMES_FORCE === '1';
const SEED = process.env.BACKFILL_RETAILER_NAMES_SEED
  ? Number(process.env.BACKFILL_RETAILER_NAMES_SEED)
  : Date.now();

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Rudra', 'Kabir', 'Aryan', 'Ansh', 'Kian', 'Rohan',
  'Suresh', 'Ramesh', 'Mahesh', 'Rajesh', 'Dinesh', 'Naresh', 'Mukesh', 'Rakesh', 'Sanjay', 'Vijay',
  'Amit', 'Rahul', 'Anil', 'Sunil', 'Manoj', 'Ashok', 'Vinod', 'Prakash', 'Deepak', 'Gopal',
  'Priya', 'Ananya', 'Diya', 'Isha', 'Kavya', 'Meera', 'Pooja', 'Neha', 'Sunita', 'Geeta',
  'Lakshmi', 'Sita', 'Radha', 'Kamla', 'Usha', 'Rekha', 'Nisha', 'Shilpa', 'Kiran', 'Anjali',
  'Harish', 'Girish', 'Nitin', 'Pankaj', 'Sandeep', 'Vivek', 'Yogesh', 'Hemant', 'Bhavesh', 'Chirag',
  'Devendra', 'Ganesh', 'Harsh', 'Jatin', 'Kunal', 'Lalit', 'Mohan', 'Naveen', 'Om', 'Piyush',
  'Ravi', 'Sachin', 'Tarun', 'Umesh', 'Varun', 'Yash', 'Zubin', 'Bharat', 'Chandan', 'Darshan',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Agarwal', 'Jain', 'Mehta', 'Singh', 'Kumar', 'Patel', 'Shah',
  'Malhotra', 'Kapoor', 'Chopra', 'Bansal', 'Goyal', 'Arora', 'Saxena', 'Tiwari', 'Mishra', 'Pandey',
  'Yadav', 'Rajput', 'Chauhan', 'Solanki', 'Rathore', 'Sisodia', 'Kothari', 'Bhandari', 'Lodha', 'Soni',
  'Joshi', 'Vyas', 'Dave', 'Bhatt', 'Trivedi', 'Oza', 'Desai', 'Modi', 'Parikh', 'Thakkar',
  'Rana', 'Tanwar', 'Purohit', 'Dwivedi', 'Shukla', 'Srivastava', 'Bhatia', 'Khanna', 'Anand', 'Bajaj',
  'Chandra', 'Dutta', 'Ganguly', 'Iyer', 'Menon', 'Nair', 'Pillai', 'Reddy', 'Rao', 'Naidu',
  'Bose', 'Das', 'Ghosh', 'Mukherjee', 'Banerjee', 'Chatterjee', 'Sarkar', 'Sen', 'Roy', 'Mittal',
  'Lalwani', 'Surana', 'Rungta', 'Birla', 'Tata', 'Mahajan', 'Wadhwa', 'Khurana', 'Sethi', 'Grover',
];

type RetailerRow = RowDataPacket & { id: string; storeName: string; retailerName: string | null };

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pickName(rand: () => number, used: Set<string>) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const name = `${first} ${last}`;
    if (name.length > 60) continue;
    if (!used.has(name.toLowerCase())) {
      used.add(name.toLowerCase());
      return name;
    }
  }
  const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
  const suffix = Math.floor(rand() * 90) + 10;
  return `${first} ${last} ${suffix}`.slice(0, 60);
}

async function main() {
  const rand = mulberry32(SEED);
  const used = new Set<string>();

  const retailers = await query<RetailerRow>(
    `SELECT id, storeName, retailerName FROM retailers ORDER BY createdAt ASC`,
  );

  if (!retailers.length) {
    console.log('No retailers found.');
    return;
  }

  let updated = 0;
  let skipped = 0;

  for (const retailer of retailers) {
    const current = retailer.retailerName?.trim() ?? '';
    const shouldSkip =
      !FORCE &&
      current.length > 0 &&
      current.toLowerCase() !== retailer.storeName.trim().toLowerCase();

    if (shouldSkip) {
      used.add(current.toLowerCase());
      skipped += 1;
      continue;
    }

    const retailerName = pickName(rand, used);
    await execute('UPDATE retailers SET retailerName = ?, updatedAt = NOW() WHERE id = ?', [
      retailerName,
      retailer.id,
    ]);
    updated += 1;
  }

  console.log(`Retailer name backfill complete (seed: ${SEED}).`);
  console.log(`  Total retailers: ${retailers.length}`);
  console.log(`  Updated: ${updated}`);
  console.log(`  Skipped (already set): ${skipped}`);
  if (!FORCE && skipped > 0) {
    console.log('  Tip: set BACKFILL_RETAILER_NAMES_FORCE=1 to overwrite all names.');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
