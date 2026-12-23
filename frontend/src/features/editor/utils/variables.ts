import type { ResolvedPreview } from '@/types';
import type { EditorPlaceholder, PlaceholderType } from '@/types';

const VARIABLE_MAP: Record<string, (r: ResolvedPreview) => string> = {
  '{{manufacturer_name}}': (r) => r.manufacturerName,
  '{{manufacturer_logo}}': () => '',
  '{{manufacturer_address}}': (r) => r.manufacturerAddress,
  '{{manufacturer_phone}}': (r) => r.manufacturerPhone,
  '{{retailer_name}}': (r) => r.retailerName || r.storeName,
  '{{store_name}}': (r) => r.storeName,
  '{{retailer_logo}}': () => '',
  '{{retailer_address}}': (r) => r.retailerAddress,
  '{{retailer_phone}}': (r) => r.retailerPhone,
  '{{current_date}}': () => new Date().toLocaleDateString(),
};

export function resolveVariablesInText(text: string, resolved: ResolvedPreview): string {
  let out = text;
  for (const [key, fn] of Object.entries(VARIABLE_MAP)) {
    out = out.split(key).join(fn(resolved));
  }
  return out;
}

const DEFAULT_TEXT_STYLES = {
  color: '#000000',
  fontSize: 12,
  fontWeight: 'normal' as const,
  fontStyle: 'normal' as const,
  textDecoration: 'none' as const,
  fontFamily: 'Inter',
};

function typeForVariable(key: string): PlaceholderType {
  if (key === '{{manufacturer_logo}}') return 'MFG_LOGO';
  if (key === '{{retailer_logo}}') return 'RET_LOGO';
  if (key === '{{manufacturer_address}}') return 'MFG_ADDRESS';
  if (key === '{{retailer_address}}') return 'RET_ADDRESS';
  return 'TEXT';
}

/** Create a new canvas layer pre-filled with a variable token. */
export function createPlaceholderForVariable(
  key: string,
  label: string,
  layerIndex: number,
): EditorPlaceholder {
  const type = typeForVariable(key);
  const offset = (layerIndex % 6) * 4;
  const isLogo = type === 'MFG_LOGO' || type === 'RET_LOGO';

  return {
    id: `ph-${crypto.randomUUID().slice(0, 8)}`,
    type,
    x: 8 + offset,
    y: 8 + offset,
    width: isLogo ? 15 : 38,
    height: isLogo ? 15 : 8,
    text: key,
    name: label,
    styles: isLogo
      ? { align: 'center' as const, size: 'square' as const }
      : { ...DEFAULT_TEXT_STYLES },
  };
}

export type VariableCategory = 'manufacturer' | 'retailer' | 'system';
export type VariableKind = 'text' | 'logo' | 'address' | 'phone' | 'date';

export interface VariableDefinition {
  key: string;
  label: string;
  shortLabel: string;
  category: VariableCategory;
  kind: VariableKind;
}

export const VARIABLE_DEFINITIONS: VariableDefinition[] = [
  { key: '{{manufacturer_name}}', label: 'Manufacturer Name', shortLabel: 'Name', category: 'manufacturer', kind: 'text' },
  { key: '{{manufacturer_logo}}', label: 'Manufacturer Logo', shortLabel: 'Logo', category: 'manufacturer', kind: 'logo' },
  { key: '{{manufacturer_address}}', label: 'Manufacturer Address', shortLabel: 'Address', category: 'manufacturer', kind: 'address' },
  { key: '{{manufacturer_phone}}', label: 'Manufacturer Phone', shortLabel: 'Phone', category: 'manufacturer', kind: 'phone' },
  { key: '{{store_name}}', label: 'Store Name', shortLabel: 'Store', category: 'retailer', kind: 'text' },
  { key: '{{retailer_name}}', label: 'Retailer Name', shortLabel: 'Retailer', category: 'retailer', kind: 'text' },
  { key: '{{retailer_logo}}', label: 'Retailer Logo', shortLabel: 'Logo', category: 'retailer', kind: 'logo' },
  { key: '{{retailer_address}}', label: 'Retailer Address', shortLabel: 'Address', category: 'retailer', kind: 'address' },
  { key: '{{retailer_phone}}', label: 'Retailer Phone', shortLabel: 'Phone', category: 'retailer', kind: 'phone' },
  { key: '{{current_date}}', label: 'Current Date', shortLabel: 'Current Date', category: 'system', kind: 'date' },
];

