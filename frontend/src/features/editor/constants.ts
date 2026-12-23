export const BACKGROUND_LAYER_ID = '__background__';
export const GUIDE_COLOR = '#7B4DFF';
export const GUIDE_THRESHOLD = 8;
export const SNAP_THRESHOLD = 2;
export const HISTORY_LIMIT = 80;
export const AUTOSAVE_MS = 30_000;

/** Extra hit/draw area around the canvas so elements can sit outside the artboard. */
export const CANVAS_EDGE_OVERFLOW_PAD = 4000;

export const GRID_SIZES = [8, 16, 24] as const;
export type GridSize = (typeof GRID_SIZES)[number];
