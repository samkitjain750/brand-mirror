import type { EditorPlaceholder } from '@/types';
import {
  getLogoBoxPixels,
  isLogoPlaceholder,
  logoSidePxToPercent,
} from '@/utils/logoDimensions';

export type BoundsPx = { left: number; top: number; width: number; height: number };

export function getPlaceholderBoundsPx(
  p: EditorPlaceholder,
  canvasWidth: number,
  canvasHeight: number,
): BoundsPx {
  if (isLogoPlaceholder(p.type)) {
    const logo = getLogoBoxPixels(p, canvasWidth, canvasHeight);
    return {
      left: (p.x / 100) * canvasWidth,
      top: (p.y / 100) * canvasHeight,
      width: logo.width,
      height: logo.height,
    };
  }
  return {
    left: (p.x / 100) * canvasWidth,
    top: (p.y / 100) * canvasHeight,
    width: (p.width / 100) * canvasWidth,
    height: (p.height / 100) * canvasHeight,
  };
}

export function getGroupBoundsPx(items: EditorPlaceholder[], canvasWidth: number, canvasHeight: number): BoundsPx {
  const rects = items.map((p) => getPlaceholderBoundsPx(p, canvasWidth, canvasHeight));
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.left + r.width));
  const bottom = Math.max(...rects.map((r) => r.top + r.height));
  return { left, top, width: right - left, height: bottom - top };
}

const MIN_SIDE_PX = 8;

/** Keep selection box bounds proportional to the size at resize start. */
export function normalizeGroupBoundsUniform(start: BoundsPx, proposed: BoundsPx): BoundsPx {
  if (start.width <= 0 || start.height <= 0) return proposed;
  const scale = proposed.width / start.width;
  return {
    left: proposed.left,
    top: proposed.top,
    width: Math.max(MIN_SIDE_PX, start.width * scale),
    height: Math.max(MIN_SIDE_PX, start.height * scale),
  };
}

export function scalePlaceholdersToGroup(
  items: EditorPlaceholder[],
  groupStart: BoundsPx,
  groupNext: BoundsPx,
  canvasWidth: number,
  canvasHeight: number,
  options?: { uniform?: boolean },
): { id: string; patch: Partial<EditorPlaceholder> }[] {
  if (groupStart.width <= 0 || groupStart.height <= 0) return [];

  const uniformScale = options?.uniform
    ? groupNext.width / groupStart.width
    : null;
  const scaleX = groupNext.width / groupStart.width;
  const scaleY = groupNext.height / groupStart.height;

  return items.map((p) => {
    const b = getPlaceholderBoundsPx(p, canvasWidth, canvasHeight);
    const relLeft = (b.left - groupStart.left) / groupStart.width;
    const relTop = (b.top - groupStart.top) / groupStart.height;
    const relW = b.width / groupStart.width;
    const relH = b.height / groupStart.height;

    const nextLeft = groupNext.left + relLeft * groupNext.width;
    const nextTop = groupNext.top + relTop * groupNext.height;

    if (uniformScale !== null) {
      const scale = uniformScale;
      if (isLogoPlaceholder(p.type)) {
        const side = Math.max(MIN_SIDE_PX, b.width * scale);
        const pct = logoSidePxToPercent(side, canvasWidth, canvasHeight);
        return {
          id: p.id,
          patch: {
            x: (nextLeft / canvasWidth) * 100,
            y: (nextTop / canvasHeight) * 100,
            ...pct,
            styles: { ...p.styles, size: 'square' as const },
          },
        };
      }
      const nextW = Math.max(MIN_SIDE_PX, b.width * scale);
      const nextH = Math.max(MIN_SIDE_PX, b.height * scale);
      return {
        id: p.id,
        patch: {
          x: (nextLeft / canvasWidth) * 100,
          y: (nextTop / canvasHeight) * 100,
          width: (nextW / canvasWidth) * 100,
          height: (nextH / canvasHeight) * 100,
        },
      };
    }

    let nextW = Math.max(MIN_SIDE_PX, relW * groupNext.width);
    let nextH = Math.max(MIN_SIDE_PX, relH * groupNext.height);

    if (isLogoPlaceholder(p.type)) {
      const uniform = Math.min(scaleX, scaleY);
      const side = Math.max(MIN_SIDE_PX, b.width * uniform);
      const pct = logoSidePxToPercent(side, canvasWidth, canvasHeight);
      return {
        id: p.id,
        patch: {
          x: (nextLeft / canvasWidth) * 100,
          y: (nextTop / canvasHeight) * 100,
          ...pct,
          styles: { ...p.styles, size: 'square' as const },
        },
      };
    }

    return {
      id: p.id,
      patch: {
        x: (nextLeft / canvasWidth) * 100,
        y: (nextTop / canvasHeight) * 100,
        width: (nextW / canvasWidth) * 100,
        height: (nextH / canvasHeight) * 100,
      },
    };
  });
}

/** Scale group uniformly from its center (for W/H inputs). */
export function scaleGroupUniform(
  items: EditorPlaceholder[],
  group: BoundsPx,
  scale: number,
  canvasWidth: number,
  canvasHeight: number,
): { id: string; patch: Partial<EditorPlaceholder> }[] {
  const centerX = group.left + group.width / 2;
  const centerY = group.top + group.height / 2;
  const next: BoundsPx = {
    left: centerX - (group.width * scale) / 2,
    top: centerY - (group.height * scale) / 2,
    width: Math.max(MIN_SIDE_PX, group.width * scale),
    height: Math.max(MIN_SIDE_PX, group.height * scale),
  };
  return scalePlaceholdersToGroup(items, group, next, canvasWidth, canvasHeight);
}
