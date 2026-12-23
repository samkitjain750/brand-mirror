import { clampZoom } from '@/hooks/useCanvasZoom';

/** Zoom level so the full canvas fits inside the viewport (contain). */
export function computeFitZoom(
  canvasWidth: number,
  canvasHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding = 64,
): number {
  if (!canvasWidth || !canvasHeight || !viewportWidth || !viewportHeight) {
    return 1;
  }
  const availW = Math.max(viewportWidth - padding, 80);
  const availH = Math.max(viewportHeight - padding, 80);
  return clampZoom(Math.min(availW / canvasWidth, availH / canvasHeight));
}
