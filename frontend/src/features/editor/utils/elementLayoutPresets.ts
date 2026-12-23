import type { EditorPlaceholder, PlaceholderStyles } from '@/types';

export type PlaceholderTemplate = Omit<EditorPlaceholder, 'id'>;

export interface ElementLayoutPreset {
  id: string;
  name: string;
  description: string;
  placeholders: PlaceholderTemplate[];
  builtIn?: boolean;
  createdAt?: string;
}

const LOGO_STYLES: PlaceholderStyles = { align: 'center', size: 'square' };

/** Top header name pill (center of poster). */
const TOP_NAME_STYLES: PlaceholderStyles = {
  color: '#1e293b',
  fontSize: 16,
  fontWeight: '600',
  fontStyle: 'normal',
  textDecoration: 'none',
  fontFamily: 'Inter',
  align: 'center',
};

/** Bottom footer address boxes. */
const FOOTER_ADDRESS_STYLES: PlaceholderStyles = {
  color: '#1e293b',
  fontSize: 11,
  fontWeight: 'normal',
  fontStyle: 'normal',
  textDecoration: 'none',
  fontFamily: 'Inter',
  align: 'center',
};

/** Shown in Saved Layouts sidebar — user-managed presets only. */
export const BUILTIN_ELEMENT_PRESETS: ElementLayoutPreset[] = [];

/** Starting canvas layout for new templates (not listed as a saved preset). */
const DEFAULT_NEW_TEMPLATE_PLACEHOLDERS: PlaceholderTemplate[] = [
  {
    type: 'RET_LOGO',
    x: 4,
    y: 4,
    width: 14,
    height: 14,
    text: '{{retailer_logo}}',
    name: 'Retailer Logo',
    styles: LOGO_STYLES,
  },
  {
    type: 'TEXT',
    x: 20,
    y: 4,
    width: 55,
    height: 10,
    text: '{{retailer_name}}',
    name: 'Retailer Name',
    styles: TOP_NAME_STYLES,
  },
  {
    type: 'TEXT',
    x: 20,
    y: 15,
    width: 76,
    height: 12,
    text: '{{retailer_address}}, {{retailer_phone}}',
    name: 'Retailer Address',
    styles: { ...FOOTER_ADDRESS_STYLES, align: 'left' },
  },
];

const STORAGE_PREFIX = 'mirror.elementPresets';

function roundPct(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function roundStyleNumber(value: number | string | undefined): number | string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value * 1000) / 1000;
  }
  return value;
}

function cloneStyles(styles?: PlaceholderStyles): PlaceholderStyles | undefined {
  if (!styles) return undefined;
  return {
    ...styles,
    fontSize: roundStyleNumber(styles.fontSize),
    letterSpacing: roundStyleNumber(styles.letterSpacing) as number | undefined,
    lineHeight: roundStyleNumber(styles.lineHeight),
    opacity: roundStyleNumber(styles.opacity) as number | undefined,
    minFontSize: roundStyleNumber(styles.minFontSize) as number | undefined,
    maxFontSize: roundStyleNumber(styles.maxFontSize) as number | undefined,
  };
}

/** Normalize placeholder geometry/styles for stable save + restore. */
export function sanitizePlaceholderTemplate(template: PlaceholderTemplate): PlaceholderTemplate {
  return {
    ...template,
    x: roundPct(template.x),
    y: roundPct(template.y),
    width: roundPct(Math.max(0.1, template.width)),
    height: roundPct(Math.max(0.1, template.height)),
    rotation:
      template.rotation != null && Number.isFinite(template.rotation)
        ? roundPct(template.rotation)
        : undefined,
    text: template.text ?? '',
    name: template.name ?? '',
    groupId: template.groupId,
    styles: cloneStyles(template.styles),
  };
}

export function sanitizeLayoutPreset(preset: ElementLayoutPreset): ElementLayoutPreset {
  return {
    ...preset,
    name: preset.name.trim(),
    description: preset.description?.trim() || `${preset.placeholders.length} elements`,
    placeholders: preset.placeholders.map(sanitizePlaceholderTemplate),
  };
}

export function presetsStorageKey(manufacturerId: string) {
  return `${STORAGE_PREFIX}.${manufacturerId}`;
}

