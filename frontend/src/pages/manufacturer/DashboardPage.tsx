import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Line,
  CartesianGrid,
} from 'recharts';
import { ArrowUpRight, Download, Share2, Users, Sparkles } from 'lucide-react';
import { profileApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useEditorStore } from '@/store/editorStore';
import { templateEditorUrl } from '@/features/editor/utils/editorRoutes';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { SkeletonChart } from '@/components/primitives/SkeletonLayouts';
import { Link, useNavigate } from 'react-router-dom';
import { chartColors } from '@/design-system/brand';
import { buildWeekTrendChart } from '@/lib/analyticsTrends';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatGrowth(value: number) {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value}% vs last week`;
}

export default function ManufacturerDashboard() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const resetEditor = useEditorStore((s) => s.resetEditor);

  const { data: stats } = useQuery({
    queryKey: ['dashboard', 'manufacturer', user?.id],
    queryFn: async () => (await profileApi.getDashboard()).data.data,
    enabled: Boolean(user?.id),
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['manufacturer-analytics', '7'],
    queryFn: async () => (await profileApi.getAnalytics({ range: '7' })).data.data,
  });

  const weekDownloads = analytics?.kpis.downloads.value ?? 0;
  const weekShares = analytics?.kpis.shares.value ?? 0;

  const chartData = useMemo(
    () => buildWeekTrendChart(analytics?.trends ?? [], DAY_NAMES),
    [analytics?.trends],
  );

  const chartHasActivity = useMemo(
    () =>
      chartData.some((point) => point.downloads > 0 || point.shares > 0) ||
      weekDownloads > 0 ||
      weekShares > 0,
    [chartData, weekDownloads, weekShares],
  );
  const downloadsGrowth = analytics?.kpis.downloads.growth ?? 0;

  const metrics = [
    {
      label: 'Active retailers',
      value: stats?.activeRetailers ?? 0,
      icon: Users,
      to: '/manufacturer/retailers',
    },
    {
      label: 'Published templates',
      value: stats?.liveTemplates ?? 0,
      icon: Sparkles,
      to: '/manufacturer/templates',
    },
    {
      label: 'Downloads',
      value: stats?.totalDownloads ?? 0,
      icon: Download,
      to: '/manufacturer/analytics',
    },
    {
      label: 'Engagement',
      value: stats?.totalShares ?? 0,
      icon: Share2,
      to: '/manufacturer/analytics',
    },
  ];

  return (
    <div className="space-y-10">
      <FadeIn>
        <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-surface-elevated to-accent-brand/5 p-6 sm:rounded-3xl sm:p-8 md:p-12 glow-primary">
          <div className="relative z-10 max-w-2xl">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
              Welcome back,{' '}
              <span className="text-gradient">{user?.manufacturer?.companyName || user?.username}</span>
            </h1>
            <p className="mt-4 max-w-lg text-muted-foreground">
              Your co-branded templates are performing across the retailer network. Publish a new design or review engagement insights.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                onClick={() => {
                  resetEditor();
                  navigate(templateEditorUrl());
                }}
              >
                Create template
              </Button>
              <Button variant="outline" onClick={() => navigate('/manufacturer/analytics')}>
                View analytics <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              className="group rounded-2xl border border-border/60 bg-surface-elevated/80 p-5 transition-colors hover:border-primary/30 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <Icon className="h-4 w-4 text-primary/70 transition-transform group-hover:scale-110" />
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight">{value.toLocaleString()}</p>
            </Link>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.15}>
        <Surface padding="lg">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Performance</h3>
              <p className="text-sm text-muted-foreground">Downloads & shares this week</p>
            </div>
            <div className="flex items-center gap-2">
              {!analyticsLoading && (
                <span className="text-xs text-muted-foreground">
                  {weekDownloads.toLocaleString()} downloads · {weekShares.toLocaleString()} shares
                </span>
              )}
              {!analyticsLoading && chartHasActivity && (
                <Badge variant={downloadsGrowth >= 0 ? 'success' : 'default'}>
                  {formatGrowth(downloadsGrowth)}
                </Badge>
              )}
            </div>
          </div>

          {analyticsLoading ? (
            <SkeletonChart className="h-64" />
          ) : !chartHasActivity ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm font-medium text-foreground">No activity this week yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                When retailers download or share your published templates, daily trends will appear here.
              </p>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="dl" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColors.downloads} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={chartColors.downloads} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(222 47% 10%)',
                      border: '1px solid hsl(217 33% 16%)',
                      borderRadius: 12,
                    }}
                    labelFormatter={(_, payload) => {
                      const date = payload?.[0]?.payload?.date;
                      return date ? new Date(date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '';
                    }}
                  />
                  <Area type="monotone" dataKey="downloads" stroke={chartColors.downloads} fill="url(#dl)" strokeWidth={2} name="Downloads" />
                  <Line type="monotone" dataKey="shares" stroke={chartColors.shares} strokeWidth={2} dot={false} name="Shares" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>
      </FadeIn>
    </div>
  );
}
