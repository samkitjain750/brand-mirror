import type { EditorJson } from '@/types';
import { preloadTemplateFonts } from '@/features/editor/utils/fonts';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { mediaExtensionFromUrl } from './previewExportFormats';

interface ExportPreviewOptions {
  editorJson: EditorJson;
  displayWidth: number;
  format: 'png' | 'jpeg';
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Wait until every <img> in the node is loaded and decoded (not just `complete`). */
export async function waitForPreviewImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.getAttribute('src') && !img.currentSrc) return;

      if (!img.complete || img.naturalWidth === 0) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        });
      }

      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        /* broken image — export will show fallback background */
      }
    }),
  );
}

export async function exportPreviewElement(
  node: HTMLElement,
  { editorJson, displayWidth, format }: ExportPreviewOptions,
): Promise<string> {
  const { toJpeg, toPng } = await import('html-to-image');
  await waitForPreviewImages(node);
  await preloadTemplateFonts(editorJson);
  // Two frames so layout + paint settle before html-to-image snapshots.
  await nextFrame();
  await nextFrame();

  const scale = displayWidth / editorJson.canvasWidth;
  const width = Math.round(editorJson.canvasWidth * scale);
  const height = Math.round(editorJson.canvasHeight * scale);
  const pixelRatio = Math.max(1, editorJson.canvasWidth / width);

  const common = {
    width,
    height,
    pixelRatio,
    // Re-fetching with cacheBust often yields a blank first capture (CORS race).
    // Images are already loaded/decoded in the DOM above.
    cacheBust: false,
    backgroundColor: editorJson.canvasBackgroundColor ?? '#ffffff',
    fetchRequestInit: {
      mode: 'cors' as RequestInit['mode'],
      credentials: 'omit' as RequestCredentials,
    },
    style: {
      transform: 'none',
      margin: '0',
    },
  };

  const capture = () =>
    format === 'jpeg'
      ? toJpeg(node, { ...common, quality: 0.95 })
      : toPng(node, common);

  // First html-to-image pass can still miss cross-origin bitmaps; retry once.
  let dataUrl = await capture();
  if (await isMostlyBlankDataUrl(dataUrl)) {
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
    await waitForPreviewImages(node);
    await nextFrame();
    dataUrl = await capture();
  }
  return dataUrl;
}

/** Detect failed captures that render as solid white / empty. */
async function isMostlyBlankDataUrl(dataUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const sample = 32;
        canvas.width = sample;
        canvas.height = sample;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(false);
          return;
        }
        ctx.drawImage(img, 0, 0, sample, sample);
        const { data } = ctx.getImageData(0, 0, sample, sample);
        let darkish = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (r < 245 || g < 245 || b < 240) darkish += 1;
        }
        resolve(darkish < sample * sample * 0.02);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
}

/** iOS Safari and most mobile browsers ignore programmatic `<a download>`. */
export function isUnreliableProgrammaticDownload(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios || /Android/i.test(ua);
}

/**
 * Desktop-style download. Returns false on mobile so the UI can show a save sheet
 * (async export breaks the user-gesture chain required for navigator.share).
 */
export async function triggerImageDownload(dataUrl: string, filename: string): Promise<boolean> {
  if (isUnreliableProgrammaticDownload()) return false;

  const blob = await dataUrlToPngBlob(dataUrl);
  const blobUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
  }
}

/** Called from a direct tap so iOS keeps the user-activation needed for the share sheet. */
export async function saveImageFromUserGesture(
  blob: Blob,
  filename: string,
  _title?: string,
): Promise<'share' | 'opened'> {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });

  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return 'share';
  }

  const url = URL.createObjectURL(blob);
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    URL.revokeObjectURL(url);
    throw new Error('Pop-up blocked. Press and hold the preview image to save it.');
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'opened';
}

export function previewExportFilename(
  templateName: string | undefined,
  ext: 'png' | 'jpg' | 'jpeg' | 'gif' | 'mp4' | 'webm' | 'mov',
) {
  const normalized = ext === 'jpeg' ? 'jpg' : ext;
  const safe = (templateName || 'template').trim().replace(/\s+/g, '-').toLowerCase() || 'template';
  return `${safe}.${normalized}`;
}

export async function triggerMediaFileDownload(
  sourceUrl: string,
  filename: string,
): Promise<boolean> {
  if (isUnreliableProgrammaticDownload()) return false;

  const resolved = resolveAssetUrl(sourceUrl) ?? sourceUrl;
  const response = await fetch(resolved);
  if (!response.ok) {
    throw new Error('Could not fetch the media file. Check your connection and try again.');
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
  }
}

export function backgroundMediaFilename(
  templateName: string | undefined,
  backgroundUrl: string,
  kind: 'gif' | 'video',
): string {
  const fallback = kind === 'gif' ? 'gif' : 'mp4';
  const ext = mediaExtensionFromUrl(backgroundUrl, fallback);
  return previewExportFilename(templateName, ext as 'gif' | 'mp4' | 'webm' | 'mov');
}

export async function dataUrlToPngBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

/** Share image file only — no title/text so WhatsApp does not attach a caption. */
export async function shareImageFileOnly(dataUrl: string, filename: string): Promise<boolean> {
  const blob = await dataUrlToPngBlob(dataUrl);
  const file = new File([blob], filename, { type: blob.type || 'image/png' });

  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return true;
  }

  return false;
}

/** Copy image to clipboard when native file share is unavailable. */
export async function copyImageToClipboard(dataUrl: string): Promise<boolean> {
  const blob = await dataUrlToPngBlob(dataUrl);
  if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
    return true;
  }
  return false;
}

/** Native share sheet or clipboard image — throws on user cancel (AbortError). */
export async function sharePreviewImageFile(
  dataUrl: string,
  filename: string,
  _title?: string,
  _caption?: string,
): Promise<'native' | 'clipboard'> {
  const blob = await dataUrlToPngBlob(dataUrl);
  const file = new File([blob], filename, { type: blob.type || 'image/png' });

  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return 'native';
  }

  if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
    return 'clipboard';
  }

  throw new Error('Sharing is not supported in this browser. Download the image and share it manually.');
}
