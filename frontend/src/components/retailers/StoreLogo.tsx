import { useMemo } from 'react';
import { LogoDisplay, type LogoDisplayLayout } from '@/components/primitives/LogoDisplay';
import { cn } from '@/lib/utils';
import { getStoreNameInitials, resolveRetailerLogo } from '@/utils/storeLogo';

interface StoreLogoProps {
  storeName: string;
  logo?: string | null;
  className?: string;
  imgClassName?: string;
  alt?: string;
  /** contain preserves wide/tall logos; cover crops to fill (square avatars). */
  objectFit?: 'contain' | 'cover' | 'fill';
  /** intrinsic keeps original aspect ratio within max bounds. */
  layout?: LogoDisplayLayout;
}

export function StoreLogo({
  storeName,
  logo,
  className,
  imgClassName,
  alt,
  objectFit = 'contain',
  layout = 'intrinsic',
}: StoreLogoProps) {
  const label = useMemo(() => getStoreNameInitials(storeName), [storeName]);
  const src = useMemo(() => resolveRetailerLogo(logo, storeName), [logo, storeName]);

  return (
    <LogoDisplay
      src={src}
      label={label}
      alt={alt ?? `${storeName} logo`}
      className={cn(layout === 'fill' && 'h-full w-full', className)}
      imgClassName={imgClassName}
      objectFit={objectFit}
      layout={layout}
    />
  );
}
