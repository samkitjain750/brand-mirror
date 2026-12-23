import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

const STORE_LOGO_PALETTES = [
  { bg: '#2F7DFF', text: '#EFF6FF' },
  { bg: '#7B4DFF', text: '#F5F3FF' },
  { bg: '#059669', text: '#ECFDF5' },
  { bg: '#D97706', text: '#FFFBEB' },
  { bg: '#DC2626', text: '#FEF2F2' },
  { bg: '#0891B2', text: '#ECFEFF' },
  { bg: '#DB2777', text: '#FDF2F8' },
  { bg: '#4F46E5', text: '#EEF2FF' },
] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getStoreNameInitials(storeName: string): string {
  const cleaned = storeName.trim();
  if (!cleaned) return '?';

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    const word = words[0].replace(/[^a-zA-Z0-9]/g, '');
    return (word || cleaned).slice(0, 2).toUpperCase();
  }

  const initials = words
    .slice(0, 2)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, '').charAt(0))
    .filter(Boolean)
    .join('')
    .toUpperCase();

  return initials || cleaned.slice(0, 2).toUpperCase();
}

/** Temporary manufacturer / company logo (SVG data URL) — distinct from retailer stores and Brand Mirror app branding. */
export function generateCompanyLogoUrl(
  companyName: string,
  options?: { size?: number; variant?: number; label?: string },
): string {
  const trimmed = companyName.trim();
  const size = options?.size ?? 256;
  const label = options?.label ?? getStoreNameInitials(trimmed);
  const palette = STORE_LOGO_PALETTES[
    hashString(`${trimmed.toLowerCase()}:${options?.variant ?? 0}`) % STORE_LOGO_PALETTES.length
  ];
  const radius = Math.round(size * 0.22);
  const fontSize = Math.round(size * (label.length > 2 ? 0.28 : 0.36));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${palette.bg}"/>
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="${palette.text}" font-family="system-ui,-apple-system,BlinkMacSystemFont,sans-serif" font-size="${fontSize}" font-weight="700">${escapeXml(label)}</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function generateStoreLogoUrl(storeName: string, size = 128): string {
  const trimmed = storeName.trim();
  const initials = getStoreNameInitials(trimmed);
  const palette = STORE_LOGO_PALETTES[hashString(trimmed.toLowerCase()) % STORE_LOGO_PALETTES.length];
  const radius = Math.round(size * 0.22);
  const fontSize = Math.round(size * 0.36);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${palette.bg}"/>
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="${palette.text}" font-family="system-ui,-apple-system,BlinkMacSystemFont,sans-serif" font-size="${fontSize}" font-weight="600">${escapeXml(initials)}</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function resolveRetailerLogo(
  logo: string | null | undefined,
  storeName: string | null | undefined,
): string | null {
  const resolved = resolveAssetUrl(logo);
  if (resolved) return resolved;
  if (!storeName?.trim()) return null;
  return generateStoreLogoUrl(storeName);
}
