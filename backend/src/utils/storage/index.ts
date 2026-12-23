import { env } from '../../config/env.js';
import { LocalStorageProvider } from './localStorage.js';
import { S3StorageProvider } from './s3Storage.js';
import type { StorageProvider } from './types.js';

let storageInstance: StorageProvider | null = null;

export function getStorage(): StorageProvider {
  if (!storageInstance) {
    storageInstance = env.STORAGE_DRIVER === 's3' ? new S3StorageProvider() : new LocalStorageProvider();
  }
  return storageInstance;
}

export type { StorageProvider, StorageUploadResult } from './types.js';
