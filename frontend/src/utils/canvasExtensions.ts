import type { CSSProperties } from 'react';
import type {
  CanvasExtensionSide,
  CanvasExtensions,
  CanvasSideExtension,
  EditorJson,
  EditorPlaceholder,
  ExtensionFill,
} from '@/types';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

export const MAX_TOTAL_CANVAS = 4096;
export const MIN_EXTENSION = 0;
export const MAX_EXTENSION = 1200;

export function getExtensionSizes(extensions?: CanvasExtensions) {
  return {
    top: extensions?.top?.size ?? 0,
    right: extensions?.right?.size ?? 0,
    bottom: extensions?.bottom?.size ?? 0,
    left: extensions?.left?.size ?? 0,
  };
}

export function getContentDimensions(
  canvasWidth: number,
  canvasHeight: number,
  extensions?: CanvasExtensions,
) {
  const e = getExtensionSizes(extensions);
  return {
    x: e.left,
    y: e.top,
    width: Math.max(1, canvasWidth - e.left - e.right),
    height: Math.max(1, canvasHeight - e.top - e.bottom),
  };
}

export function getContentRect(json: EditorJson) {
  return getContentDimensions(json.canvasWidth, json.canvasHeight, json.extensions);
}

export function clampExtensionSize(size: number): number {
  return Math.max(MIN_EXTENSION, Math.min(MAX_EXTENSION, Math.round(size)));
}

export function totalCanvasWithContent(
  contentWidth: number,
  contentHeight: number,
  extensions?: CanvasExtensions,
) {
  const e = getExtensionSizes(extensions);
  return {
    width: Math.min(MAX_TOTAL_CANVAS, contentWidth + e.left + e.right),
    height: Math.min(MAX_TOTAL_CANVAS, contentHeight + e.top + e.bottom),
  };
}

export function shiftPlaceholdersOnExpand(
  placeholders: EditorPlaceholder[],
  side: CanvasExtensionSide,
  addPixels: number,
  oldWidth: number,
  oldHeight: number,
): EditorPlaceholder[] {
  if (addPixels <= 0) return placeholders;

  if (side === 'top') {
    const newH = oldHeight + addPixels;
    return placeholders.map((ph) => ({
      ...ph,
      y: ((ph.y / 100) * oldHeight + addPixels) / newH * 100,
    }));
  }
  if (side === 'left') {
    const newW = oldWidth + addPixels;
    return placeholders.map((ph) => ({
      ...ph,
      x: ((ph.x / 100) * oldWidth + addPixels) / newW * 100,
    }));
  }
  return placeholders;
}

export function shiftPlaceholdersOnShrink(
  placeholders: EditorPlaceholder[],
  side: CanvasExtensionSide,
  removePixels: number,
  oldWidth: number,
  oldHeight: number,
): EditorPlaceholder[] {
  if (removePixels <= 0) return placeholders;

  if (side === 'top') {
    const newH = oldHeight - removePixels;
    return placeholders.map((ph) => ({
      ...ph,
      y: Math.max(0, ((ph.y / 100) * oldHeight - removePixels) / newH * 100),
    }));
  }
  if (side === 'left') {
    const newW = oldWidth - removePixels;
    return placeholders.map((ph) => ({
      ...ph,
      x: Math.max(0, ((ph.x / 100) * oldWidth - removePixels) / newW * 100),
    }));
  }
  return placeholders;
}

export function extensionGradientToBackgroundImage(
  gradient: NonNullable<ExtensionFill['gradient']>,
): string {
  const { type, angle = 180, stops } = gradient;
  const stopStr = (stops ?? [])
    .map((s) => `${s.color} ${s.offset}%`)
    .join(', ');
  if (type === 'radial') {
    return `radial-gradient(circle at center, ${stopStr})`;
  }
  return `linear-gradient(${angle}deg, ${stopStr})`;
}

export function extensionFillToCss(fill: ExtensionFill): CSSProperties {
  if (fill.type === 'color') {
    return { backgroundColor: fill.color ?? '#ffffff' };
  }
  if (fill.type === 'gradient' && fill.gradient) {
    return { background: extensionGradientToBackgroundImage(fill.gradient) };
  }
  if (fill.type === 'image' && fill.imageUrl) {
    const fit = fill.imageFit ?? 'cover';
    const imageUrl = resolveAssetUrl(fill.imageUrl) ?? fill.imageUrl;
    return {
      backgroundImage: `url(${imageUrl})`,
      backgroundSize: fit,
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }
  return { backgroundColor: '#ffffff' };
}

export function defaultExtensionFill(fallbackColor = '#ffffff'): ExtensionFill {
  return { type: 'color', color: fallbackColor };
}

export function mergeExtensions(
  current: CanvasExtensions | undefined,
  side: CanvasExtensionSide,
  patch: Partial<CanvasSideExtension>,
): CanvasExtensions {
  const prev = current?.[side];
  return {
    ...current,
    [side]: {
      size: patch.size ?? prev?.size ?? 0,
      fill: patch.fill ?? prev?.fill ?? defaultExtensionFill(),
    },
  };
}

export function hasExtensions(extensions?: CanvasExtensions): boolean {
  const e = getExtensionSizes(extensions);
  return e.top > 0 || e.right > 0 || e.bottom > 0 || e.left > 0;
}
