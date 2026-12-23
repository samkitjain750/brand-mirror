/**
 * Brand Mirror logo assets (source of truth: backend/uploads/Brand Logo/).
 * Public copies in /public/brand/ — run `npm run sync:brand` after updating uploads.
 * Backend also serves /uploads/Brand Logo/ when the API is running.
 */
const encodeUploadPath = (segment: string) => encodeURIComponent(segment);

const UPLOADS_BRAND_DIR = `/uploads/${encodeUploadPath('Brand Logo')}`;

export const brandAssets = {
  /** Icon only — sidebar collapsed, empty states */
  icon: '/brand/icon.webp',
  /** Brand Mirror Logo.webp — favicon & app icon */
  favicon: '/brand/favicon.webp',
  /** Icon + brand name — login hero, marketing lockups */
  logoWithName: '/brand/logo.webp',
  /** Full lockup for dark backgrounds — sidebar expanded header */
  logoWhite: '/brand/logo-white.webp',
  /** Brand name wordmark only */
  nameOnly: '/brand/name.webp',
  /** Same files via backend static uploads (when API server is running) */
  uploads: {
    icon: `${UPLOADS_BRAND_DIR}/${encodeUploadPath('Brand Mirror.webp')}`,
    logoWithName: `${UPLOADS_BRAND_DIR}/${encodeUploadPath('Brand Mirror Logo.webp')}`,
    logoWhite: `${UPLOADS_BRAND_DIR}/${encodeUploadPath('Brand Mirror Logo white.webp')}`,
    nameOnly: `${UPLOADS_BRAND_DIR}/${encodeUploadPath('Brand Mirror Name.webp')}`,
  },
} as const;

export type BrandLogoVariant = 'icon' | 'logoWithName' | 'logoWhite' | 'nameOnly';

export function getBrandAssetSrc(variant: BrandLogoVariant): string {
  return brandAssets[variant];
}
