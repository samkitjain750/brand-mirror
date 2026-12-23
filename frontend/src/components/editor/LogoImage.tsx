import { cn } from '@/lib/utils';
import { LogoDisplay, type LogoDisplayLayout } from '@/components/primitives/LogoDisplay';
import { resolveLogoUrl } from '@/utils/resolveLogoUrl';

interface LogoImageProps {
  src?: string | null;
  alt: string;
  objectFit?: 'contain' | 'cover' | 'fill';
  className?: string;
  layout?: LogoDisplayLayout;
}

export function cssUrl(value: string) {
  return `url("${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;
}

function logoLabelFromAlt(alt: string): string {
  if (/manufacturer/i.test(alt)) return 'MFG';
  if (/retailer/i.test(alt)) return 'RET';
  return 'Logo';
}

export function LogoImage({ src, alt, objectFit = 'contain', className }: LogoImageProps) {
  const resolvedSrc = resolveLogoUrl(src);
  if (!resolvedSrc) return null;

  const isRemote = resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      crossOrigin={isRemote ? 'anonymous' : undefined}
      draggable={false}
      className={cn(
        'h-full w-full',
        objectFit === 'cover'
          ? 'object-cover'
          : objectFit === 'fill'
            ? 'object-fill'
            : 'object-contain',
        className,
      )}
    />
  );
}

/** Logo with mock fallback when URL fails (settings thumbnails, etc.). */
export function LogoImageWithFallback({
  src,
  alt,
  objectFit = 'contain',
  className,
  layout = 'intrinsic',
}: LogoImageProps) {
  return (
    <LogoDisplay
      src={src}
      label={logoLabelFromAlt(alt)}
      alt={alt}
      objectFit={objectFit}
      layout={layout}
      className={className}
    />
  );
}
