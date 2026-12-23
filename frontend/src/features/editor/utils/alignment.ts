import type { EditorPlaceholder } from '@/types';
import type { AlignmentResult, CanvasGuide, GuideLine } from '../types';
import { GUIDE_THRESHOLD, SNAP_THRESHOLD } from '../constants';

interface Bounds {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

function toBounds(p: EditorPlaceholder, canvasW: number, canvasH: number): Bounds {
  const left = (p.x / 100) * canvasW;
  const top = (p.y / 100) * canvasH;
  const width = (p.width / 100) * canvasW;
  const height = (p.height / 100) * canvasH;
  return {
    id: p.id,
    left,
    top,
    right: left + width,
    bottom: top + height,
    centerX: left + width / 2,
    centerY: top + height / 2,
  };
}

function findNearestTarget(moving: number, targets: number[]): { target: number; distance: number } | null {
  let best: number | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const t of targets) {
    const d = Math.abs(moving - t);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }

  if (best === null) return null;
  return { target: best, distance: bestDist };
}

export function computeAlignment(
  dragId: string,
  xPx: number,
  yPx: number,
  widthPx: number,
  heightPx: number,
  placeholders: EditorPlaceholder[],
  canvasW: number,
  canvasH: number,
  canvasGuides: CanvasGuide[] = [],
): AlignmentResult {
  const guides: GuideLine[] = [];
  const others = placeholders.filter((p) => p.id !== dragId).map((p) => toBounds(p, canvasW, canvasH));

  const moving = {
    left: xPx,
    top: yPx,
    right: xPx + widthPx,
    bottom: yPx + heightPx,
    centerX: xPx + widthPx / 2,
    centerY: yPx + heightPx / 2,
  };

  const vTargets: number[] = [canvasW / 2];
  const hTargets: number[] = [canvasH / 2];
  // Canvas edges — only snap when the moving edge is still inside/near the canvas (not when past it).
  if (moving.left >= -SNAP_THRESHOLD && moving.left <= canvasW + SNAP_THRESHOLD) {
    vTargets.push(0);
  }
  if (moving.right >= -SNAP_THRESHOLD && moving.right <= canvasW + SNAP_THRESHOLD) {
    vTargets.push(canvasW);
  }
  if (moving.top >= -SNAP_THRESHOLD && moving.top <= canvasH + SNAP_THRESHOLD) {
    hTargets.push(0);
  }
  if (moving.bottom >= -SNAP_THRESHOLD && moving.bottom <= canvasH + SNAP_THRESHOLD) {
    hTargets.push(canvasH);
  }

  for (const o of others) {
    vTargets.push(o.left, o.centerX, o.right);
    hTargets.push(o.top, o.centerY, o.bottom);
  }
  for (const guide of canvasGuides) {
    if (guide.orientation === 'vertical') vTargets.push(guide.position);
    else hTargets.push(guide.position);
  }

  let x = xPx;
  let y = yPx;

  const xChecks = [
    { val: moving.left, apply: (v: number) => v },
    { val: moving.centerX, apply: (v: number) => v - widthPx / 2 },
    { val: moving.right, apply: (v: number) => v - widthPx },
  ];
  for (const check of xChecks) {
    const nearest = findNearestTarget(check.val, vTargets);
    if (!nearest) continue;

    if (nearest.distance <= GUIDE_THRESHOLD) {
      guides.push({ id: `v-${nearest.target}`, orientation: 'vertical', position: nearest.target });
    }
    if (nearest.distance <= SNAP_THRESHOLD) {
      if (nearest.target === 0 && check.val < 0) continue;
      if (nearest.target === canvasW && check.val > canvasW) continue;
      x = check.apply(nearest.target);
      break;
    }
  }

  const yChecks = [
    { val: moving.top, apply: (v: number) => v },
    { val: moving.centerY, apply: (v: number) => v - heightPx / 2 },
    { val: moving.bottom, apply: (v: number) => v - heightPx },
  ];
  for (const check of yChecks) {
    const nearest = findNearestTarget(check.val, hTargets);
    if (!nearest) continue;

    if (nearest.distance <= GUIDE_THRESHOLD) {
      guides.push({ id: `h-${nearest.target}`, orientation: 'horizontal', position: nearest.target });
    }
    if (nearest.distance <= SNAP_THRESHOLD) {
      if (nearest.target === 0 && check.val < 0) continue;
      if (nearest.target === canvasH && check.val > canvasH) continue;
      y = check.apply(nearest.target);
      break;
    }
  }

  return { x, y, guides };
}
