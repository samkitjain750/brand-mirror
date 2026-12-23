import type { MarqueeRect } from '../types';

interface MarqueeSelectionProps {
  rect: MarqueeRect;
}

export function MarqueeSelection({ rect }: MarqueeSelectionProps) {
  const left = Math.min(rect.startX, rect.endX);
  const top = Math.min(rect.startY, rect.endY);
  const width = Math.abs(rect.endX - rect.startX);
  const height = Math.abs(rect.endY - rect.startY);

  return (
    <div
      className="pointer-events-none absolute z-50 border-2 border-primary bg-primary/10"
      style={{ left, top, width, height }}
    />
  );
}
