import { StorageProvider, StorageUploadResult } from './types.js';

/**
 * S3 storage provider stub — implement when migrating to AWS S3.
 * Swap STORAGE_DRIVER=s3 in env and wire AWS credentials.
 */
export class S3StorageProvider implements StorageProvider {
  async upload(_file: Express.Multer.File, _folder: string): Promise<StorageUploadResult> {
    throw new Error('S3 storage not configured. Set AWS credentials and implement S3StorageProvider.');
  }

  async delete(_key: string): Promise<void> {
    throw new Error('S3 storage not configured.');
  }

  getUrl(_key: string): string {
    throw new Error('S3 storage not configured.');
  }
}
