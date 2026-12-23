import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Share2, Users } from 'lucide-react';
import { profileApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { cn } from '@/lib/utils';
import { AnalyticsRangeControls, type AnalyticsExportFormat } from '@/features/analytics/AnalyticsRangeControls';
import { useAnalyticsRange } from '@/features/analytics/useAnalyticsRange';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { BrandEmptyState } from '@/components/brand/BrandEmptyState';
import { chartColors } from '@/design-system/brand';
import { SkeletonAnalyticsPage } from '@/components/primitives/SkeletonLayouts';

export default function AnalyticsPage() {
  const navigate = useNavigate();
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
  const [showDownloads, setShowDownloads] = useState(true);
  const [showShares, setShowShares] = useState(true);
  const [exporting, setExporting] = useState(false);
  const companyName = useAuthStore((s) => s.user?.manufacturer?.companyName ?? 'Manufacturer');

  const { data, isLoading } = useQuery({
    queryKey: ['manufacturer-analytics', queryParams],
    queryFn: async () => (await profileApi.getAnalytics(queryParams)).data.data,
  });

  const exportReport = async (format: AnalyticsExportFormat) => {
    if (!data || exporting) return;
    setExporting(true);
    try {
      const { exportAnalyticsReportPdf, exportAnalyticsReportExcel } = await import(
        '@/features/analytics/exportAnalyticsReport'
      );
      if (format === 'pdf') {
        await exportAnalyticsReportPdf(data, queryParams, companyName);
        toast({ title: 'Report exported', description: 'Your analytics PDF has been downloaded.' });
      } else {
        await exportAnalyticsReportExcel(data, queryParams, companyName);
        toast({ title: 'Report exported', description: 'Your analytics Excel file has been downloaded.' });
      }
    } catch (err) {
      toast({
        title: 'Export failed',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  const hasAnyData = useMemo(() => {
    if (!data) return false;
    return (
      data.kpis.downloads.value > 0 ||
      data.kpis.shares.value > 0 ||
      data.kpis.activeRetailers.value > 0
    );
  }, [data]);

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Analytics</h2>
            <p className="mt-1 text-muted-foreground">
              Measure retailer engagement, downloads, shares, and content reach across your network.
            </p>
          </div>
          <AnalyticsRangeControls
            range={range}
            customStart={customStart}
            customEnd={customEnd}
            onRangeChange={setRange}
            onCustomStartChange={setCustomStart}
            onCustomEndChange={setCustomEnd}
            onExport={exportReport}
            exportDisabled={isLoading || !data}
            exporting={exporting}
          />
        </div>
      </FadeIn>

      {isLoading ? (
        <SkeletonAnalyticsPage />
      ) : !data || !hasAnyData ? (
        <BrandEmptyState
          title="No analytics yet"
          description="Publish your first template to start collecting engagement data."
          action={
            <Button onClick={() => navigate('/manufacturer/templates')}>
              Publish template
            </Button>
          }
        />
      ) : (
        <>
          <FadeIn delay={0.05}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <KpiCard label="Downloads" value={data.kpis.downloads.value} growth={data.kpis.downloads.growth} icon={<Download className="h-4 w-4" style={{ color: chartColors.downloads }} />} series={data.trends.map((t) => t.downloads)} color={chartColors.downloads} />
              <KpiCard label="Shares" value={data.kpis.shares.value} growth={data.kpis.shares.growth} icon={<Share2 className="h-4 w-4" style={{ color: chartColors.shares }} />} series={data.trends.map((t) => t.shares)} color={chartColors.shares} />
              <KpiCard label="Active Retailers" value={data.kpis.activeRetailers.value} growth={data.kpis.activeRetailers.growth} icon={<Users className="h-4 w-4" style={{ color: chartColors.retailers }} />} series={data.topRetailers.map((r) => r.engagementScore)} color={chartColors.retailers} />
            </div>
          </FadeIn>

          <div className="grid gap-6 lg:grid-cols-2">
            <FadeIn delay={0.1}>
              <Surface padding="lg">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold">Performance Trends</h3>
                  <div className="flex items-center gap-2">
                    <ToggleChip active={showDownloads} onClick={() => setShowDownloads((v) => !v)} label="Downloads" />
                    <ToggleChip active={showShares} onClick={() => setShowShares((v) => !v)} label="Shares" />
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trends}>
                      <defs>
                        <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={chartColors.downloads} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={chartColors.downloads} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="shGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={chartColors.shares} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={chartColors.shares} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: 'hsl(222 47% 10%)', border: '1px solid hsl(217 33% 16%)', borderRadius: 12 }} />
                      {showDownloads && <Area type="monotone" dataKey="downloads" stroke={chartColors.downloads} fill="url(#dlGrad)" strokeWidth={2} />}
                      {showShares && <Area type="monotone" dataKey="shares" stroke={chartColors.shares} fill="url(#shGrad)" strokeWidth={2} />}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Surface>
            </FadeIn>

            <FadeIn delay={0.14}>
              <Surface padding="lg">
                <h3 className="font-semibold">Engagement Funnel</h3>
                <div className="mt-5 space-y-3">
                  <FunnelRow label="Templates Published" value={data.funnel.templatesPublished} pct={100} />
                  <FunnelRow label="Retailers Assigned" value={data.funnel.retailersAssigned} pct={Math.min(100, data.funnel.retailersAssigned > 0 ? Math.round((data.funnel.retailersAssigned / Math.max(1, data.funnel.templatesPublished)) * 100) : 0)} />
                  <FunnelRow label="Downloads" value={data.funnel.downloads} pct={data.funnel.conversions.downloadsFromAssigned} />
                  <FunnelRow label="Shares" value={data.funnel.shares} pct={data.funnel.conversions.sharesFromDownloads} />
                </div>
              </Surface>
            </FadeIn>
          </div>

          <FadeIn delay={0.18}>
            <Surface padding="lg">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Top Retailers</h3>
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/manufacturer/analytics/retailers${rangeQueryString ? `?${rangeQueryString}` : ''}`}>
                    View all
                  </Link>
                </Button>
              </div>
              <div className="mt-4 space-y-2">
                {data.topRetailers.map((r) => (
                  <div key={r.name} className="rounded-xl border border-border/60 bg-background/25 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">#{r.rank} {r.name}</p>
                      <p className="text-xs text-muted-foreground">Engagement {r.engagementScore}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {r.downloads.toLocaleString()} Downloads • {r.shares.toLocaleString()} Shares
                    </p>
                  </div>
                ))}
              </div>
            </Surface>
          </FadeIn>
        </>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  growth,
  icon,
  series,
  color,
}: {
  label: string;
  value: number;
  growth: number;
  icon: React.ReactNode;
  series: number[];
  color: string;
}) {
  return (
    <Surface padding="md" className="border-border/60 bg-surface-elevated/85">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
        {icon}
      </div>
      <AnimatedNumber value={value} />
      <p className={cn('mt-1 text-xs', growth >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
        {growth >= 0 ? '+' : ''}{growth}% vs previous period
      </p>
      <div className="mt-3 h-8">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series.map((v, i) => ({ i, v }))}>
            <Area type="monotone" dataKey="v" stroke={color} fill={`${color}22`} strokeWidth={1.8} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Surface>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = display;
    const duration = 550;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <p className="mt-2 text-2xl font-semibold leading-none">{display.toLocaleString()}</p>;
}

function ToggleChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1 text-xs',
        active ? 'border-primary/60 bg-primary/10 text-primary' : 'border-border/60 text-muted-foreground',
      )}
    >
      {label}
    </button>
  );
}

function FunnelRow({ label, value, pct }: { label: string; value: number; pct: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <p>{label}</p>
        <p className="text-muted-foreground">{value.toLocaleString()} • {pct}%</p>
      </div>
      <div className="h-2 rounded-full bg-slate-800/70">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}
