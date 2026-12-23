import fs from 'fs/promises';
import path from 'path';
import { env } from '../../config/env.js';
import { collectReferencedUploadKeys } from './collectReferencedKeys.js';

const TRACKED_FOLDERS = new Set(['logos', 'backgrounds', 'assets']);

export interface CleanupUploadsOptions {
  /** When true, only report files that would be removed. */
  dryRun?: boolean;
  /** Skip files modified within this many hours (avoids race with in-flight uploads). */
  minAgeHours?: number;
}

export interface CleanupUploadsResult {
  basePath: string;
  referencedCount: number;
  scannedCount: number;
  deletedCount: number;
  skippedRecentCount: number;
  freedBytes: number;
  deleted: string[];
}

async function walkFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(full)));
    } else if (entry.isFile() && entry.name !== '.DS_Store') {
      files.push(full);
    }
  }
  return files;
}

export async function cleanupUnusedUploads(
  options: CleanupUploadsOptions = {},
): Promise<CleanupUploadsResult> {
  const dryRun = options.dryRun ?? false;
  const minAgeMs = (options.minAgeHours ?? 1) * 60 * 60 * 1000;
  const basePath = path.resolve(process.cwd(), env.STORAGE_LOCAL_PATH);
  const referenced = await collectReferencedUploadKeys();

  let scannedCount = 0;
  let deletedCount = 0;
  let skippedRecentCount = 0;
  let freedBytes = 0;
  const deleted: string[] = [];

  try {
    await fs.access(basePath);
  } catch {
    return {
      basePath,
      referencedCount: referenced.size,
      scannedCount: 0,
      deletedCount: 0,
      skippedRecentCount: 0,
      freedBytes: 0,
      deleted: [],
    };
  }

  const allFiles = await walkFiles(basePath);
  const now = Date.now();

  for (const fullPath of allFiles) {
    const relative = path.relative(basePath, fullPath).replace(/\\/g, '/');
    const topFolder = relative.split('/')[0];
    if (!TRACKED_FOLDERS.has(topFolder)) continue;

    scannedCount += 1;

    if (referenced.has(relative)) continue;

    const stat = await fs.stat(fullPath);
    if (now - stat.mtimeMs < minAgeMs) {
      skippedRecentCount += 1;
      continue;
    }

    if (dryRun) {
      deleted.push(relative);
      freedBytes += stat.size;
      deletedCount += 1;
      continue;
    }

    await fs.unlink(fullPath);
    deleted.push(relative);
    freedBytes += stat.size;
    deletedCount += 1;
  }

  return {
    basePath,
    referencedCount: referenced.size,
    scannedCount,
    deletedCount,
    skippedRecentCount,
    freedBytes,
    deleted,
  };
}
