import type { BackgroundMediaType, EditorJson } from '@/types';
import { mediaExtensionFromUrl } from '@/features/editor/utils/previewExportFormats';

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv']);
const GIF_EXTENSIONS = new Set(['gif']);

export function inferBackgroundMediaType(url?: string | null): BackgroundMediaType | undefined {
  if (!url?.trim()) return undefined;
  const ext = mediaExtensionFromUrl(url.trim(), '');
  if (VIDEO_EXTENSIONS.has(ext)) return 'video';
  if (GIF_EXTENSIONS.has(ext)) return 'gif';
  return 'image';
}

/** Resolve background media type from editor JSON and/or the stored background URL. */
export function resolveBackgroundMediaType(
  editorJson: Pick<EditorJson, 'backgroundType'> | undefined,
  backgroundUrl?: string | null,
  explicitType?: BackgroundMediaType,
): BackgroundMediaType {
  if (explicitType) return explicitType;
  if (editorJson?.backgroundType) return editorJson.backgroundType;
  return inferBackgroundMediaType(backgroundUrl) ?? 'image';
}

export function isVideoBackground(
  editorJson: Pick<EditorJson, 'backgroundType'> | undefined,
  backgroundUrl?: string | null,
  explicitType?: BackgroundMediaType,
): boolean {
  return resolveBackgroundMediaType(editorJson, backgroundUrl, explicitType) === 'video';
}
