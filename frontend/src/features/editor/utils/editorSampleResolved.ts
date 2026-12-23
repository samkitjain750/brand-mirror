import type { ResolvedPreview } from '@/types';

/** Placeholder labels shown on the editor canvas when real data is not available yet. */
const SAMPLE_DEFAULTS: ResolvedPreview = {
  manufacturerLogo: null,
  manufacturerName: 'Manufacturer Name',
  manufacturerAddress: 'Manufacturer Address',
  manufacturerPhone: 'Manufacturer Phone',
  retailerLogo: null,
  retailerName: 'Retailer Name',
  storeName: 'Store Name',
  retailerAddress: 'Retailer Address',
  retailerPhone: 'Retailer Phone',
};

function withSampleFallback(value: string | undefined, fallback: string): string {
  return value?.trim() ? value.trim() : fallback;
}

export function editorSampleResolved(resolved?: Partial<ResolvedPreview>): ResolvedPreview {
  return {
    manufacturerLogo: resolved?.manufacturerLogo ?? SAMPLE_DEFAULTS.manufacturerLogo,
    manufacturerLogos: resolved?.manufacturerLogos,
    manufacturerName: withSampleFallback(resolved?.manufacturerName, SAMPLE_DEFAULTS.manufacturerName),
    manufacturerAddress: withSampleFallback(
      resolved?.manufacturerAddress,
      SAMPLE_DEFAULTS.manufacturerAddress,
    ),
    manufacturerPhone: withSampleFallback(
      resolved?.manufacturerPhone,
      SAMPLE_DEFAULTS.manufacturerPhone,
    ),
    retailerLogo: resolved?.retailerLogo ?? SAMPLE_DEFAULTS.retailerLogo,
    retailerName: withSampleFallback(resolved?.retailerName, SAMPLE_DEFAULTS.retailerName),
    storeName: withSampleFallback(resolved?.storeName, SAMPLE_DEFAULTS.storeName),
    retailerAddress: withSampleFallback(resolved?.retailerAddress, SAMPLE_DEFAULTS.retailerAddress),
    retailerPhone: withSampleFallback(resolved?.retailerPhone, SAMPLE_DEFAULTS.retailerPhone),
  };
}
