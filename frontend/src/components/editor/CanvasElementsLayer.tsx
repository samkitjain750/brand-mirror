import type { ReactNode } from 'react';
import { CANVAS_EDGE_OVERFLOW_PAD } from '@/features/editor/constants';

/**
 * Expands the coordinate space around the artboard so Rnd elements can move/resize
 * outside the visible canvas without being clipped by the artboard box.
 */
export function CanvasElementsLayer({
  canvasWidth,
  canvasHeight,
  children,
}: {
  canvasWidth: number;
  canvasHeight: number;
  children: ReactNode;
}) {
  const pad = CANVAS_EDGE_OVERFLOW_PAD;

  return (
    <div
      className="absolute overflow-visible"
      style={{
        left: -pad,
        top: -pad,
        width: canvasWidth + pad * 2,
        height: canvasHeight + pad * 2,
      }}
    >
      <div
        className="relative overflow-visible"
        style={{
          left: pad,
          top: pad,
          width: canvasWidth,
          height: canvasHeight,
        }}
      >
        {children}
      </div>
    </div>
  );
}
