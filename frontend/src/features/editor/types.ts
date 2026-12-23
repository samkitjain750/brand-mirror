import type {
  BackgroundMediaType,
  EditorJson,
  EditorPlaceholder,
  PlaceholderStyles,
  PlaceholderType,
} from '@/types';

export type { BackgroundMediaType, EditorJson, EditorPlaceholder, PlaceholderStyles, PlaceholderType };

export interface LayerMeta {
  locked?: boolean;
  hidden?: boolean;
}

export interface EditorSnapshot {
  editorJson: EditorJson;
  backgroundImage: string | null;
  layerMeta: Record<string, LayerMeta>;
  canvasGuides: CanvasGuide[];
  rulersVisible: boolean;
  guidesVisible: boolean;
  guidesLocked: boolean;
}

export interface GuideLine {
  id: string;
  orientation: 'horizontal' | 'vertical';
  /** Pixel position on canvas */
  position: number;
}

export interface CanvasGuide {
  id: string;
  orientation: 'horizontal' | 'vertical';
  position: number;
}

export interface AlignmentResult {
  x: number;
  y: number;
  guides: GuideLine[];
}

export interface MarqueeRect {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export type DraftStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface EditorMediaAsset {
  id: string;
  name: string;
  url: string;
  category: 'backgrounds' | 'logos' | 'icons' | 'frames' | 'decorations' | 'stickers';
  createdAt: string;
}
