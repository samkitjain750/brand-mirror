import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Building2,
  Download,
  Layers,
  Megaphone,
  Presentation,
  Store,
  HardDrive,
} from 'lucide-react';
import { adminApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Skeleton } from '@/components/primitives/Skeleton';
import { SkeletonBarList, SkeletonListRows } from '@/components/primitives/SkeletonLayouts';
import { cn } from '@/lib/utils';

const STAT_CARDS = [
  { key: 'manufacturers', label: 'Total Manufacturers', icon: Building2, color: 'text-blue-400' },
  { key: 'retailers', label: 'Total Retailers', icon: Store, color: 'text-emerald-400' },
  { key: 'activeTemplates', label: 'Active Templates', icon: Layers, color: 'text-violet-400' },
  { key: 'activeCampaigns', label: 'Active Campaigns', icon: Megaphone, color: 'text-amber-400' },
  { key: 'assetsStored', label: 'Assets Stored', icon: HardDrive, color: 'text-cyan-400' },
  { key: 'downloadsThisMonth', label: 'Downloads This Month', icon: Download, color: 'text-rose-400' },
] as const;

export default function AdminDashboard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await adminApi.getDashboard()).data.data,
  });

  const { data: demoStats } = useQuery({
    queryKey: ['admin', 'demo-requests', 'stats'],
    queryFn: async () => (await adminApi.getDemoRequestStats()).data.data,
  });

  const stats = data?.stats;
  const newDemoCount = demoStats?.new ?? 0;

  return (
    <div className="space-y-8">
      <FadeIn>
        <div>
          <h2 className="text-2xl font-semibold">Platform control center</h2>
          <p className="text-muted-foreground">
            Brand Mirror-wide metrics across manufacturers, retailers, and campaigns.
          </p>
        </div>
      </FadeIn>

      {newDemoCount > 0 && (
        <FadeIn delay={0.02}>
          <Surface className="flex flex-col gap-3 border-sky-500/30 bg-sky-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Presentation className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
              <div>
                <p className="font-medium text-foreground">
                  {newDemoCount} new demo request{newDemoCount === 1 ? '' : 's'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Someone requested a walkthrough from the landing page.
                </p>
              </div>
            </div>
            <Link
              to="/admin/demo-requests"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              View requests
            </Link>
          </Surface>
        </FadeIn>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STAT_CARDS.map(({ key, label, icon: Icon, color }, i) => (
          <FadeIn key={key} delay={i * 0.04}>
            <Surface className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 text-3xl font-semibold tabular-nums">
                    {isLoading ? (
                      <Skeleton className="inline-block h-9 w-16" />
                    ) : (
                      (stats?.[key]?.toLocaleString() ?? '0')
                    )}
                  </p>
                </div>
                <Icon className={cn('h-8 w-8 shrink-0 opacity-80', color)} />
              </div>
            </Surface>
          </FadeIn>
        ))}
      </div>

      {stats && (
        <FadeIn delay={0.15}>
          <Surface className="p-5">
            <p className="text-sm text-muted-foreground">All-time downloads</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {stats.totalDownloads.toLocaleString()}
            </p>
          </Surface>
        </FadeIn>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <FadeIn delay={0.2}>
          <Surface className="p-5">
            <h3 className="font-semibold">Downloads by month</h3>
            <div className="mt-4 space-y-3">
              {isLoading ? (
                <SkeletonBarList rows={6} />
              ) : (
                <>
                  {(data?.downloadsByMonth ?? []).map((row) => {
                    const max = Math.max(...(data?.downloadsByMonth ?? []).map((r) => r.downloads), 1);
                    const width = Math.round((row.downloads / max) * 100);
                    return (
                      <div key={row.month} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3 text-sm">
                        <span className="text-muted-foreground">{row.month.slice(5)}</span>
                        <div className="h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-primary"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                        <span className="text-right tabular-nums">{row.downloads}</span>
                      </div>
                    );
                  })}
                  {!data?.downloadsByMonth?.length && (
                    <p className="text-sm text-muted-foreground">No download activity yet.</p>
                  )}
                </>
              )}
            </div>
          </Surface>
        </FadeIn>

        <FadeIn delay={0.24}>
          <Surface className="p-5">
            <h3 className="font-semibold">Top manufacturers</h3>
            <div className="mt-4 space-y-2">
              {isLoading ? (
                <SkeletonListRows count={5} />
              ) : (
                <>
                  {(data?.topManufacturers ?? []).map((row, i) => (
                    <div
                      key={row.manufacturerId}
                      className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                    >
                      <span>
                        <span className="mr-2 text-muted-foreground">#{i + 1}</span>
                        {row.companyName}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {row.downloads.toLocaleString()} downloads
                      </span>
                    </div>
                  ))}
                  {!data?.topManufacturers?.length && (
                    <p className="text-sm text-muted-foreground">No manufacturer activity yet.</p>
                  )}
                </>
              )}
            </div>
          </Surface>
        </FadeIn>
      </div>

      <FadeIn delay={0.28}>
        <Surface className="p-5">
          <h3 className="font-semibold">Recent platform activity</h3>
          <div className="mt-4 space-y-2">
            {isLoading ? (
              <SkeletonListRows count={6} />
            ) : (
              <>
                {(data?.recentActivity ?? []).slice(0, 10).map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/40 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{row.action.replace(/_/g, ' ')}</Badge>
                      <span className="text-muted-foreground">{row.actorUsername ?? 'System'}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(row.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
                {!data?.recentActivity?.length && (
                  <p className="text-sm text-muted-foreground">Audit events will appear here.</p>
                )}
              </>
            )}
          </div>
        </Surface>
      </FadeIn>

      {isError && (
        <p className="text-sm text-destructive">
          Could not load platform dashboard. Run <code>npm run db:migrate-admin-platform</code> on the
          backend if this is a fresh upgrade.
        </p>
      )}
    </div>
  );
}
