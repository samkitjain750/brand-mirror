import type { EditorPlaceholder, PlaceholderType } from '@/types';
import { inferLayerName } from '@/features/editor/utils/variables';

const KIND_LABELS: Record<PlaceholderType, string> = {
  TEXT: 'Text Variable',
  MFG_ADDRESS: 'Text Variable',
  RET_ADDRESS: 'Text Variable',
  MFG_LOGO: 'Image Placeholder',
  RET_LOGO: 'Image Placeholder',
  IMAGE: 'Image Placeholder',
  SHAPE: 'Shape',
};

export function getPropertyHeader(placeholder: EditorPlaceholder) {
  const title = placeholder.name?.trim() || inferLayerName(placeholder);
  const subtitle = KIND_LABELS[placeholder.type] ?? placeholder.type.replace(/_/g, ' ');
  return { title, subtitle };
}

export function isTextPlaceholder(type: PlaceholderType) {
  return type === 'TEXT' || type === 'MFG_ADDRESS' || type === 'RET_ADDRESS';
}

export function isImageLikePlaceholder(type: PlaceholderType) {
  return type === 'MFG_LOGO' || type === 'RET_LOGO' || type === 'IMAGE';
}

export function isShapePlaceholder(type: PlaceholderType) {
  return type === 'SHAPE';
}
