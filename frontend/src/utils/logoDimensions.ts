import type { EditorPlaceholder, PlaceholderType } from '@/types';

export const LOGO_PLACEHOLDER_TYPES: PlaceholderType[] = ['MFG_LOGO', 'RET_LOGO'];

export function isLogoPlaceholder(type: PlaceholderType) {
  return LOGO_PLACEHOLDER_TYPES.includes(type);
}

/** Pixel size of a logo box (always square). */
export function getLogoSidePx(
  placeholder: EditorPlaceholder,
  canvasWidth: number,
  canvasHeight: number,
): number {
  const wPx = (placeholder.width / 100) * canvasWidth;
  const hPx = (placeholder.height / 100) * canvasHeight;
  return Math.max(wPx, hPx, 40);
}

export function getLogoBoxPixels(
  placeholder: EditorPlaceholder,
  canvasWidth: number,
  canvasHeight: number,
) {
  const side = getLogoSidePx(placeholder, canvasWidth, canvasHeight);
  return { width: side, height: side };
}

/** Persist square logo as % values that render square on this canvas. */
export function logoSidePxToPercent(sidePx: number, canvasWidth: number, canvasHeight: number) {
  return {
    width: (sidePx / canvasWidth) * 100,
    height: (sidePx / canvasHeight) * 100,
  };
}

export function normalizeLogoPlaceholder(
  placeholder: EditorPlaceholder,
  canvasWidth: number,
  canvasHeight: number,
): Pick<EditorPlaceholder, 'width' | 'height' | 'styles'> {
  const side = getLogoSidePx(placeholder, canvasWidth, canvasHeight);
  const { width, height } = logoSidePxToPercent(side, canvasWidth, canvasHeight);
  return {
    width,
    height,
    styles: { ...placeholder.styles, size: 'square' },
  };
}
