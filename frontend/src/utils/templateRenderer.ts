import type { EditorPlaceholder, ResolvedPreview } from '@/types';
import { resolveVariablesInText } from '@/features/editor/utils/variables';
import { resolveRetailerLogo } from '@/utils/storeLogo';
import { resolveManufacturerLogo } from '@/utils/brandLogo';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

function resolveTextContent(text: string | undefined, resolved: ResolvedPreview): string {
  if (!text) return '';
  return text.includes('{{') ? resolveVariablesInText(text, resolved) : text;
}

export function resolvePlaceholderContent(
  placeholder: EditorPlaceholder,
  resolved: Partial<ResolvedPreview>,
  previewMode: boolean,
): { content: string; backgroundImage?: string; isLogo: boolean } {
  if (!previewMode) {
    const isLogo =
      placeholder.type === 'MFG_LOGO' ||
      placeholder.type === 'RET_LOGO' ||
      placeholder.type === 'IMAGE';
    return { content: placeholder.text ?? '', isLogo };
  }

  const fullResolved: ResolvedPreview = {
    manufacturerLogo: resolved.manufacturerLogo ?? null,
    manufacturerLogos: resolved.manufacturerLogos,
    manufacturerName: resolved.manufacturerName ?? '',
    manufacturerAddress: resolved.manufacturerAddress ?? '',
    manufacturerPhone: resolved.manufacturerPhone ?? '',
    retailerLogo: resolved.retailerLogo ?? null,
    retailerName: resolved.retailerName ?? '',
    storeName: resolved.storeName ?? '',
    retailerAddress: resolved.retailerAddress ?? '',
    retailerPhone: resolved.retailerPhone ?? '',
  };

  switch (placeholder.type) {
    case 'MFG_LOGO':
      return {
        content: '',
        backgroundImage: resolveManufacturerLogo(placeholder, resolved) || undefined,
        isLogo: true,
      };
    case 'RET_LOGO':
      return {
        content: '',
        backgroundImage: resolveRetailerLogo(resolved.retailerLogo, resolved.storeName) || undefined,
        isLogo: true,
      };
    case 'MFG_ADDRESS':
    case 'RET_ADDRESS':
    case 'TEXT':
      return {
        content: resolveTextContent(placeholder.text, fullResolved),
        isLogo: false,
      };
    case 'IMAGE':
      return {
        content: '',
        backgroundImage: resolveAssetUrl(placeholder.styles?.imageUrl) ?? undefined,
        isLogo: true,
      };
    case 'SHAPE':
      return { content: '', isLogo: false };
    default:
      return { content: placeholder.text || '', isLogo: false };
  }
}

export function getAlignClass(align?: string): string {
  switch (align) {
    case 'left':
      return 'justify-start text-left';
    case 'right':
      return 'justify-end text-right';
    default:
      return 'justify-center text-center';
  }
}
