import { useEffect, useState } from 'react';

type PreviewCanvas = { canvasWidth: number; canvasHeight: number };

type PreviewFitOptions = {
  /** Space reserved for modal chrome (header + footer), px */
  chromeHeight?: number;
  /** Horizontal + vertical padding around preview, px */
  padding?: number;
  /** Max preview width cap, px */
  maxWidth?: number;
  /** Minimum preview width, px */
  minWidth?: number;
};

export function usePreviewFitSize(
  editorJson: PreviewCanvas | undefined,
  {
    chromeHeight = 180,
    padding = 32,
    maxWidth = 960,
    minWidth = 240,
  }: PreviewFitOptions = {},
) {
  const [size, setSize] = useState(() =>
    editorJson ? Math.min(maxWidth, Math.max(minWidth, editorJson.canvasWidth)) : 400,
  );

  useEffect(() => {
    if (!editorJson) return;

    const update = () => {
      const maxW = Math.min(window.innerWidth - padding, maxWidth);
      const maxH = Math.max(160, window.innerHeight - chromeHeight - padding);
      const aspect = editorJson.canvasWidth / editorJson.canvasHeight;

      let width = maxW;
      let height = width / aspect;
      if (height > maxH) {
        height = maxH;
        width = height * aspect;
      }

      setSize(Math.max(minWidth, Math.floor(width)));
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [editorJson?.canvasWidth, editorJson?.canvasHeight, chromeHeight, padding, maxWidth, minWidth]);

  return size;
}
