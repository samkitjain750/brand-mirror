import { env } from '../../config/env.js';
import { cleanupUnusedUploads } from './cleanupUploads.js';

export function scheduleUploadCleanup(): void {
  const hours = env.UPLOAD_CLEANUP_INTERVAL_HOURS;
  if (hours <= 0 || env.STORAGE_DRIVER !== 'local') return;

  const intervalMs = hours * 60 * 60 * 1000;
  const minAgeHours = env.UPLOAD_CLEANUP_MIN_AGE_HOURS;

  const run = async () => {
    try {
      const result = await cleanupUnusedUploads({ dryRun: false, minAgeHours });
      if (result.deletedCount > 0) {
        console.log(
          `[uploads:cleanup] Removed ${result.deletedCount} orphaned file(s), freed ~${result.freedBytes} bytes`,
        );
      }
    } catch (err) {
      console.error('[uploads:cleanup] Failed:', err);
    }
  };

  void run();
  setInterval(() => void run(), intervalMs);
  console.log(`[uploads:cleanup] Scheduled every ${hours} hour(s)`);
}
