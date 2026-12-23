import type { CSSProperties } from 'react';
import type { PlaceholderStyles, ShapeKind } from '@/types';
import type { ExtensionFill } from '@/types';
import { defaultExtensionFill, extensionFillToCss } from '@/utils/canvasExtensions';

export function shapeFillFromStyles(styles: PlaceholderStyles): ExtensionFill {
  if (styles.shapeFill) return styles.shapeFill;
  const fallback =
    styles.shapeKind === 'line'
      ? (styles.strokeColor ?? styles.fillColor ?? '#0f172a')
      : (styles.fillColor ?? '#2F7DFF');
  return defaultExtensionFill(fallback);
}

export const SHAPE_PRESETS: {
  kind: ShapeKind;
  label: string;
  name: string;
  width: number;
  height: number;
  styles: PlaceholderStyles;
}[] = [
  {
    kind: 'rectangle',
    label: 'Rectangle',
    name: 'Rectangle',
    width: 32,
    height: 18,
    styles: {
      shapeKind: 'rectangle',
      fillColor: '#2F7DFF',
      strokeColor: '#1e40af',
      strokeWidth: 0,
      cornerRadius: 8,
      opacity: 100,
    },
  },
  {
    kind: 'ellipse',
    label: 'Circle',
    name: 'Circle',
    width: 20,
    height: 20,
    styles: {
      shapeKind: 'ellipse',
      fillColor: '#7B4DFF',
      strokeColor: '#5b21b6',
      strokeWidth: 0,
      opacity: 100,
    },
  },
  {
    kind: 'line',
    label: 'Line',
    name: 'Line',
    width: 42,
    height: 4,
    styles: {
      shapeKind: 'line',
      shapeFill: { type: 'color', color: '#0f172a' },
      fillColor: '#0f172a',
      strokeColor: '#0f172a',
      strokeWidth: 4,
      opacity: 100,
    },
  },
];

export function defaultShapeStyles(kind: ShapeKind): PlaceholderStyles {
  return SHAPE_PRESETS.find((p) => p.kind === kind)?.styles ?? SHAPE_PRESETS[0].styles;
}

export function shapeVisualStyle(styles: PlaceholderStyles): CSSProperties {
  const kind = styles.shapeKind ?? 'rectangle';
  const opacity = (styles.opacity ?? 100) / 100;
  const fill = styles.fillColor ?? '#2F7DFF';
  const stroke = styles.strokeColor ?? fill;
  const strokeWidth = styles.strokeWidth ?? 0;
  const cornerRadius = styles.cornerRadius ?? 8;

  return {
    width: '100%',
    height: '100%',
    ...extensionFillToCss(shapeFillFromStyles(styles)),
    borderRadius: kind === 'ellipse' ? '50%' : `${cornerRadius}px`,
    border: strokeWidth > 0 ? `${strokeWidth}px solid ${stroke}` : undefined,
    opacity,
    boxSizing: 'border-box',
  };
}
