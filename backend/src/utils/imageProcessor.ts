import sharp from 'sharp';
import { getStorage } from './storage/index.js';

export interface ProcessedImage {
  key: string;
  url: string;
  width: number;
  height: number;
}

export async function processAndUploadImage(
  file: Express.Multer.File,
  folder: string,
  options?: { maxWidth?: number; maxHeight?: number; quality?: number },
): Promise<ProcessedImage> {
  const maxWidth = options?.maxWidth ?? 1920;
  const maxHeight = options?.maxHeight ?? 1920;
  const quality = options?.quality ?? 85;

  const processed = await sharp(file.buffer)
    .rotate()
    .resize(maxWidth, maxHeight, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  const processedFile: Express.Multer.File = {
    ...file,
    buffer: processed.data,
    mimetype: 'image/jpeg',
    size: processed.data.length,
    originalname: file.originalname.replace(/\.[^.]+$/, '.jpg'),
  };

  const result = await getStorage().upload(processedFile, folder);

  return {
    key: result.key,
    url: result.url,
    width: processed.info.width,
    height: processed.info.height,
  };
}
