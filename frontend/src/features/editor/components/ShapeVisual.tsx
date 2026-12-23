import { useId, type ReactNode } from 'react';
import type { PlaceholderStyles } from '@/types';
import { shapeFillFromStyles, shapeVisualStyle } from '@/features/editor/utils/shapes';

function LineShapeVisual({
  styles,
  className,
}: {
  styles: PlaceholderStyles;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, '');
  const strokeWidth = styles.strokeWidth ?? 4;
  const opacity = (styles.opacity ?? 100) / 100;
  const fill = shapeFillFromStyles(styles);

  let stroke: string;
  let gradientDef: ReactNode = null;

  if (fill.type === 'gradient' && fill.gradient) {
    const { type, angle = 180, stops } = fill.gradient;
    const stopNodes = (stops ?? []).map((s, i) => (
      <stop key={i} offset={`${s.offset}%`} stopColor={s.color} />
    ));

    if (type === 'radial') {
      gradientDef = (
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          {stopNodes}
        </radialGradient>
      );
    } else {
      const rad = ((angle - 90) * Math.PI) / 180;
      const x1 = 0.5 - Math.cos(rad) * 0.5;
      const y1 = 0.5 - Math.sin(rad) * 0.5;
      const x2 = 0.5 + Math.cos(rad) * 0.5;
      const y2 = 0.5 + Math.sin(rad) * 0.5;
      gradientDef = (
        <linearGradient id={gradientId} x1={x1} y1={y1} x2={x2} y2={y2}>
          {stopNodes}
        </linearGradient>
      );
    }
    stroke = `url(#${gradientId})`;
  } else {
    stroke = fill.color ?? '#0f172a';
  }

  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      width="100%"
      height="100%"
      aria-hidden
      style={{ opacity, overflow: 'visible' }}
    >
      {gradientDef && <defs>{gradientDef}</defs>}
      <line
        x1="0"
        y1="50"
        x2="100"
        y2="50"
        stroke={stroke}
        strokeWidth={strokeWidth}
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShapeVisual({ styles, className }: { styles: PlaceholderStyles; className?: string }) {
  const kind = styles.shapeKind ?? 'rectangle';

  if (kind === 'line') {
    return <LineShapeVisual styles={styles} className={className} />;
  }

  return (
    <div
      className={className}
      style={shapeVisualStyle(styles)}
      aria-hidden
    />
  );
}
