const MAX_CANVAS = 1920;
const MIN_CANVAS = 320;

/** Fit background dimensions into editor canvas bounds. */
export function fitCanvasDimensions(width: number, height: number): { width: number; height: number } {
  if (!width || !height) return { width: 600, height: 600 };

  const scale = Math.min(MAX_CANVAS / width, MAX_CANVAS / height, 1);
  let w = Math.round(width * scale);
  let h = Math.round(height * scale);

  if (w < MIN_CANVAS) {
    w = MIN_CANVAS;
    h = Math.round((height / width) * MIN_CANVAS);
  }
  if (h < MIN_CANVAS) {
    h = MIN_CANVAS;
    w = Math.round((width / height) * MIN_CANVAS);
  }

  return { width: w, height: h };
}
