import type { BackgroundMediaType } from '@/types';

export type PreviewExportFormat = 'png' | 'jpeg' | 'gif' | 'video';

export type PreviewExportOption = {
  format: PreviewExportFormat;
  label: string;
  hint?: string;
};

export function getPreviewExportOptions(
  backgroundType?: BackgroundMediaType,
): PreviewExportOption[] {
  switch (backgroundType ?? 'image') {
    case 'video':
      return [
        { format: 'video', label: 'MP4', hint: 'Original video file' },
        { format: 'png', label: 'PNG', hint: 'Branded still frame' },
      ];
    case 'gif':
      return [
        { format: 'gif', label: 'GIF', hint: 'Original animated file' },
        { format: 'png', label: 'PNG', hint: 'Branded still frame' },
      ];
    default:
      return [
        { format: 'png', label: 'PNG' },
        { format: 'jpeg', label: 'JPG' },
      ];
  }
}

export function mediaExtensionFromUrl(url: string, fallback: string): string {
  const clean = url.split('?')[0]?.split('#')[0] ?? '';
  const match = clean.match(/\.([a-z0-9]+)$/i);
  return match?.[1]?.toLowerCase() ?? fallback;
}
