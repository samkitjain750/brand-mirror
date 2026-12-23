import type { EditorPlaceholder, ResolvedPreview } from '@/types';

export function resolveManufacturerLogo(
  placeholder: EditorPlaceholder,
  resolved: Partial<ResolvedPreview>,
): string | null {
  const logos = resolved.manufacturerLogos ?? [];
  const brandLogoId = placeholder.styles?.brandLogoId;

  if (brandLogoId) {
    const picked = logos.find((logo) => logo.id === brandLogoId);
    if (picked) return picked.url;
  }

  if (resolved.manufacturerLogo) return resolved.manufacturerLogo;

  const primary = logos.find((logo) => logo.isPrimary) ?? logos[0];
  return primary?.url ?? null;
}
