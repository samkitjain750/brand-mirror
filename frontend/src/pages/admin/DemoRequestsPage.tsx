import { useMemo, useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Mail,
  Phone,
  Search,
  User,
  X,
} from 'lucide-react';
import { adminApi } from '@/services';
import type { DemoRequest, DemoRequestStatus } from '@/types';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Input } from '@/components/primitives/Input';
import { Button } from '@/components/primitives/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { cn } from '@/lib/utils';
import { canPlatformWrite } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { SkeletonTable, SkeletonDrawerDetail } from '@/components/primitives/SkeletonLayouts';

const STATUS_FILTERS: Array<{ id: DemoRequestStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'demo_scheduled', label: 'Demo Scheduled' },
  { id: 'converted', label: 'Converted' },
  { id: 'closed', label: 'Closed' },
];

const STATUS_LABELS: Record<DemoRequestStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  demo_scheduled: 'Demo Scheduled',
  converted: 'Converted',
  closed: 'Closed',
};

function statusBadgeClass(status: DemoRequestStatus) {
  switch (status) {
    case 'new':
      return 'bg-sky-500/15 text-sky-200 border-sky-500/30';
    case 'contacted':
      return 'bg-violet-500/15 text-violet-200 border-violet-500/30';
    case 'demo_scheduled':
      return 'bg-amber-500/15 text-amber-200 border-amber-500/30';
    case 'converted':
      return 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30';
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  }
}

function formatWhen(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value || '—'}</span>
    </div>
  );
}

function TimelineStep({
  label,
  done,
  date,
}: {
  label: string;
  done: boolean;
  date: string | null;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        {done ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground/40" />
        )}
        <div className="mt-1 w-px flex-1 bg-border/60" />
      </div>
      <div className="pb-4">
        <p className={cn('text-sm font-medium', done ? 'text-foreground' : 'text-muted-foreground')}>
          {label}
        </p>
        {date && <p className="mt-0.5 text-xs text-muted-foreground">{date}</p>}
      </div>
    </div>
  );
}

