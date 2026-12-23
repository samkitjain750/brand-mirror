import type { GuideLine } from '../types';
import { GUIDE_COLOR } from '../constants';

interface AlignmentGuidesProps {
  guides: GuideLine[];
}

export function AlignmentGuides({ guides }: AlignmentGuidesProps) {
  if (!guides.length) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-40" aria-hidden>
      {guides.map((g) =>
        g.orientation === 'vertical' ? (
          <div
            key={g.id}
            className="absolute top-0 h-full w-px"
            style={{ left: g.position, backgroundColor: GUIDE_COLOR, boxShadow: `0 0 4px ${GUIDE_COLOR}` }}
          />
        ) : (
          <div
            key={g.id}
            className="absolute left-0 w-full h-px"
            style={{ top: g.position, backgroundColor: GUIDE_COLOR, boxShadow: `0 0 4px ${GUIDE_COLOR}` }}
          />
        ),
      )}
    </div>
  );
}
