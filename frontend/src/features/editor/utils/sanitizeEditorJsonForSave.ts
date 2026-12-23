import type { EditorJson, EditorPlaceholder, LayerMeta } from '@/types';
import { inferBackgroundMediaType } from '@/utils/backgroundMedia';

function finiteNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeLayerMeta(meta: Record<string, LayerMeta> | undefined): Record<string, LayerMeta> {
  if (!meta) return {};
  const out: Record<string, LayerMeta> = {};
  for (const [id, value] of Object.entries(meta)) {
    if (!value || typeof value !== 'object') continue;
    const entry: LayerMeta = {};
    if (typeof value.locked === 'boolean') entry.locked = value.locked;
    if (typeof value.hidden === 'boolean') entry.hidden = value.hidden;
    if (entry.locked !== undefined || entry.hidden !== undefined) {
      out[id] = entry;
    }
  }
  return out;
}

function sanitizePlaceholder(placeholder: EditorPlaceholder): EditorPlaceholder {
  return {
    ...placeholder,
    x: finiteNumber(placeholder.x, 0),
    y: finiteNumber(placeholder.y, 0),
    width: Math.max(0.1, finiteNumber(placeholder.width, 10)),
    height: Math.max(0.1, finiteNumber(placeholder.height, 10)),
    rotation:
      placeholder.rotation != null && Number.isFinite(placeholder.rotation)
        ? placeholder.rotation
        : undefined,
  };
}

/** Normalize editor JSON before API save so backend validation always passes. */
export function sanitizeEditorJsonForSave(
  editorJson: EditorJson,
  backgroundUrl?: string | null,
): EditorJson {
  const gridSize =
    editorJson.gridSize === 8 || editorJson.gridSize === 16 || editorJson.gridSize === 24
      ? editorJson.gridSize
      : 16;

  return {
    canvasWidth: Math.max(1, Math.round(finiteNumber(editorJson.canvasWidth, 600))),
    canvasHeight: Math.max(1, Math.round(finiteNumber(editorJson.canvasHeight, 600))),
    backgroundType: editorJson.backgroundType ?? inferBackgroundMediaType(backgroundUrl),
    backgroundPoster: editorJson.backgroundPoster,
    placeholders: editorJson.placeholders.map(sanitizePlaceholder),
    layerMeta: sanitizeLayerMeta(editorJson.layerMeta),
    snapToGrid: editorJson.snapToGrid,
    gridSize,
    extensions: editorJson.extensions,
    canvasBackgroundColor: editorJson.canvasBackgroundColor,
  };
}
