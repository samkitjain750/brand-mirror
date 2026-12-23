import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../../config/env.js';
import { toStoredAssetPath } from './assetUrl.js';
import { StorageProvider, StorageUploadResult } from './types.js';

export class LocalStorageProvider implements StorageProvider {
  private basePath: string;

  constructor() {
    this.basePath = path.resolve(process.cwd(), env.STORAGE_LOCAL_PATH);
  }

  private async ensureDir(dir: string): Promise<void> {
    await fs.mkdir(dir, { recursive: true });
  }

  async upload(file: Express.Multer.File, folder: string): Promise<StorageUploadResult> {
    const ext = path.extname(file.originalname) || '.bin';
    const key = `${folder}/${uuidv4()}${ext}`;
    const fullPath = path.join(this.basePath, key);
    await this.ensureDir(path.dirname(fullPath));
    await fs.writeFile(fullPath, file.buffer);

    return {
      key,
      url: toStoredAssetPath(key),
      size: file.size,
      mimeType: file.mimetype,
    };
  }

  async delete(key: string): Promise<void> {
    const fullPath = path.join(this.basePath, key);
    try {
      await fs.unlink(fullPath);
    } catch {
      // file may not exist
    }
  }

  getUrl(key: string): string {
    return toStoredAssetPath(key);
  }
}
