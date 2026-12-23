interface DistanceSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  labelX: number;
  labelY: number;
  isEqualSpacing?: boolean;
}

interface HoverSizeBadge {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DistanceMeasurementsProps {
  segments: DistanceSegment[];
  hoverSize?: HoverSizeBadge | null;
}

const GUIDE_COLOR = '#8B5CF6';
const LABEL_BG = '#111827';
const LABEL_TEXT = '#FFFFFF';

export function DistanceMeasurements({ segments, hoverSize }: DistanceMeasurementsProps) {
  if (!segments.length && !hoverSize) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[45]" aria-hidden>
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        {segments.map((segment) => (
          <line
            key={segment.id}
            x1={segment.x1}
            y1={segment.y1}
            x2={segment.x2}
            y2={segment.y2}
            stroke={segment.isEqualSpacing ? '#10B981' : GUIDE_COLOR}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        ))}
      </svg>

      {segments.map((segment) => (
        <div
          key={`${segment.id}-label`}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-md text-[12px] leading-none shadow-sm"
          style={{
            left: segment.labelX,
            top: segment.labelY,
            backgroundColor: LABEL_BG,
            color: LABEL_TEXT,
            padding: '4px 8px',
          }}
        >
          {segment.label}
        </div>
      ))}

      {hoverSize && (
        <div
          className="absolute -translate-x-1/2 -translate-y-full rounded-md text-[12px] leading-none shadow-sm"
          style={{
            left: hoverSize.x + hoverSize.width / 2,
            top: Math.max(12, hoverSize.y - 8),
            backgroundColor: LABEL_BG,
            color: LABEL_TEXT,
            padding: '4px 8px',
          }}
        >
          {`${Math.round(hoverSize.width)} × ${Math.round(hoverSize.height)}`}
        </div>
      )}
    </div>
  );
}
