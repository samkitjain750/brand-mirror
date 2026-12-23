export type AxisLock = 'horizontal' | 'vertical';

/** Pixels of movement before Shift+drag picks horizontal vs vertical. */
export const AXIS_LOCK_THRESHOLD = 6;

/**
 * Shift+drag: once an axis is chosen, only move along that axis for the rest of the drag
 * (cursor motion on the other axis is ignored).
 */
export function constrainAxisDrag(
  anchorX: number,
  anchorY: number,
  x: number,
  y: number,
  shiftKey: boolean,
  lockedAxis: AxisLock | null,
): { x: number; y: number; axis: AxisLock | null } {
  const active = shiftKey || lockedAxis !== null;
  if (!active) {
    return { x, y, axis: null };
  }

  let axis = lockedAxis;
  if (!axis) {
    const absDx = Math.abs(x - anchorX);
    const absDy = Math.abs(y - anchorY);
    if (absDx < AXIS_LOCK_THRESHOLD && absDy < AXIS_LOCK_THRESHOLD) {
      return { x, y, axis: null };
    }
    axis = absDx > absDy ? 'horizontal' : 'vertical';
  }

  if (axis === 'horizontal') {
    return { x, y: anchorY, axis };
  }
  return { x: anchorX, y, axis };
}
