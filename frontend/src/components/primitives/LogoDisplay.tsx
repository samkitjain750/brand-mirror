import { useEffect, useState } from 'react';
import { MockLogoBox } from '@/components/primitives/MockLogoBox';
import { cn } from '@/lib/utils';
import { resolveLogoUrl } from '@/utils/resolveLogoUrl';

export type LogoDisplayLayout = 'fill' | 'intrinsic';

type LogoDisplayProps = {
  src?: string | null;
  label: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  objectFit?: 'contain' | 'cover' | 'fill';
  /** fill = square avatars; intrinsic = preserve aspect (landscape/portrait/square) */
  layout?: LogoDisplayLayout;
  crossOrigin?: boolean;
};

/** Renders a logo image when `src` is set; falls back to a dashed mock box on missing URL or load error. */
export function LogoDisplay({
  src,
  label,
  alt,
  className,
  imgClassName,
  objectFit = 'contain',
  layout = 'fill',
  crossOrigin = false,
}: LogoDisplayProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveLogoUrl(src);
  const intrinsic = layout === 'intrinsic';

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <MockLogoBox
        label={label}
        title={alt}
        className={cn(
          intrinsic && 'aspect-auto min-h-14 min-w-[3.5rem] max-h-full max-w-full',
          className,
        )}
      />
    );
  }

  const isRemote = resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');

  return (
    <img
      src={resolvedSrc}
      alt={alt ?? label}
      draggable={false}
      crossOrigin={crossOrigin && isRemote ? 'anonymous' : undefined}
      onError={() => setFailed(true)}
      className={cn(
        intrinsic
          ? 'h-auto w-auto max-h-full max-w-full object-contain'
          : [
              'h-full w-full',
              objectFit === 'cover'
                ? 'object-cover'
                : objectFit === 'fill'
                  ? 'object-fill'
                  : 'object-contain',
            ],
        imgClassName,
        className,
      )}
    />
  );
}