export default function DemoRequestsPage() {
  const user = useAuthStore((s) => s.user);
  const canWrite = user ? canPlatformWrite(user.role) : false;
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<DemoRequestStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [assignedDraft, setAssignedDraft] = useState('');
  const [demoDateDraft, setDemoDateDraft] = useState('');

  const { data: stats } = useQuery({
    queryKey: ['admin', 'demo-requests', 'stats'],
    queryFn: async () => (await adminApi.getDemoRequestStats()).data.data,
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['admin', 'demo-requests', status, search],
    queryFn: async () =>
      (
        await adminApi.listDemoRequests({
          status: status === 'all' ? undefined : status,
          search: search.trim() || undefined,
        })
      ).data.data,
  });

  const { data: selected, isLoading: detailLoading } = useQuery({
    queryKey: ['admin', 'demo-requests', selectedId],
    queryFn: async () => (await adminApi.getDemoRequest(selectedId!)).data.data,
    enabled: !!selectedId,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      data: Parameters<typeof adminApi.updateDemoRequest>[1];
    }) => adminApi.updateDemoRequest(payload.id, payload.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'demo-requests'] });
      toast({ title: 'Demo request updated' });
    },
    onError: (err) => toast({ title: getErrorMessage(err), variant: 'destructive' }),
  });

  const summary = useMemo(
    () => [
      { label: 'Total', value: stats?.total ?? 0, tone: 'text-foreground' },
      { label: 'New', value: stats?.new ?? 0, tone: 'text-sky-300' },
      { label: 'Scheduled', value: stats?.demo_scheduled ?? 0, tone: 'text-amber-200' },
      { label: 'Converted', value: stats?.converted ?? 0, tone: 'text-emerald-300' },
    ],
    [stats],
  );

  function openDrawer(id: string) {
    setSelectedId(id);
  }

  function syncDraftsFromSelected(req: DemoRequest) {
    setNotesDraft(req.notes ?? '');
    setAssignedDraft(req.assignedTo ?? '');
    setDemoDateDraft(
      req.demoScheduledAt
        ? new Date(req.demoScheduledAt).toISOString().slice(0, 16)
        : '',
    );
  }

  function handleDrawerOpenChange(open: boolean) {
    if (!open) setSelectedId(null);
  }

  const drawerOpen = selectedId !== null;

  useEffect(() => {
    if (selected) syncDraftsFromSelected(selected);
  }, [selected]);

  return (
    <div className="space-y-5">
      <FadeIn>
        <div>
          <h2 className="text-2xl font-semibold">Demo Requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Landing page demo requests — track outreach, schedule walkthroughs, and conversions.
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
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setStatus(filter.id)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    status === filter.id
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
                placeholder="Search company, contact, phone, email…"
                className="pl-9"
              />
            </div>
          </div>

          {isLoading ? (
            <SkeletonTable rows={8} columns={10} minWidth="min-w-[960px]" />
          ) : requests.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No demo requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Contact</th>
                    <th className="px-3 py-2 font-medium">Phone</th>
                    <th className="px-3 py-2 font-medium">Email</th>
                    <th className="px-3 py-2 font-medium">Business Type</th>
                    <th className="px-3 py-2 font-medium">Industry</th>
                    <th className="px-3 py-2 font-medium">Retailers</th>
                    <th className="px-3 py-2 font-medium">State</th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr
                      key={req.id}
                      onClick={() => openDrawer(req.id)}
                      className="cursor-pointer border-b border-border/40 transition-colors hover:bg-secondary/40"
                    >
                      <td className="px-3 py-3 font-medium">{req.companyName}</td>
                      <td className="px-3 py-3">{req.contactPerson}</td>
                      <td className="px-3 py-3 tabular-nums">{req.phone}</td>
                      <td className="px-3 py-3">{req.email}</td>
                      <td className="px-3 py-3">{req.businessType}</td>
                      <td className="px-3 py-3">{req.industry ?? '—'}</td>
                      <td className="px-3 py-3">{req.retailerCount ?? '—'}</td>
                      <td className="px-3 py-3">{req.state}</td>
                      <td className="px-3 py-3 text-muted-foreground">{formatDate(req.createdAt)}</td>
                      <td className="px-3 py-3">
                        <Badge className={cn('border', statusBadgeClass(req.status))}>
                          {STATUS_LABELS[req.status]}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      </FadeIn>

      <Dialog open={drawerOpen} onOpenChange={handleDrawerOpenChange}>
        <DialogContent
          className="fixed left-auto right-0 top-0 flex h-screen w-[480px] max-w-[95vw] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-l border-border/50 bg-[#0d1420] p-0 shadow-[0_24px_80px_rgba(0,0,0,0.55)] [&>button]:hidden"
          onOpenAutoFocus={() => {
            if (selected) syncDraftsFromSelected(selected);
          }}
        >
          {detailLoading || !selected ? (
            <SkeletonDrawerDetail />
          ) : (
            <>
              <div className="shrink-0 border-b border-border/50 bg-gradient-to-b from-white/[0.03] to-transparent px-6 py-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <DialogTitle className="text-xl">{selected.companyName}</DialogTitle>
                    <DialogDescription className="mt-1 text-xs">
                      Submitted {formatWhen(selected.createdAt)}
                    </DialogDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <Badge className={cn('mt-3 border', statusBadgeClass(selected.status))}>
                  {STATUS_LABELS[selected.status]}
                </Badge>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">
                <div className="space-y-3 rounded-xl border border-border/60 bg-surface-elevated/50 p-4">
                  <DetailRow label="Contact" value={selected.contactPerson} />
                  <DetailRow
                    label="Email"
                    value={
                      <a href={`mailto:${selected.email}`} className="text-primary hover:underline">
                        {selected.email}
                      </a>
                    }
                  />
                  <DetailRow
                    label="Phone"
                    value={
                      <a href={`tel:${selected.phone}`} className="text-primary hover:underline">
                        {selected.phone}
                      </a>
                    }
                  />
                  <DetailRow label="Business" value={selected.businessType} />
                  <DetailRow label="Industry" value={selected.industry} />
                  <DetailRow label="Retailers" value={selected.retailerCount} />
                  <DetailRow label="Location" value={`${selected.city}, ${selected.state}`} />
                  {selected.message && (
                    <div className="border-t border-border/40 pt-3 text-sm">
                      <p className="text-muted-foreground">Message</p>
                      <p className="mt-1 whitespace-pre-wrap text-foreground">{selected.message}</p>
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Timeline
                  </p>
                  <TimelineStep
                    label="Request Created"
                    done
                    date={formatWhen(selected.createdAt)}
                  />
                  <TimelineStep
                    label="Contacted"
                    done={!!selected.contactedAt}
                    date={formatWhen(selected.contactedAt)}
                  />
                  <TimelineStep
                    label="Demo Scheduled"
                    done={!!selected.demoScheduledAt}
                    date={formatWhen(selected.demoScheduledAt)}
                  />
                  <TimelineStep
                    label="Converted"
                    done={!!selected.convertedAt}
                    date={formatWhen(selected.convertedAt)}
                  />
                </div>

                {canWrite && (
                  <div className="mt-6 space-y-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Actions
                    </p>

                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">Status</label>
                      <select
                        value={selected.status}
                        onChange={(e) =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: { status: e.target.value as DemoRequestStatus },
                          })
                        }
                        disabled={updateMutation.isPending}
                        className="flex h-10 w-full rounded-lg border border-border/70 bg-background/50 px-3 text-sm"
                      >
                        {STATUS_FILTERS.filter((f) => f.id !== 'all').map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">Assign to</label>
                      <div className="flex gap-2">
                        <Input
                          value={assignedDraft}
                          onChange={(e) => setAssignedDraft(e.target.value)}
                          placeholder="Team member name"
                          className="flex-1"
                        />
                        <Button
                          size="sm"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({
                              id: selected.id,
                              data: { assignedTo: assignedDraft.trim() || null },
                            })
                          }
                        >
                          <User className="mr-1 h-3.5 w-3.5" />
                          Save
                        </Button>
                      </div>
                      {selected.assignedTo && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Currently: {selected.assignedTo}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">
                        Schedule demo
                      </label>
                      <div className="flex gap-2">
                        <Input
                          type="datetime-local"
                          value={demoDateDraft}
                          onChange={(e) => setDemoDateDraft(e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          size="sm"
                          disabled={updateMutation.isPending || !demoDateDraft}
                          onClick={() =>
                            updateMutation.mutate({
                              id: selected.id,
                              data: {
                                demoScheduledAt: new Date(demoDateDraft).toISOString(),
                              },
                            })
                          }
                        >
                          <Calendar className="mr-1 h-3.5 w-3.5" />
                          Set
                        </Button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">Notes</label>
                      <textarea
                        rows={3}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        className="w-full rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-sm"
                        placeholder="Internal notes…"
                      />
                      <Button
                        size="sm"
                        className="mt-2"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: { notes: notesDraft.trim() || null },
                          })
                        }
                      >
                        Save notes
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: { status: 'contacted' },
                          })
                        }
                      >
                        <Phone className="mr-1 h-3.5 w-3.5" />
                        Mark Contacted
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: {
                              status: 'demo_scheduled',
                              demoScheduledAt: new Date().toISOString(),
                            },
                          })
                        }
                      >
                        <Calendar className="mr-1 h-3.5 w-3.5" />
                        Schedule Demo
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-600/90"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: { status: 'converted' },
                          })
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Mark Converted
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selected.id,
                            data: { status: 'closed' },
                          })
                        }
                      >
                        <Mail className="mr-1 h-3.5 w-3.5" />
                        Close
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
