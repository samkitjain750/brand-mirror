import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Flame, Search, Snowflake, Sun } from 'lucide-react';
import { adminApi } from '@/services';
import type { ExhibitionLead, LeadTier } from '@/types';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Input } from '@/components/primitives/Input';
import { SkeletonTable } from '@/components/primitives/SkeletonLayouts';
import { cn } from '@/lib/utils';

const TIER_FILTERS: Array<{ id: LeadTier | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hot', label: 'Hot' },
  { id: 'warm', label: 'Warm' },
  { id: 'cold', label: 'Cold' },
];

function tierBadge(tier: LeadTier) {
  switch (tier) {
    case 'hot':
      return 'bg-rose-600/15 text-rose-300 border-rose-500/30';
    case 'warm':
      return 'bg-amber-500/15 text-amber-200 border-amber-500/30';
    default:
      return 'bg-sky-500/15 text-sky-200 border-sky-500/30';
  }
}

function tierIcon(tier: LeadTier) {
  switch (tier) {
    case 'hot':
      return Flame;
    case 'warm':
      return Sun;
    default:
      return Snowflake;
  }
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function contactName(lead: ExhibitionLead) {
  const full = `${lead.firstName ?? ''} ${lead.lastName ?? ''}`.trim();
  return full || '—';
}

export default function AdminLeadsPage() {
  const [tier, setTier] = useState<LeadTier | 'all'>('all');
  const [search, setSearch] = useState('');

  const { data: stats } = useQuery({
    queryKey: ['admin', 'leads', 'stats'],
    queryFn: async () => (await adminApi.getLeadStats()).data.data,
  });

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['admin', 'leads', tier, search],
    queryFn: async () =>
      (
        await adminApi.listLeads({
          tier: tier === 'all' ? undefined : tier,
          search: search.trim() || undefined,
        })
      ).data.data,
  });

  const summary = useMemo(
    () => [
      { label: 'Total', value: stats?.total ?? 0, tone: 'text-foreground' },
      { label: 'Hot', value: stats?.hot ?? 0, tone: 'text-rose-300' },
      { label: 'Warm', value: stats?.warm ?? 0, tone: 'text-amber-200' },
      { label: 'Cold', value: stats?.cold ?? 0, tone: 'text-sky-200' },
    ],
    [stats],
  );

  return (
    <div className="space-y-5">
      <FadeIn>
        <div>
          <h2 className="text-2xl font-semibold">Exhibition leads</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Leads captured from visiting-card scans with auto-scoring (not visible to prospects).
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.03}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map((item) => (
            <Surface key={item.label} className="px-4 py-3">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={cn('mt-1 text-2xl font-semibold tabular-nums', item.tone)}>{item.value}</p>
            </Surface>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <Surface className="space-y-4 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {TIER_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setTier(filter.id)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    tier === filter.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, name, city…"
                className="pl-9"
              />
            </div>
          </div>

          {isLoading ? (
            <SkeletonTable rows={8} columns={7} minWidth="min-w-[880px]" />
          ) : leads.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No exhibition leads yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Contact</th>
                    <th className="px-3 py-2 font-medium">Business</th>
                    <th className="px-3 py-2 font-medium">Network</th>
                    <th className="px-3 py-2 font-medium">Demo</th>
                    <th className="px-3 py-2 font-medium">Score</th>
                    <th className="px-3 py-2 font-medium">Captured</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => {
                    const Icon = tierIcon(lead.tier);
                    return (
                      <tr key={lead.id} className="border-b border-border/40 hover:bg-muted/20">
                        <td className="px-3 py-3 align-top">
                          <p className="font-medium">{lead.companyName}</p>
                          <p className="text-xs text-muted-foreground">
                            {[lead.city, lead.state].filter(Boolean).join(', ') || lead.mobileNumber || '—'}
                          </p>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <p>{contactName(lead)}</p>
                          <p className="text-xs text-muted-foreground">{lead.designation || lead.email || '—'}</p>
                        </td>
                        <td className="px-3 py-3 align-top text-xs">
                          <p>{lead.businessType || '—'}</p>
                          <p className="text-muted-foreground">{lead.productCategory || '—'}</p>
                        </td>
                        <td className="px-3 py-3 align-top text-xs">
                          <p>{lead.retailerNetworkSize || '—'}</p>
                          <p className="text-muted-foreground">
                            Creatives: {lead.sendsFestivalCreatives === 'Yes' ? 'Yes' : lead.sendsFestivalCreatives || '—'}
                          </p>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <Badge variant={lead.wantsDemo === 'Yes' ? 'accent' : 'default'}>
                            {lead.wantsDemo || '—'}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold capitalize',
                              tierBadge(lead.tier),
                            )}
                          >
                            <Icon className="h-3 w-3" />
                            {lead.tier} · {lead.score}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-top text-xs text-muted-foreground">
                          {formatWhen(lead.createdAt)}
                          {lead.whatsappSentAt ? (
                            <p className="text-emerald-400">WhatsApp sent</p>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      </FadeIn>
    </div>
  );
}
