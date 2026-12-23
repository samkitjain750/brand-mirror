import type { EditorPlaceholder } from '@/types';

type PresetUpdate = Pick<EditorPlaceholder, 'x' | 'y' | 'width' | 'height'>;

export const LOGO_POSITION_PRESETS: Record<string, PresetUpdate> = {
  'top-left': { x: 5, y: 5, width: 15, height: 15 },
  'top-right': { x: 80, y: 5, width: 15, height: 15 },
  'bottom-left': { x: 5, y: 80, width: 15, height: 15 },
  'bottom-right': { x: 80, y: 80, width: 15, height: 15 },
  center: { x: 42.5, y: 42.5, width: 15, height: 15 },
};

export const ADDRESS_POSITION_PRESETS: Record<string, PresetUpdate> = {
  'footer-left': { x: 5, y: 90, width: 40, height: 8 },
  'footer-center': { x: 30, y: 90, width: 40, height: 8 },
  'footer-right': { x: 55, y: 90, width: 40, height: 8 },
};
