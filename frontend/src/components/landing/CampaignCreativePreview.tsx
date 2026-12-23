import { cn } from '@/lib/utils';

export type CampaignCreativeVariant = 'diwali' | 'opening' | 'wedding' | 'arrivals';

export function campaignVariantFromLabel(label: string): CampaignCreativeVariant {
  const n = label.toLowerCase();
  if (n.includes('opening')) return 'opening';
  if (n.includes('wedding')) return 'wedding';
  if (n.includes('arrival')) return 'arrivals';
  return 'diwali';
}

const VARIANTS: Record<
  CampaignCreativeVariant,
  {
    title: string;
    subtitle: string;
    tagline: string;
    gradient: string;
    accent: string;
  }
> = {
  diwali: {
    title: 'DIWALI',
    subtitle: 'GRAND SALE',
    tagline: 'Up to 40% Off · Co-branded',
    gradient: 'from-[#1a0a2e] via-[#4c1d95]/80 to-[#b45309]/40',
    accent: 'bg-amber-400/35',
  },
  opening: {
    title: 'GRAND',
    subtitle: 'OPENING',
    tagline: 'Visit us today',
    gradient: 'from-[#071225] via-[#1e3a8a]/70 to-[#7B4DFF]/50',
    accent: 'bg-[#2F7DFF]/30',
  },
  wedding: {
    title: 'Wedding',
    subtitle: 'Collection',
    tagline: 'Elegant new styles',
    gradient: 'from-[#1e1033] via-[#831843]/50 to-[#7B4DFF]/40',
    accent: 'bg-pink-400/25',
  },
  arrivals: {
    title: 'NEW',
    subtitle: 'ARRIVALS',
    tagline: 'Fresh styles in store',
    gradient: 'from-[#0B1730] via-[#0e749e]/40 to-[#2F7DFF]/35',
    accent: 'bg-cyan-400/25',
  },
};

export function CampaignCreativePreview({
  variant = 'diwali',
  className,
  compact,
}: {
  variant?: CampaignCreativeVariant;
  className?: string;
  compact?: boolean;
}) {
  const v = VARIANTS[variant];

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden bg-gradient-to-br',
        v.gradient,
        className,
      )}
      role="img"
      aria-label={`${v.title} ${v.subtitle} campaign preview`}
    >
      <div
        className={cn('absolute left-1/2 top-[32%] h-32 w-32 -translate-x-1/2 rounded-full blur-md', v.accent)}
        aria-hidden
      />
      <div className="absolute left-[18%] top-[22%] h-12 w-12 rounded-full bg-amber-400/40 blur-sm" aria-hidden />
      <div className="absolute right-[20%] top-[26%] h-9 w-9 rounded-full bg-amber-300/30 blur-sm" aria-hidden />

      <div
        className={cn(
          'absolute inset-0 flex flex-col items-center justify-center px-4 text-center',
          compact ? 'pt-2' : 'pt-4',
        )}
      >
        <p
          className={cn(
            'font-bold tracking-tight text-white',
            compact ? 'text-xl' : 'text-3xl sm:text-4xl',
          )}
        >
          {v.title}
        </p>
        <p
          className={cn(
            'font-semibold text-amber-300',
            compact ? 'mt-0.5 text-base' : 'mt-1 text-2xl sm:text-3xl',
          )}
        >
          {v.subtitle}
        </p>
        {!compact && (
          <p className="mt-4 text-sm text-white/85">{v.tagline}</p>
        )}
      </div>

      {!compact && (
        <div className="absolute bottom-6 left-6 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-[11px] font-medium text-white/90 backdrop-blur-sm">
          Store logo
        </div>
      )}
    </div>
  );
}

/** Optional image with CSS fallback when asset fails to load (e.g. stale deploy). */
export function CampaignCreativeImage({
  variant = 'diwali',
  src,
  alt,
  className,
}: {
  variant?: CampaignCreativeVariant;
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-[#0B1730]', className)}>
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <CampaignCreativePreview variant={variant} className="absolute inset-0" />
    </div>
  );
}