export const VARIABLES_BY_CATEGORY: Record<VariableCategory, VariableDefinition[]> = {
  manufacturer: VARIABLE_DEFINITIONS.filter((v) => v.category === 'manufacturer'),
  retailer: VARIABLE_DEFINITIONS.filter((v) => v.category === 'retailer'),
  system: VARIABLE_DEFINITIONS.filter((v) => v.category === 'system'),
};

export function getVariableDefinition(key: string): VariableDefinition | undefined {
  return VARIABLE_DEFINITIONS.find((v) => v.key === key);
}

/** Ready-made text patterns mixing variables with punctuation and spacing. */
export interface TextContentTemplate {
  id: string;
  label: string;
  description: string;
  content: string;
}

export const TEXT_CONTENT_TEMPLATES: TextContentTemplate[] = [
  {
    id: 'ret-name-quoted',
    label: 'Quoted name',
    description: '"{{retailer_name}}"',
    content: '"{{retailer_name}}"',
  },
  {
    id: 'ret-address-phone',
    label: 'Address + phone',
    description: '{{retailer_address}}, {{retailer_phone}}',
    content: '{{retailer_address}}, {{retailer_phone}}',
  },
  {
    id: 'ret-name-address',
    label: 'Name + address',
    description: '{{retailer_name}} — {{retailer_address}}',
    content: '{{retailer_name}} — {{retailer_address}}',
  },
  {
    id: 'mfg-name-quoted',
    label: 'Quoted mfg name',
    description: '"{{manufacturer_name}}"',
    content: '"{{manufacturer_name}}"',
  },
  {
    id: 'mfg-address-phone',
    label: 'Mfg address + phone',
    description: '{{manufacturer_address}}, {{manufacturer_phone}}',
    content: '{{manufacturer_address}}, {{manufacturer_phone}}',
  },
];

export function insertTextAtSelection(
  current: string,
  insertion: string,
  selectionStart: number,
  selectionEnd: number,
): { next: string; cursor: number } {
  const next = current.slice(0, selectionStart) + insertion + current.slice(selectionEnd);
  return { next, cursor: selectionStart + insertion.length };
}

const PLACEHOLDER_TYPE_LABELS: Record<PlaceholderType, string> = {
  MFG_LOGO: 'Manufacturer Logo',
  RET_LOGO: 'Retailer Logo',
  MFG_ADDRESS: 'Manufacturer Address',
  RET_ADDRESS: 'Retailer Address',
  TEXT: 'Text',
  IMAGE: 'Image',
  SHAPE: 'Shape',
};

const PLACEHOLDER_ID_LABELS: Record<string, string> = {
  'mfg-logo': 'Manufacturer Logo',
  'ret-logo': 'Retailer Logo',
  'ret-name': 'Retailer Name',
  'ret-addr': 'Retailer Address',
  'ret-phone': 'Retailer Phone',
};

/** Default layer name when none is set — from variables in content, id, or type. */
export function inferLayerName(placeholder: EditorPlaceholder): string {
  if (placeholder.name?.trim()) return placeholder.name.trim();

  if (placeholder.text) {
    for (const def of VARIABLE_DEFINITIONS) {
      if (placeholder.text.includes(def.key)) return def.label;
    }
  }

  if (placeholder.id && PLACEHOLDER_ID_LABELS[placeholder.id]) {
    return PLACEHOLDER_ID_LABELS[placeholder.id];
  }

  return PLACEHOLDER_TYPE_LABELS[placeholder.type];
}

/** Variable token for a layer name label, e.g. "Retailer Name" → "{{retailer_name}}". */
export function getVariableKeyForLabel(label: string): string | undefined {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return undefined;
  return VARIABLE_DEFINITIONS.find((v) => v.label.toLowerCase() === normalized)?.key;
}

/** Fill empty content from layer name when it matches a known variable. */
export function contentForLayerName(name: string, currentText?: string): string | undefined {
  if (currentText?.trim()) return undefined;
  return getVariableKeyForLabel(name);
}
