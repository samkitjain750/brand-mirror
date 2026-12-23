import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { profileApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { SearchInput } from '@/components/primitives/Input';
import { AnalyticsDetailLayout } from '@/features/analytics/AnalyticsDetailLayout';
import { ListPagination } from '@/features/analytics/ListPagination';
import { useAnalyticsRange } from '@/features/analytics/useAnalyticsRange';
import { usePaginatedList } from '@/features/analytics/usePaginatedList';
import { Skeleton } from '@/components/primitives/Skeleton';
import { SkeletonListRows } from '@/components/primitives/SkeletonLayouts';

export default function AnalyticsRetailersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const {
    range,
    customStart,
    customEnd,
    queryParams,
    setRange,
    setCustomStart,
    setCustomEnd,
    rangeQueryString,
  } = useAnalyticsRange('30');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics-retailers', queryParams],
    queryFn: async () => (await profileApi.getAnalyticsRetailers(queryParams)).data.data,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = data?.retailers ?? [];
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [data?.retailers, search]);

  const paginationKey = `${search}:${queryParams.range}:${queryParams.startDate ?? ''}:${queryParams.endDate ?? ''}`;
  const { paginatedItems, ...pagination } = usePaginatedList(filtered, 10, paginationKey);

  return (
    <AnalyticsDetailLayout
      title="All Retailers"
      description="Retailer engagement ranked by downloads and shares for the selected period."
      backHref={`/manufacturer/analytics${rangeQueryString ? `?${rangeQueryString}` : ''}`}
      range={range}
      customStart={customStart}
      customEnd={customEnd}
      onRangeChange={setRange}
      onCustomStartChange={setCustomStart}
      onCustomEndChange={setCustomEnd}
    >
      <FadeIn delay={0.05}>
        <Surface padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {isLoading ? (
                <Skeleton className="inline-block h-4 w-40" />
              ) : (
                <>
                  {`${filtered.length} of ${data!.retailers.length} retailers`}
                  {data?.range ? ` • ${data.range.start} to ${data.range.end}` : ''}
                </>
              )}
            </p>
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search retailers…"
              className="h-9 w-full max-w-xs"
            />
          </div>

          {isLoading ? (
            <SkeletonListRows count={8} />
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground">No retailers match this period.</p>
          ) : (
            <>
              <div className="space-y-2">
                {paginatedItems.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => navigate(`/manufacturer/retailers/${r.id}`)}
                    className="w-full rounded-xl border border-border/60 bg-background/25 p-3 text-left transition hover:border-primary/40 hover:bg-background/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">
                        #{r.rank} {r.name}
                      </p>
                      <p className="shrink-0 text-xs text-muted-foreground">Engagement {r.engagementScore}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {r.downloads.toLocaleString()} Downloads • {r.shares.toLocaleString()} Shares
                    </p>
                  </button>
                ))}
              </div>
              <ListPagination {...pagination} noun="retailers" onPageChange={pagination.setPage} />
            </>
          )}
        </Surface>
      </FadeIn>
    </AnalyticsDetailLayout>
  );
}