export function loadCustomPresets(manufacturerId: string): ElementLayoutPreset[] {
  try {
    const raw = localStorage.getItem(presetsStorageKey(manufacturerId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ElementLayoutPreset[];
    if (!Array.isArray(parsed)) return [];
    const filtered = parsed
      .filter((preset) => !preset.builtIn)
      .map(sanitizeLayoutPreset)
      .filter((preset) => preset.name && preset.placeholders.length > 0);
    if (filtered.length !== parsed.length) {
      saveCustomPresets(manufacturerId, filtered);
    }
    return filtered;
  } catch {
    return [];
  }
}

export function saveCustomPresets(manufacturerId: string, presets: ElementLayoutPreset[]) {
  const sanitized = presets.map(sanitizeLayoutPreset);
  localStorage.setItem(presetsStorageKey(manufacturerId), JSON.stringify(sanitized));
}

export function upsertCustomPreset(
  manufacturerId: string,
  preset: ElementLayoutPreset,
): { presets: ElementLayoutPreset[]; updated: boolean } {
  const sanitized = sanitizeLayoutPreset(preset);
  const existing = loadCustomPresets(manufacturerId);
  const nameKey = sanitized.name.toLowerCase();
  const idx = existing.findIndex((p) => p.name.trim().toLowerCase() === nameKey);
  const updated = idx >= 0;
  const next =
    idx >= 0
      ? existing.map((p, i) =>
          i === idx
            ? {
                ...sanitized,
                id: p.id,
                createdAt: p.createdAt ?? sanitized.createdAt,
              }
            : p,
        )
      : [...existing, sanitized];
  saveCustomPresets(manufacturerId, next);
  return { presets: next, updated };
}

export function renameCustomPreset(
  manufacturerId: string,
  id: string,
  newName: string,
): { presets: ElementLayoutPreset[]; ok: boolean; error?: string } {
  const trimmed = newName.trim();
  const existing = loadCustomPresets(manufacturerId);
  if (!trimmed) {
    return { presets: existing, ok: false, error: 'Enter a layout name' };
  }
  const idx = existing.findIndex((p) => p.id === id);
  if (idx < 0) {
    return { presets: existing, ok: false, error: 'Layout not found' };
  }
  const duplicate = existing.some(
    (p) => p.id !== id && p.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) {
    return { presets: existing, ok: false, error: 'A layout with that name already exists' };
  }
  const next = existing.map((p, i) => (i === idx ? { ...p, name: trimmed } : p));
  saveCustomPresets(manufacturerId, next);
  return { presets: next, ok: true };
}

export function placeholdersToTemplates(placeholders: EditorPlaceholder[]): PlaceholderTemplate[] {
  return placeholders.map(({ id: _id, ...rest }) =>
    sanitizePlaceholderTemplate(JSON.parse(JSON.stringify(rest)) as PlaceholderTemplate),
  );
}

export function templatesToPlaceholders(templates: PlaceholderTemplate[]): EditorPlaceholder[] {
  return templates.map((template) => ({
    ...sanitizePlaceholderTemplate(JSON.parse(JSON.stringify(template))),
    id: `ph-${crypto.randomUUID().slice(0, 8)}`,
  }));
}

export function presetElementSummary(preset: ElementLayoutPreset): string {
  const labels = preset.placeholders.map((p) => p.name || p.type.replace(/_/g, ' '));
  return labels.join(', ');
}

/** Compare layout geometry (ignores placeholder ids). */
export function layoutPresetsEquivalent(a: PlaceholderTemplate[], b: PlaceholderTemplate[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return (
      item.type === other.type &&
      item.x === other.x &&
      item.y === other.y &&
      item.width === other.width &&
      item.height === other.height &&
      (item.text ?? '') === (other.text ?? '') &&
      (item.name ?? '') === (other.name ?? '') &&
      (item.rotation ?? 0) === (other.rotation ?? 0) &&
      JSON.stringify(item.styles ?? {}) === JSON.stringify(other.styles ?? {})
    );
  });
}

export function createDefaultEditorPlaceholders(): EditorPlaceholder[] {
  return templatesToPlaceholders(DEFAULT_NEW_TEMPLATE_PLACEHOLDERS);
}
