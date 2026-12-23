import type { CSSProperties } from 'react';
import type { ExtensionFill, PlaceholderStyles, PlaceholderTextShadow } from '@/types';
import {
  defaultExtensionFill,
  extensionGradientToBackgroundImage,
} from '@/utils/canvasExtensions';
import { editorCanvasTextColor } from '@/features/editor/utils/editorCanvasTextColor';

export const DEFAULT_TEXT_SHADOW: PlaceholderTextShadow = {
  enabled: true,
  offsetX: 2,
  offsetY: 2,
  blur: 4,
  color: 'rgba(0,0,0,0.35)',
};

export function textFillFromStyles(styles: PlaceholderStyles): ExtensionFill {
  if (styles.textFill) return styles.textFill;
  return defaultExtensionFill(styles.color ?? '#0f172a');
}

export function textFillCssProperties(
  styles: PlaceholderStyles,
  finalRender: boolean,
): Pick<
  CSSProperties,
  'color' | 'backgroundImage' | 'backgroundClip' | 'WebkitBackgroundClip' | 'WebkitTextFillColor'
> {
  const fill = textFillFromStyles(styles);
  if (fill.type === 'gradient' && fill.gradient) {
    return {
      color: 'transparent',
      backgroundImage: extensionGradientToBackgroundImage(fill.gradient),
      backgroundClip: 'text',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
    };
  }
  const solid = fill.color ?? styles.color ?? '#0f172a';
  return {
    color: finalRender ? solid : editorCanvasTextColor(solid),
  };
}

export function textShadowCss(styles: PlaceholderStyles, scale: number): string | undefined {
  const shadow = styles.textShadow;
  if (!shadow?.enabled) return undefined;
  const x = (shadow.offsetX ?? DEFAULT_TEXT_SHADOW.offsetX!) * scale;
  const y = (shadow.offsetY ?? DEFAULT_TEXT_SHADOW.offsetY!) * scale;
  const blur = (shadow.blur ?? DEFAULT_TEXT_SHADOW.blur!) * scale;
  const color = shadow.color ?? DEFAULT_TEXT_SHADOW.color;
  return `${x}px ${y}px ${blur}px ${color}`;
}
