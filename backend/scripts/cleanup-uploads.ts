import { disconnectDatabase } from '../src/db/client.js';
import { cleanupUnusedUploads } from '../src/utils/storage/cleanupUploads.js';

const args = process.argv.slice(2);
const dryRun = !args.includes('--delete');
const minAgeHours = Number(process.env.UPLOAD_CLEANUP_MIN_AGE_HOURS ?? '1');

async function main() {
  const result = await cleanupUnusedUploads({ dryRun, minAgeHours });

  console.log(`Uploads directory: ${result.basePath}`);
  console.log(`Referenced in DB: ${result.referencedCount}`);
  console.log(`Tracked files scanned: ${result.scannedCount}`);
  console.log(`Skipped (too recent): ${result.skippedRecentCount}`);

  if (dryRun) {
    console.log(`Would delete: ${result.deletedCount} file(s), ~${formatBytes(result.freedBytes)}`);
  } else {
    console.log(`Deleted: ${result.deletedCount} file(s), freed ~${formatBytes(result.freedBytes)}`);
  }

  if (result.deleted.length) {
    console.log('Paths:');
    for (const p of result.deleted) console.log(`  ${p}`);
  } else {
    console.log('No orphaned files found.');
  }

  if (dryRun && result.deletedCount > 0) {
    console.log('\nRun with --delete to remove these files.');
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
