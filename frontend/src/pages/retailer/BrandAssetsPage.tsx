import { useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Sparkles, Clock, LayoutGrid } from 'lucide-react';
import { profileApi, templatesApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { RetailerTemplatesEmpty } from '@/components/retailer/RetailerTemplatesEmpty';
import { TemplateMarketplaceCard } from '@/components/retailer/TemplateMarketplaceCard';
import { useRetailerTemplateActions } from '@/hooks/useRetailerTemplateActions';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { SearchInput } from '@/components/primitives/Input';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/primitives/Skeleton';
import { SkeletonStatCards, SkeletonTemplateCards } from '@/components/primitives/SkeletonLayouts';
import {
  TEMPLATE_CATEGORY_CHIPS,
  enrichTemplatesForMarketplace,
  filterMarketplaceTemplates,
  type TemplateCategoryFilter,
} from '@/lib/templateMarketplace';
import { countTemplatesNewThisWeek } from '@/lib/retailerDashboard';

function SummaryStat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Sparkles;
}) {
  return (
    <Surface padding="sm" className="border-white/[0.06] sm:p-4">
      <div className="flex items-center justify-between gap-1.5 sm:items-start sm:gap-2">
        <div className="min-w-0">
          <p className="text-[10px] leading-tight text-muted-foreground sm:text-xs">{label}</p>
          <p className="mt-0.5 truncate text-lg font-semibold tabular-nums sm:mt-1 sm:text-xl">{value}</p>
          {hint && (
            <p className="mt-0.5 hidden truncate text-[11px] text-muted-foreground sm:block">{hint}</p>
          )}
        </div>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary sm:h-9 sm:w-9 sm:rounded-lg">
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </div>
      </div>
    </Surface>
  );
}

function MarketplaceSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export default function RetailerTemplatesPage() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<TemplateCategoryFilter>('all');
  const {
    handlePreview,
    handleDownload,
    handleShare,
    isDownloading,
    isSharing,
    overlays,
  } = useRetailerTemplateActions();

  const { data: templates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ['templates', 'retailer', user?.id],
    queryFn: async () => (await templatesApi.getAll()).data.data,
    enabled: user?.role === 'RETAILER',
  });

  const { data: dashboardStats } = useQuery({
    queryKey: ['dashboard', 'retailer', user?.id],
    queryFn: async () => (await profileApi.getDashboard()).data.data,
    enabled: user?.role === 'RETAILER',
  });

  const marketplace = useMemo(() => enrichTemplatesForMarketplace(templates), [templates]);

  const cardActions = (id: string) => ({
    onPreview: () => handlePreview(id),
    onDownload: () => handleDownload(id),
    onShare: () => handleShare(id),
    downloading: isDownloading(id),
    sharing: isSharing(id),
  });

  const filtered = useMemo(
    () => filterMarketplaceTemplates(marketplace, search, category),
    [marketplace, search, category],
  );

  const featured = useMemo(() => {
    const pool = category === 'all' ? marketplace : filtered;
    return [...pool]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((_, i) => i % 5 === 0 || i < 2)
      .slice(0, 6);
  }, [marketplace, filtered, category]);

  const featuredIds = useMemo(() => new Set(featured.map((t) => t.id)), [featured]);

  const recentlyAdded = useMemo(
    () =>
      [...filtered]
        .filter((t) => !featuredIds.has(t.id))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8),
    [filtered, featuredIds],
  );

  const recommended = useMemo(() => {
    const recentIds = new Set(recentlyAdded.map((t) => t.id));
    return [...filtered]
      .filter((t) => !featuredIds.has(t.id) && !recentIds.has(t.id))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);
  }, [filtered, featuredIds, recentlyAdded]);

  const availableCount = dashboardStats?.availableTemplates ?? marketplace.length;
  const newThisWeek =
    dashboardStats?.newTemplatesThisWeek ?? countTemplatesNewThisWeek(templates);
  const categoryCount = useMemo(
    () => new Set(marketplace.map((t) => t.category)).size,
    [marketplace],
  );

  if (templatesLoading) {
    return (
      <div className="space-y-5 pb-8 sm:space-y-8 sm:pb-10">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <SkeletonStatCards count={3} columnsClassName="grid-cols-3" />
        <SkeletonTemplateCards count={6} />
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader />
        <RetailerTemplatesEmpty manufacturerName={user?.retailer?.manufacturer?.companyName} />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8 sm:space-y-8 sm:pb-10">
      <FadeIn>
        <PageHeader />
      </FadeIn>

      <FadeIn delay={0.02}>
        <div className="relative w-full max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates…"
            className="h-10 pl-10 sm:h-11"
          />
        </div>
      </FadeIn>

      <FadeIn delay={0.03}>
        <div className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {TEMPLATE_CATEGORY_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setCategory(chip.id)}
              className={cn(
                'shrink-0 snap-start rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors sm:px-4 sm:py-2 sm:text-sm',
                category === chip.id
                  ? 'border-primary/40 bg-primary/15 text-primary'
                  : 'border-border/60 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.04}>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <SummaryStat label="Templates available" value={String(availableCount)} icon={Sparkles} />
          <SummaryStat label="New this week" value={String(newThisWeek)} icon={Clock} />
          <SummaryStat
            label="Categories"
            value={String(categoryCount)}
            hint="Festival, offers, arrivals & more"
            icon={LayoutGrid}
          />
        </div>
      </FadeIn>

      {filtered.length === 0 ? (
        <Surface padding="lg" className="text-center">
          <p className="text-muted-foreground">No templates match your search or filter.</p>
        </Surface>
      ) : (
        <>
          {featured.length > 0 && (
            <FadeIn delay={0.05}>
              <MarketplaceSection title="Featured" subtitle="Hand-picked creatives ready for your store">
                <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {featured.map((t) => (
                    <TemplateMarketplaceCard key={t.id} template={t} compact {...cardActions(t.id)} />
                  ))}
                </div>
              </MarketplaceSection>
            </FadeIn>
          )}

          {recentlyAdded.length > 0 && (
            <FadeIn delay={0.06}>
              <MarketplaceSection title="Recently added" subtitle="Fresh designs from your manufacturer">
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {recentlyAdded.map((t) => (
                    <TemplateMarketplaceCard key={t.id} template={t} {...cardActions(t.id)} />
                  ))}
                </div>
              </MarketplaceSection>
            </FadeIn>
          )}

          {recommended.length > 0 && (
            <FadeIn delay={0.07}>
              <MarketplaceSection title="Recommended" subtitle="More designs worth a look">
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {recommended.map((t) => (
                    <TemplateMarketplaceCard key={t.id} template={t} {...cardActions(t.id)} />
                  ))}
                </div>
              </MarketplaceSection>
            </FadeIn>
          )}
        </>
      )}

      {overlays}
    </div>
  );
}

function PageHeader() {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl">Templates</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground md:text-base">
        <span className="sm:hidden">Preview, download, or share co-branded creatives.</span>
        <span className="hidden sm:inline">
          Discover co-branded creatives, preview with your store details, then download or share in one
          click.
        </span>
      </p>
    </div>
  );
}
