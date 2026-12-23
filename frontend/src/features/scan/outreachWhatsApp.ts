import {
  copyImageToClipboard,
  previewExportFilename,
  shareImageFileOnly,
  triggerImageDownload,
} from '@/features/editor/utils/exportPreviewImage';
import { buildWhatsAppUrl } from '@/features/scan/outreach';

export type OutreachCardExport = {
  dataUrl: string;
  filename: string;
};

export type SendOutreachWhatsAppResult =
  | { image: 'shared' }
  | { image: 'downloaded' }
  | { image: 'copied' };

/**
 * WhatsApp wa.me links cannot attach images. Send the thank-you card first (share sheet),
 * then open WhatsApp with the login message as a second step.
 */
export async function sendOutreachViaWhatsApp(
  phone: string,
  message: string,
  card: OutreachCardExport,
): Promise<SendOutreachWhatsAppResult> {
  let imageResult: SendOutreachWhatsAppResult['image'] | null = null;

  try {
    const shared = await shareImageFileOnly(card.dataUrl, card.filename);
    if (shared) {
      imageResult = 'shared';
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
  }

  if (!imageResult) {
    const downloaded = await triggerImageDownload(card.dataUrl, card.filename);
    if (downloaded) {
      imageResult = 'downloaded';
    } else {
      const copied = await copyImageToClipboard(card.dataUrl);
      if (copied) {
        imageResult = 'copied';
      }
    }
  }

  if (!imageResult) {
    throw new Error('Could not share the thank-you card. Try Download card first.');
  }

  // Let the share sheet close before opening WhatsApp.
  await new Promise<void>((resolve) => setTimeout(resolve, 400));

  const url = buildWhatsAppUrl(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');

  return { image: imageResult };
}

export function outreachCardFilename(storeName: string, templateName = 'thank-you-message') {
  const safeStore = storeName.trim().replace(/\s+/g, '-').toLowerCase() || 'retailer';
  return previewExportFilename(`${templateName}-${safeStore}`, 'png');
}
