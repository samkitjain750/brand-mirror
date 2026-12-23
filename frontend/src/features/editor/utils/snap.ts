import type { GridSize } from '../constants';

export function snapToGridValue(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

export function snapRect(
  x: number,
  y: number,
  width: number,
  height: number,
  gridSize: GridSize,
  enabled: boolean,
) {
  if (!enabled) return { x, y, width, height };
  return {
    x: snapToGridValue(x, gridSize),
    y: snapToGridValue(y, gridSize),
    width: Math.max(gridSize, snapToGridValue(width, gridSize)),
    height: Math.max(gridSize, snapToGridValue(height, gridSize)),
  };
}
