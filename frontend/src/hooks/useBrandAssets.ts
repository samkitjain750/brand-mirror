import { useQuery } from '@tanstack/react-query';
import { formatFullAddress } from '@/lib/address';
import { profileApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import type { BrandLogo, ResolvedPreview } from '@/types';
import { resolveLogoUrl } from '@/utils/resolveLogoUrl';
import { resolveRetailerLogo } from '@/utils/storeLogo';

/** Latest manufacturer / retailer brand assets (logo, address) for templates and previews. */
export function useBrandAssets(): Partial<ResolvedPreview> {
  const user = useAuthStore((s) => s.user);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id, user?.role],
    queryFn: async () => (await profileApi.get()).data.data,
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const manufacturer = profile?.manufacturer ?? user?.manufacturer;
  const retailer = profile?.retailer ?? user?.retailer;
  const manufacturerLogos: BrandLogo[] = manufacturer?.logos ?? [];

  const primaryLogoUrl =
    manufacturerLogos.find((l) => l.isPrimary)?.url ??
    manufacturerLogos[0]?.url ??
    manufacturer?.logo ??
    null;

  return {
    manufacturerLogo: resolveLogoUrl(primaryLogoUrl),
    manufacturerLogos: manufacturerLogos.map((l) => ({
      ...l,
      url: resolveLogoUrl(l.url) ?? l.url,
    })),
    manufacturerName: manufacturer?.companyName ?? '',
    manufacturerAddress: formatFullAddress(manufacturer),
    manufacturerPhone: manufacturer?.phone ?? '',
    retailerLogo: resolveRetailerLogo(retailer?.logo, retailer?.storeName),
    storeName: retailer?.storeName ?? '',
    retailerName: retailer?.retailerName?.trim() || retailer?.storeName || '',
    retailerAddress: formatFullAddress(retailer),
    retailerPhone: retailer?.phone ?? '',
  };
}
