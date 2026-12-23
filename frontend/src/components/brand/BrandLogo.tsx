import { cn } from '@/lib/utils';
import { MockLogoBox } from '@/components/primitives/MockLogoBox';
import { getBrandAssetSrc, type BrandLogoVariant } from '@/design-system/brandAssets';
import {
  getBrandLogoPlaceholderSlot,
  type BrandLogoSlotKey,
  LOGO_PLACEHOLDER_SLOTS,
} from '@/design-system/logoPlaceholders';

type BrandLogoProps = {
  variant?: BrandLogoVariant;
  /** Override which documented placeholder slot to use */
  slotKey?: BrandLogoSlotKey;
  className?: string;
  glow?: boolean;
  blendOnDark?: boolean;
  alt?: string;
};

export function BrandLogo({
  variant = 'icon',
  slotKey,
  className,
  glow = false,
  blendOnDark = false,
  alt,
}: BrandLogoProps) {
  const slot = slotKey ? LOGO_PLACEHOLDER_SLOTS[slotKey] : getBrandLogoPlaceholderSlot(variant);

  const authHeroSlot = slotKey === 'loginHero' || slotKey === 'forgotPasswordHero';

  const imageAsset: BrandLogoVariant | null =
    slotKey === 'emptyStateIcon'
      ? 'logoWithName'
      : variant === 'logoWhite' && !slotKey
        ? 'logoWhite'
        : authHeroSlot
          ? 'logoWhite'
          : variant === 'logoWithName' && slotKey === 'sidebarCollapsed'
            ? 'logoWithName'
            : null;

  if (imageAsset) {
    return (
      <img
        src={getBrandAssetSrc(imageAsset)}
        alt={alt ?? 'Brand Mirror'}
        draggable={false}
        className={cn(
          'object-contain',
          authHeroSlot || slotKey === 'emptyStateIcon'
            ? 'mx-auto h-auto w-auto max-w-full'
            : slotKey === 'sidebarCollapsed'
              ? 'object-center'
              : 'object-left',
          slot.className,
          blendOnDark && 'mix-blend-screen',
          glow && 'glow-brand',
          className,
        )}
      />
    );
  }

  return (
    <MockLogoBox
      label={slot.label}
      title={alt ?? 'Brand Mirror logo placeholder'}
      className={cn(
        slot.className,
        blendOnDark && 'border-muted-foreground/30 bg-muted/30',
        glow && 'ring-2 ring-primary/20',
        className,
      )}
    />
  );
}
