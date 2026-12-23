import {
  convertToPixelCrop,
  type Crop,
  type PixelCrop,
} from 'react-image-crop';

export interface CropAreaPixels {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', reject);
    image.crossOrigin = 'anonymous';
    image.src = src;
  });
}

/** Map a crop from displayed image dimensions to natural (source) pixels. */
export function cropToNaturalPixels(
  crop: Crop,
  displayWidth: number,
  displayHeight: number,
  naturalWidth: number,
  naturalHeight: number,
): CropAreaPixels {
  const pixelCrop = convertToPixelCrop(crop, displayWidth, displayHeight);
  const scaleX = naturalWidth / displayWidth;
  const scaleY = naturalHeight / displayHeight;

  return {
    x: Math.max(0, Math.round(pixelCrop.x * scaleX)),
    y: Math.max(0, Math.round(pixelCrop.y * scaleY)),
    width: Math.max(1, Math.round(pixelCrop.width * scaleX)),
    height: Math.max(1, Math.round(pixelCrop.height * scaleY)),
  };
}

function resolveOutputMimeType(
  preferPng: boolean,
  sourceMimeType?: string,
): 'image/png' | 'image/jpeg' {
  if (preferPng) return 'image/png';
  if (sourceMimeType === 'image/png') return 'image/png';
  return 'image/jpeg';
}

export function getImageDisplaySize(image: HTMLImageElement): { width: number; height: number } {
  const width = image.offsetWidth || image.clientWidth || image.naturalWidth;
  const height = image.offsetHeight || image.clientHeight || image.naturalHeight;
  return { width, height };
}

/** Draw cropped region from an already-loaded image element (avoids CORS reload issues). */
export async function cropImageElementToBlob(
  image: HTMLImageElement,
  crop: Crop,
  options?: {
    sourceMimeType?: string;
    preferPng?: boolean;
    quality?: number;
  },
): Promise<Blob> {
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('Image not loaded');
  }

  const { width: displayWidth, height: displayHeight } = getImageDisplaySize(image);

  const area = cropToNaturalPixels(
    crop,
    displayWidth,
    displayHeight,
    image.naturalWidth,
    image.naturalHeight,
  );

  const mimeType = resolveOutputMimeType(
    options?.preferPng ?? false,
    options?.sourceMimeType,
  );
  const quality = options?.quality ?? 0.92;

  const canvas = document.createElement('canvas');
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas context');

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Crop failed'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined,
    );
  });
}

/** Draw cropped region to canvas; preserves alpha when outputting PNG. */
export async function cropImageToBlob(
  imageSrc: string,
  crop: Crop,
  displayWidth: number,
  displayHeight: number,
  options?: {
    sourceMimeType?: string;
    preferPng?: boolean;
    quality?: number;
  },
): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const area = cropToNaturalPixels(
    crop,
    displayWidth,
    displayHeight,
    image.naturalWidth,
    image.naturalHeight,
  );

  const mimeType = resolveOutputMimeType(
    options?.preferPng ?? false,
    options?.sourceMimeType,
  );
  const quality = options?.quality ?? 0.92;

  const canvas = document.createElement('canvas');
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas context');

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Crop failed'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined,
    );
  });
}

/** Live preview data URL for the current crop selection. */
export function cropImageToPreviewUrl(
  image: HTMLImageElement,
  crop: Crop,
  maxSize = 160,
): string | null {
  if (!crop.width || !crop.height) return null;

  const { width: displayWidth, height: displayHeight } = getImageDisplaySize(image);

  const area = cropToNaturalPixels(
    crop,
    displayWidth,
    displayHeight,
    image.naturalWidth,
    image.naturalHeight,
  );

  const scale = Math.min(1, maxSize / Math.max(area.width, area.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return canvas.toDataURL('image/png');
}

export function blobToFile(blob: Blob, filename: string): File {
  return new File([blob], filename, { type: blob.type });
}

export function outputFilename(blob: Blob): string {
  return blob.type === 'image/png' ? 'logo.png' : 'logo.jpg';
}

export type { Crop, PixelCrop };
