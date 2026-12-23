import sharp from 'sharp';
import { getStorage } from './storage/index.js';
import { extractVideoPosterJpeg } from './videoPosterProcessor.js';

export type BackgroundMediaType = 'image' | 'gif' | 'video';

export interface ProcessedBackground {
  key: string;
  url: string;
  width: number;
  height: number;
  mediaType: BackgroundMediaType;
  posterUrl?: string;
}

const MAX_IMAGE_DIM = 1920;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

function isVideo(mimetype: string) {
  return mimetype.startsWith('video/');
}

function isGif(mimetype: string) {
  return mimetype === 'image/gif';
}

export async function processAndUploadBackground(
  file: Express.Multer.File,
): Promise<ProcessedBackground> {
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error('File exceeds maximum size of 50MB');
  }

  if (isVideo(file.mimetype)) {
    const result = await getStorage().upload(file, 'backgrounds');
    let posterUrl: string | undefined;

    const posterBuffer = await extractVideoPosterJpeg(file.buffer, file.originalname);
    if (posterBuffer) {
      const posterFile: Express.Multer.File = {
        ...file,
        buffer: posterBuffer,
        mimetype: 'image/jpeg',
        size: posterBuffer.length,
        originalname: file.originalname.replace(/\.[^.]+$/, '-poster.jpg'),
      };
      const poster = await getStorage().upload(posterFile, 'backgrounds');
      posterUrl = poster.url;
    }

    return {
      key: result.key,
      url: result.url,
      width: 1280,
      height: 720,
      mediaType: 'video',
      posterUrl,
    };
  }

  if (isGif(file.mimetype)) {
    const meta = await sharp(file.buffer).metadata();
    const result = await getStorage().upload(file, 'backgrounds');
    return {
      key: result.key,
      url: result.url,
      width: meta.width ?? 600,
      height: meta.height ?? 600,
      mediaType: 'gif',
    };
  }

  const processed = await sharp(file.buffer)
    .rotate()
    .resize(MAX_IMAGE_DIM, MAX_IMAGE_DIM, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  const processedFile: Express.Multer.File = {
    ...file,
    buffer: processed.data,
    mimetype: 'image/jpeg',
    size: processed.data.length,
    originalname: file.originalname.replace(/\.[^.]+$/, '.jpg'),
  };

  const result = await getStorage().upload(processedFile, 'backgrounds');

  return {
    key: result.key,
    url: result.url,
    width: processed.info.width,
    height: processed.info.height,
    mediaType: 'image',
  };
}
