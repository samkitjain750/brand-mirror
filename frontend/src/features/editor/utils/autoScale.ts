import type { PlaceholderStyles } from '@/types';
import { fontFamilyForCanvas } from '@/features/editor/utils/fonts';

function textForMeasurement(text: string, styles: PlaceholderStyles): string {
  switch (styles.textTransform) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replace(/\b\w/g, (char) => char.toUpperCase());
    default:
      return text;
  }
}

/** Fit font size in logical canvas pixels (not zoomed display pixels). */
export function fitFontSizeToContainer(
  text: string,
  containerWidthPx: number,
  containerHeightPx: number,
  styles: PlaceholderStyles,
): number {
  if (!styles.autoScale) {
    const size = styles.fontSize;
    return typeof size === 'number' ? size : parseFloat(String(size ?? 12)) || 12;
  }

  const min = styles.minFontSize ?? 8;
  const max = styles.maxFontSize ?? 72;
  const family = fontFamilyForCanvas(styles.fontFamily);
  const weight = styles.fontWeight || 'normal';
  const measuredText = textForMeasurement(text, styles);
  const letterSpacing = styles.letterSpacing ?? 0;
  const lineHeightRatio = typeof styles.lineHeight === 'number' ? styles.lineHeight : 1.2;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = styles.fontSize;
    return typeof fallback === 'number' ? fallback : parseFloat(String(fallback ?? 12)) || 12;
  }

  const measure = (size: number) => {
    ctx.font = `${styles.fontStyle === 'italic' ? 'italic ' : ''}${weight} ${size}px ${family}`;
    const lines = measuredText.split('\n');
    let maxW = 0;
    let totalH = 0;
    for (const line of lines) {
      const content = line || ' ';
      const m = ctx.measureText(content);
      const spacing = content.length > 1 ? letterSpacing * (content.length - 1) : 0;
      maxW = Math.max(maxW, m.width + spacing);
      totalH += size * lineHeightRatio;
    }
    return { w: maxW, h: totalH };
  };

  let lo = min;
  let hi = max;
  let best = min;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const { w, h } = measure(mid);
    if (w <= containerWidthPx * 0.95 && h <= containerHeightPx * 0.95) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return best;
}
