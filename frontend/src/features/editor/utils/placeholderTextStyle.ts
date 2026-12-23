import type { CSSProperties } from 'react';
import type { EditorPlaceholder, PlaceholderStyles } from '@/types';
import { fitFontSizeToContainer } from '@/features/editor/utils/autoScale';
import { fontFamilyCss } from '@/features/editor/utils/fonts';
import { textFillCssProperties, textShadowCss } from '@/features/editor/utils/textEffects';

export function isPlaceholderAddressField(placeholder: EditorPlaceholder): boolean {
  return (
    placeholder.type === 'MFG_ADDRESS' ||
    placeholder.type === 'RET_ADDRESS' ||
    (placeholder.text || '').toLowerCase().includes('address') ||
    (placeholder.name || '').toLowerCase().includes('address')
  );
}

export function isMultilinePlaceholderText(
  placeholder: EditorPlaceholder,
  content: string,
): boolean {
  return (
    isPlaceholderAddressField(placeholder) ||
    (placeholder.text ?? '').includes('\n') ||
    content.includes('\n')
  );
}

export function parseFontSizePx(fontSize?: number | string): number {
  if (typeof fontSize === 'number' && Number.isFinite(fontSize)) return fontSize;
  if (typeof fontSize === 'string') {
    const parsed = parseFloat(fontSize);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 12;
}

export type PlaceholderTextStyleInput = {
  styles: PlaceholderStyles;
  /** Resolved text used for auto-scale fitting. */
  fitText: string;
  containerWidthPx: number;
  containerHeightPx: number;
  /** displayWidth / logicalCanvasWidth (editor zoom). */
  viewScale: number;
  multiline: boolean;
  /** When true, use stored colors; when false, adjust light colors for editor chrome. */
  finalRender?: boolean;
};

/** Shared canvas text metrics for editor + preview so WYSIWYG stays in sync. */
export function computePlaceholderTextStyle({
  styles,
  fitText,
  containerWidthPx,
  containerHeightPx,
  viewScale,
  multiline,
  finalRender = false,
}: PlaceholderTextStyleInput): CSSProperties {
  const scale = viewScale > 0 ? viewScale : 1;
  const usesAutoScale = Boolean(styles.autoScale);
  const logicalSize = parseFontSizePx(styles.fontSize);

  const logicalContainerW = containerWidthPx / scale;
  const logicalContainerH = containerHeightPx / scale;

  const logicalFontSize = usesAutoScale
    ? fitFontSizeToContainer(fitText, logicalContainerW, logicalContainerH, styles)
    : logicalSize;

  const resolvedSize = logicalFontSize * scale;

  const letterSpacingPx =
    styles.letterSpacing != null ? styles.letterSpacing * scale : undefined;

  const textShadow = textShadowCss(styles, scale);

  return {
    ...textFillCssProperties(styles, finalRender),
    fontSize: `${resolvedSize}px`,
    fontWeight: styles.fontWeight,
    fontStyle: styles.fontStyle,
    textDecoration: styles.textDecoration,
    fontFamily: fontFamilyCss(styles.fontFamily),
    textTransform: styles.textTransform,
    letterSpacing: letterSpacingPx != null ? `${letterSpacingPx}px` : undefined,
    lineHeight: styles.lineHeight ?? (multiline ? 1.15 : 1.1),
    textAlign: (styles.align || 'center') as CSSProperties['textAlign'],
    opacity: (styles.opacity ?? 100) / 100,
    ...(textShadow ? { textShadow } : {}),
  };
}
