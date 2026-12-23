import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Layers, Sparkles, LayoutGrid } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { profileApi, templatesApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { DashboardBrandAssetsCard } from '@/components/retailer/DashboardBrandAssetsCard';
import { DashboardFeaturedCard } from '@/components/retailer/DashboardFeaturedCard';
import { DashboardTodaysTemplateCard } from '@/components/retailer/DashboardTodaysTemplateCard';
import { DashboardRecentActivityCard } from '@/components/retailer/DashboardRecentActivityCard';
import { useRetailerTemplateActions } from '@/hooks/useRetailerTemplateActions';
import { RetailerTemplatesEmpty } from '@/components/retailer/RetailerTemplatesEmpty';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { Skeleton } from '@/components/primitives/Skeleton';
import { SkeletonFeaturedCarousel } from '@/components/primitives/SkeletonLayouts';
import { hasAnyAddress } from '@/lib/address';
import {
  buildActivityFeed,
  buildBrandChecklist,
  countTemplatesNewThisWeek,
  getTimeGreeting,
  profileLastUpdatedIso,
} from '@/lib/retailerDashboard';
import {
  enrichTemplatesForMarketplace,
  isTemplateNew,
  pickTrendingTemplateIds,
  pickTodaysTemplate,
  resolveDashboardBadges,
} from '@/lib/templateMarketplace';
import { resolveRetailerLogo } from '@/utils/storeLogo';

function SummaryMetric({
  label,
  mobileLabel,
  value,
  icon: Icon,
  loading = false,
}: {
  label: string;
  mobileLabel?: string;
  value: string;
  icon: typeof Layers;
  loading?: boolean;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-border/50 bg-background/60 px-2 py-2.5 sm:min-h-[5.25rem] sm:px-3 sm:py-3">
      <div className="relative min-h-0 flex-1 sm:min-h-[2.25rem]">
        <p className="pr-4 text-[10px] font-medium leading-tight text-muted-foreground sm:pr-5 sm:text-[11px] sm:leading-snug">
          <span className="sm:hidden">{mobileLabel ?? label}</span>
          <span className="hidden sm:inline">{label}</span>
        </p>
        <Icon
          className="absolute right-0 top-0 h-3 w-3 shrink-0 text-primary/80 sm:h-3.5 sm:w-3.5"
          aria-hidden
        />
      </div>
      {loading ? (
        <Skeleton className="mt-1 h-6 w-8 sm:h-7 sm:w-10" />
      ) : (
        <p className="mt-1 text-lg font-semibold tabular-nums leading-none tracking-tight sm:mt-0 sm:text-xl">
          {value}
        </p>
      )}
    </div>
  );
}

export default function RetailerDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const {
    handlePreview,
    handleDownload,
    handleShare,
    isDownloading,
    isSharing,
    overlays,
  } = useRetailerTemplateActions();
  const storeName = user?.retailer?.storeName?.trim() || 'your store';
  const manufacturerName = user?.retailer?.manufacturer?.companyName;

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard', 'retailer', user?.id],
    queryFn: async () => (await profileApi.getDashboard()).data.data,
    enabled: user?.role === 'RETAILER',
  });

  const { data: templates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ['templates', 'retailer', user?.id],
    queryFn: async () => (await templatesApi.getAll()).data.data,
    enabled: user?.role === 'RETAILER',
    staleTime: 30_000,
  });

  const marketplace = useMemo(() => enrichTemplatesForMarketplace(templates), [templates]);
  const retailer = user?.retailer;

  const availableCount = stats?.availableTemplates ?? marketplace.length;
  const newCount = stats?.newTemplatesThisWeek ?? countTemplatesNewThisWeek(templates);
  const activityFeed = useMemo(() => buildActivityFeed(templates), [templates]);
  const categoryCount = useMemo(
    () => new Set(marketplace.map((t) => t.category)).size,
    [marketplace],
  );

  const trendingIds = useMemo(() => pickTrendingTemplateIds(templates, 2), [templates]);

  const todaysTemplate = useMemo(() => {
    const picked = pickTodaysTemplate(templates);
    if (!picked) return null;
    const enriched = marketplace.find((t) => t.id === picked.id);
    if (!enriched) return null;
    return {
      template: enriched,
      badges: resolveDashboardBadges(enriched, {
        isNew: isTemplateNew(enriched),
        isTrending: trendingIds.has(enriched.id),
      }),
    };
  }, [templates, marketplace, trendingIds]);

  const featured = useMemo(() => {
    const sorted = [...marketplace].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    const excludeId = todaysTemplate?.template.id;
    const pool = excludeId ? sorted.filter((t) => t.id !== excludeId) : sorted;
    return pool.slice(0, 6).map((t) => ({
      template: t,
      badges: resolveDashboardBadges(t, {
        isNew: isTemplateNew(t),
        isTrending: trendingIds.has(t.id),
      }),
    }));
  }, [marketplace, todaysTemplate?.template.id, trendingIds]);

  const brandChecks = [
    { ok: Boolean(retailer?.logo || resolveRetailerLogo(null, retailer?.storeName)), label: 'Logo' },
    { ok: Boolean(retailer?.storeName?.trim()), label: 'Store name' },
    { ok: hasAnyAddress(retailer), label: 'Address' },
    { ok: Boolean(retailer?.phone?.trim()), label: 'Phone' },
  ];
  const brandComplete = brandChecks.filter((c) => c.ok).length;
  const brandItems = buildBrandChecklist(brandChecks);
  const logoUrl = resolveRetailerLogo(retailer?.logo ?? null, retailer?.storeName);
  const brandLastUpdated = profileLastUpdatedIso(
    retailer ?? undefined,
    stats?.lastActivityAt ?? retailer?.lastActivityAt,
  );

  const cardActions = (id: string) => ({
    onPreview: () => handlePreview(id),
    onDownload: () => handleDownload(id),
    onShare: () => handleShare(id),
    downloading: isDownloading(id),
    sharing: isSharing(id),
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn>
        <Surface
          padding="none"
          className="border-primary/15 bg-gradient-to-br from-primary/[0.08] via-surface-elevated to-transparent p-4 sm:p-6 lg:p-8"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-primary sm:text-xs">
                Your workspace
              </p>
              <h1 className="mt-1 text-xl font-semibold leading-tight tracking-tight sm:text-2xl md:text-3xl">
                {getTimeGreeting()},{' '}
                <span className="text-gradient">{storeName}</span>
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Pick a template, preview with your branding, then download or share.
              </p>
              <Button className="mt-3 w-full sm:mt-4 sm:w-auto" size="sm" onClick={() => navigate('/retailer/templates')}>
                Browse templates <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid w-full grid-cols-3 items-stretch gap-1.5 sm:gap-2 lg:max-w-md lg:shrink-0 lg:gap-3">
              <SummaryMetric
                label="Templates available"
                mobileLabel="Available"
                value={String(availableCount)}
                icon={Layers}
                loading={statsLoading}
              />
              <SummaryMetric
                label="New templates"
                mobileLabel="New"
                value={String(newCount)}
                icon={Sparkles}
                loading={statsLoading}
              />
              <SummaryMetric
                label="Categories"
                mobileLabel="Categories"
                value={String(categoryCount)}
                icon={LayoutGrid}
                loading={statsLoading}
              />
            </div>
          </div>
        </Surface>
      </FadeIn>

      {templates.length > 0 && todaysTemplate && (
        <FadeIn delay={0.02}>
          <section className="space-y-3">
            <DashboardTodaysTemplateCard
              template={todaysTemplate.template}
              badges={todaysTemplate.badges}
              {...cardActions(todaysTemplate.template.id)}
            />
          </section>
        </FadeIn>
      )}

      <FadeIn delay={0.03}>
        {featured.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold tracking-tight sm:text-base">Featured templates</h2>
            {templates.length > 0 && (
              <Link
                to="/retailer/templates"
                className="shrink-0 rounded-md px-1 py-1 text-xs font-medium text-primary hover:underline"
              >
                View all →
              </Link>
            )}
          </div>

          {templatesLoading ? (
            <SkeletonFeaturedCarousel count={4} />
          ) : (
            <div className="-mx-0.5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-0.5 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {featured.map(({ template, badges }) => (
                <DashboardFeaturedCard
                  key={template.id}
                  template={template}
                  badges={badges}
                  {...cardActions(template.id)}
                />
              ))}
            </div>
          )}
        </section>
        )}
      </FadeIn>

      {!templatesLoading && templates.length === 0 && (
        <FadeIn delay={0.03}>
          <RetailerTemplatesEmpty manufacturerName={manufacturerName} />
        </FadeIn>
      )}

      {templates.length > 0 && (
        <FadeIn delay={0.06}>
          <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
            <DashboardBrandAssetsCard
              items={brandItems}
              completeCount={brandComplete}
              logoUrl={logoUrl}
              lastUpdatedIso={brandLastUpdated}
            />
            <DashboardRecentActivityCard feed={activityFeed} />
          </div>
        </FadeIn>
      )}

      {overlays}
    </div>
  );
}
