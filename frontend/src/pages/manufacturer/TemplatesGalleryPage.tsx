import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Pencil,
  Eye,
  Trash2,
  Globe,
  Lock,
  MoreHorizontal,
  Layers,
  Users,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { templatesApi } from '@/services';
import { retailersApi } from '@/services';
import { templateEditorUrl } from '@/features/editor/utils/editorRoutes';
import { useShellStore } from '@/store/shellStore';
import { useEditorStore } from '@/store/editorStore';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { TemplatePreviewDialog } from '@/components/editor/TemplatePreviewDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import type { TemplateListItem, TemplatePreviewData } from '@/types';
import { cn } from '@/lib/utils';
import { BrandEmptyState } from '@/components/brand/BrandEmptyState';
import { ListPagination } from '@/features/analytics/ListPagination';
import { usePaginatedList } from '@/features/analytics/usePaginatedList';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { resolveBackgroundMediaType } from '@/utils/backgroundMedia';
import { VideoTemplateThumbnail } from '@/components/editor/VideoTemplateThumbnail';
import { SkeletonTable } from '@/components/primitives/SkeletonLayouts';

const THUMB_GRADIENTS = [
  'from-violet-600/90 to-indigo-900',
  'from-rose-500/90 to-orange-700',
  'from-emerald-500/90 to-teal-800',
  'from-amber-500/90 to-orange-700',
  'from-cyan-500/90 to-blue-800',
  'from-fuchsia-500/90 to-purple-900',
  'from-sky-500/90 to-indigo-800',
  'from-lime-500/90 to-green-800',
] as const;

const MAX_VISIBLE_GROUPS = 2;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function templateThumbGradient(templateId: string) {
  return THUMB_GRADIENTS[hashString(templateId) % THUMB_GRADIENTS.length];
}

function TemplateThumbnail({ template }: { template: TemplateListItem }) {
  const [imageFailed, setImageFailed] = useState(false);
  const backgroundUrl = template.backgroundImage?.trim();
  const mediaType = resolveBackgroundMediaType(undefined, backgroundUrl, template.backgroundType);

  const fallback = (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center bg-gradient-to-br text-[10px] font-semibold uppercase tracking-wide text-white/90',
        templateThumbGradient(template.id),
      )}
    >
      {template.name.trim().slice(0, 2) || 'TM'}
    </div>
  );

  if (!backgroundUrl) {
    return (
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border/40 bg-muted">
        {fallback}
      </div>
    );
  }

  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border/40 bg-muted">
      {mediaType === 'video' ? (
        <VideoTemplateThumbnail
          url={backgroundUrl}
          posterUrl={template.backgroundPoster}
          fallback={fallback}
          className="h-full w-full"
        />
      ) : imageFailed ? (
        fallback
      ) : (
        <img
          src={resolveAssetUrl(backgroundUrl) ?? backgroundUrl}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      )}
    </div>
  );
}

function GroupAudienceTag({ group }: { group: { id: string; name: string; color?: string | null } }) {
  return (
    <span
      className="inline-flex max-w-[7.5rem] items-center gap-1 truncate rounded-md border px-2 py-0.5 text-[11px] font-medium"
      style={{
        borderColor: group.color ? `${group.color}55` : undefined,
        backgroundColor: group.color ? `${group.color}18` : undefined,
        color: group.color || undefined,
      }}
      title={group.name}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: group.color || 'currentColor' }}
      />
      <span className="truncate">{group.name}</span>
    </span>
  );
}

function TemplatePublishAudience({
  template,
  onClick,
}: {
  template: TemplateListItem;
  onClick?: () => void;
}) {
  let content: ReactNode;

  if (template.visibility !== 'PUBLIC') {
    content = <span className="text-muted-foreground">—</span>;
  } else if (template.publishScope === 'GROUPS') {
    const groups = (template.targetGroups ?? []).map((target) => target.group);
    if (!groups.length) {
      content = <span className="text-muted-foreground">No groups selected</span>;
    } else {
      content = (
        <div className="flex max-w-[220px] items-center gap-1.5">
          {groups.slice(0, MAX_VISIBLE_GROUPS).map((group) => (
            <GroupAudienceTag key={group.id} group={group} />
          ))}
          {groups.length > MAX_VISIBLE_GROUPS && (
            <span className="inline-flex shrink-0 items-center rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              +{groups.length - MAX_VISIBLE_GROUPS}
            </span>
          )}
        </div>
      );
    }
  } else {
    content = (
      <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
        <Users className="h-3.5 w-3.5 text-muted-foreground" />
        All retailers
      </span>
    );
  }

  if (!onClick || template.visibility !== 'PUBLIC') {
    return content;
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      className="-mx-1 w-full rounded-lg px-1 py-0.5 text-left transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      title="View all groups"
    >
      {content}
    </button>
  );
}

const visibilityFilters = ['All', 'Public', 'Private'] as const;

const filterSelectClass =
  'h-9 shrink-0 rounded-lg border border-border/70 bg-background/40 pl-2.5 pr-8 text-xs text-foreground sm:h-9 sm:min-w-[9.5rem] sm:pl-3 sm:text-sm';

type AudienceFilter = 'ALL' | 'ALL_RETAILERS' | 'GROUPS';
type SortOption = 'updated_desc' | 'updated_asc' | 'name_asc';

export default function TemplatesGalleryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const resetEditor = useEditorStore((s) => s.resetEditor);
  const search = useShellStore((s) => s.globalSearchQuery);
  const setGlobalSearchQuery = useShellStore((s) => s.setGlobalSearchQuery);
  const [visibilityFilter, setVisibilityFilter] = useState<(typeof visibilityFilters)[number]>('All');
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>('ALL');
  const [groupFilterId, setGroupFilterId] = useState<'ALL' | string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [preview, setPreview] = useState<TemplatePreviewData | null>(null);
  const [publishTarget, setPublishTarget] = useState<TemplateListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TemplateListItem | null>(null);
  const [audienceViewTarget, setAudienceViewTarget] = useState<TemplateListItem | null>(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);

  const {
    data: templates = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => (await templatesApi.getAll()).data.data,
  });
  const { data: retailerGroups = [] } = useQuery({
    queryKey: ['retailer-groups'],
    queryFn: async () => (await retailersApi.getGroups()).data.data,
  });

  const previewMutation = useMutation({
    mutationFn: (id: string) => templatesApi.getPreview(id),
    onSuccess: (res) => setPreview(res.data.data),
    onError: (err) =>
      toast({ title: 'Preview failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => templatesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setDeleteTarget(null);
      toast({ title: 'Template deleted' });
    },
    onError: (err) =>
      toast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const publishMutation = useMutation({
    mutationFn: ({
      id,
      visibility,
      groupIds,
    }: {
      id: string;
      visibility: 'PUBLIC' | 'PRIVATE';
      groupIds?: string[];
    }) => templatesApi.publish(id, visibility, groupIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      toast({ title: 'Visibility updated' });
    },
    onError: (err) =>
      toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const filtered = templates
    .filter((t) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.caption || '').toLowerCase().includes(q);
      const matchVisibility =
        visibilityFilter === 'All' ||
        (visibilityFilter === 'Public' && t.visibility === 'PUBLIC') ||
        (visibilityFilter === 'Private' && t.visibility === 'PRIVATE');
      const matchAudience =
        audienceFilter === 'ALL' ||
        (audienceFilter === 'ALL_RETAILERS' &&
          t.visibility === 'PUBLIC' &&
          t.publishScope === 'ALL') ||
        (audienceFilter === 'GROUPS' &&
          t.visibility === 'PUBLIC' &&
          t.publishScope === 'GROUPS');
      const matchGroup =
        groupFilterId === 'ALL' ||
        (t.targetGroups ?? []).some((tg) => tg.group.id === groupFilterId);
      return matchSearch && matchVisibility && matchAudience && matchGroup;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      const aTime = new Date(a.updatedAt).getTime();
      const bTime = new Date(b.updatedAt).getTime();
      return sortBy === 'updated_asc' ? aTime - bTime : bTime - aTime;
    });

  const paginationKey = `${search}:${visibilityFilter}:${audienceFilter}:${groupFilterId}:${sortBy}`;
  const hasActiveFilters =
    search.trim() !== '' ||
    visibilityFilter !== 'All' ||
    audienceFilter !== 'ALL' ||
    groupFilterId !== 'ALL' ||
    sortBy !== 'updated_desc';

  const clearFilters = () => {
    setGlobalSearchQuery('');
    setVisibilityFilter('All');
    setAudienceFilter('ALL');
    setGroupFilterId('ALL');
    setSortBy('updated_desc');
  };
  const { paginatedItems, setPage, ...pagination } = usePaginatedList(filtered, 10, paginationKey);

  const handleEdit = (t: TemplateListItem) => {
    navigate(templateEditorUrl(t.id));
  };

  const handleCreate = () => {
    resetEditor();
    navigate(templateEditorUrl());
  };

  const publicCount = templates.filter((t) => t.visibility === 'PUBLIC').length;
  const privateCount = templates.filter((t) => t.visibility === 'PRIVATE').length;

  return (
    <div className="space-y-5 sm:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Templates</h2>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              Create, edit, and publish master designs for your retailer network.
            </p>
          </div>
          <Button className="w-full shrink-0 sm:w-auto" onClick={handleCreate}>
            <Plus className="h-4 w-4" /> New template
          </Button>
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <StatCard label="Total templates" value={templates.length} icon={Layers} />
          <StatCard label="Published" value={publicCount} icon={Globe} accent="success" />
          <StatCard label="Private / draft" value={privateCount} icon={Lock} accent="muted" />
        </div>
      </FadeIn>

      <FadeIn delay={0.08}>
        <div className="sticky top-0 z-[30] -mx-3 space-y-2 bg-background/90 px-3 py-2 backdrop-blur-md sm:-mx-4 sm:px-4 md:-mx-8 md:px-8">
          <div className="flex gap-1.5 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {visibilityFilters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setVisibilityFilter(f)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-xs transition-colors sm:px-3.5 sm:py-1.5 sm:text-sm',
                  visibilityFilter === f
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground',
                )}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:justify-end md:overflow-visible">
            <select
              aria-label="Filter by audience"
              className={filterSelectClass}
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value as AudienceFilter)}
            >
              <option value="ALL">All audiences</option>
              <option value="ALL_RETAILERS">All retailers</option>
              <option value="GROUPS">By group</option>
            </select>
            <select
              aria-label="Filter by group"
              className={cn(filterSelectClass, 'min-w-[7.5rem] sm:min-w-[9.5rem]')}
              value={groupFilterId}
              onChange={(e) => setGroupFilterId(e.target.value)}
            >
              <option value="ALL">All groups</option>
              {retailerGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort templates"
              className={filterSelectClass}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
            >
              <option value="updated_desc">Newest</option>
              <option value="updated_asc">Oldest</option>
              <option value="name_asc">Name A–Z</option>
            </select>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 shrink-0 px-2.5 text-xs sm:text-sm"
                onClick={clearFilters}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </FadeIn>

      {isLoading ? (
        <SkeletonTable rows={8} columns={6} minWidth="min-w-[720px]" />
      ) : isError ? (
        <BrandEmptyState
          title="Could not load templates"
          description={getErrorMessage(error)}
          action={
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      ) : !filtered.length ? (
        <BrandEmptyState
          title="No Templates Yet"
          description={
            templates.length === 0
              ? 'Create your first template and share it with retailers.'
              : 'No templates match your current filters. Try adjusting search, visibility, or audience filters.'
          }
          action={
            templates.length === 0 ? (
              <Button onClick={handleCreate}>
                <Plus className="h-4 w-4" /> Create your first template
              </Button>
            ) : undefined
          }
        />
      ) : (
        <FadeIn delay={0.1}>
          <Surface padding="none" className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-3 py-3 sm:px-4">
              <p className="text-sm text-muted-foreground">
                {filtered.length} template{filtered.length === 1 ? '' : 's'}
              </p>
            </div>

            {/* Mobile / tablet portrait: card list */}
            <div className="divide-y divide-border/60 lg:hidden">
              {paginatedItems.map((t) => (
                <TemplateMobileCard
                  key={t.id}
                  template={t}
                  onEdit={() => handleEdit(t)}
                  onPreview={() => previewMutation.mutate(t.id)}
                  onAudienceView={() => setAudienceViewTarget(t)}
                  onPublishTarget={(groupIds) => {
                    setPublishTarget(t);
                    setSelectedGroupIds(groupIds);
                  }}
                  onDelete={() => setDeleteTarget(t)}
                  onPublish={(payload) => publishMutation.mutate(payload)}
                />
              ))}
            </div>

            {/* Desktop: table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Template</th>
                    <th className="px-4 py-3 font-medium">Caption</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Published to</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedItems.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => previewMutation.mutate(t.id)}
                      className="cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40"
                    >
                      <td className="px-4 py-2.5 align-middle">
                        <div className="flex min-h-[2.75rem] items-center gap-3">
                          <TemplateThumbnail template={t} />
                          <span
                            className="line-clamp-2 max-w-[min(280px,28vw)] font-medium leading-snug"
                            title={t.name}
                          >
                            {t.name}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-2.5 align-middle text-muted-foreground" title={t.caption || undefined}>
                        {t.caption || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 align-middle">
                        <Badge variant={t.visibility === 'PUBLIC' ? 'success' : 'accent'}>
                          {t.visibility === 'PUBLIC' ? 'Published' : 'Private'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 align-middle">
                        <TemplatePublishAudience
                          template={t}
                          onClick={() => setAudienceViewTarget(t)}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 align-middle text-muted-foreground">
                        {new Date(t.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5 align-middle" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <TemplateActions
                            template={t}
                            onEdit={() => handleEdit(t)}
                            onPreview={() => previewMutation.mutate(t.id)}
                            onPublishTarget={(groupIds) => {
                              setPublishTarget(t);
                              setSelectedGroupIds(groupIds);
                            }}
                            onDelete={() => setDeleteTarget(t)}
                            onPublish={(payload) => publishMutation.mutate(payload)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-3 pb-4 sm:px-4">
              <ListPagination {...pagination} noun="templates" onPageChange={setPage} />
            </div>
          </Surface>
        </FadeIn>
      )}

      {preview && (
        <TemplatePreviewDialog
          preview={preview}
          onClose={() => setPreview(null)}
          footer={
            <>
              <Button
                className="w-full sm:flex-1"
                onClick={() => {
                  handleEdit(preview.template);
                  setPreview(null);
                }}
              >
                <Pencil className="h-4 w-4" /> Edit template
              </Button>
              <Button className="w-full sm:w-auto" variant="outline" onClick={() => setPreview(null)}>
                Close
              </Button>
            </>
          }
        />
      )}

      {publishTarget && (
        <div
          className="fixed inset-0 z-50 flex animate-fade-in-up items-end justify-center bg-background/80 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setPublishTarget(null)}
        >
          <Surface
            padding="lg"
            className="relative flex max-h-[min(90dvh,36rem)] w-full max-w-lg flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="shrink-0 text-lg font-semibold">Publish to groups</h3>
            <p className="mt-1 shrink-0 text-sm text-muted-foreground">
              Select one or multiple groups for <span className="font-medium">{publishTarget.name}</span>.
            </p>
            <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-72">
              {retailerGroups.map((group) => {
                const checked = selectedGroupIds.includes(group.id);
                return (
                  <label key={group.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: group.color || '#8B5CF6' }} />
                      {group.name}
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedGroupIds((prev) =>
                          e.target.checked ? [...prev, group.id] : prev.filter((id) => id !== group.id),
                        )
                      }
                    />
                  </label>
                );
              })}
              {!retailerGroups.length && (
                <p className="text-sm text-muted-foreground">No groups available. Create groups in Retailers page.</p>
              )}
            </div>
            <div className="mt-4 shrink-0 border-t border-border/60 pt-4">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:flex-wrap sm:justify-end">
                <Button
                  variant="ghost"
                  className="col-span-2 w-full sm:col-span-1 sm:mr-auto sm:w-auto"
                  onClick={() => setPublishTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  className="min-w-0 w-full text-xs sm:w-auto sm:text-sm"
                  onClick={() => {
                    publishMutation.mutate({ id: publishTarget.id, visibility: 'PUBLIC', groupIds: [] });
                    setPublishTarget(null);
                  }}
                >
                  Publish to all
                </Button>
                <Button
                  className="min-w-0 w-full text-xs sm:w-auto sm:text-sm"
                  disabled={publishMutation.isPending}
                  onClick={() => {
                    publishMutation.mutate({
                      id: publishTarget.id,
                      visibility: 'PUBLIC',
                      groupIds: selectedGroupIds,
                    });
                    setPublishTarget(null);
                  }}
                >
                  {publishMutation.isPending ? 'Publishing…' : 'Publish selected'}
                </Button>
              </div>
            </div>
          </Surface>
        </div>
      )}

      <Dialog open={Boolean(audienceViewTarget)} onOpenChange={(open) => !open && setAudienceViewTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Published to</DialogTitle>
            <DialogDescription>
              {audienceViewTarget?.publishScope === 'GROUPS'
                ? `Groups assigned to "${audienceViewTarget.name}".`
                : `"${audienceViewTarget?.name}" is published to all retailers in your network.`}
            </DialogDescription>
          </DialogHeader>
          {audienceViewTarget?.publishScope === 'GROUPS' ? (
            <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto">
              {(audienceViewTarget.targetGroups ?? []).map(({ group }) => (
                <div
                  key={group.id}
                  className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                  style={{
                    borderColor: group.color ? `${group.color}55` : undefined,
                    backgroundColor: group.color ? `${group.color}12` : undefined,
                  }}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: group.color || 'currentColor' }}
                  />
                  <span className="font-medium">{group.name}</span>
                  {group.members !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {group.members.length} retailer{group.members.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              ))}
              {!(audienceViewTarget.targetGroups ?? []).length && (
                <p className="text-sm text-muted-foreground">No groups selected.</p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-sm">
              <Users className="h-4 w-4 text-muted-foreground" />
              All retailers
            </div>
          )}
          <div className="flex justify-end pt-2">
            <Button variant="ghost" onClick={() => setAudienceViewTarget(null)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete template?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" will be permanently removed. This action cannot be undone.`
                : 'This template will be permanently removed. This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" disabled={deleteMutation.isPending} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!deleteTarget || deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete template'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'default',
}: {
  label: string;
  value: number;
  icon: typeof Layers;
  accent?: 'default' | 'success' | 'muted';
}) {
  return (
    <Surface padding="sm" className="flex flex-col items-center gap-1.5 p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10',
          accent === 'success' && 'bg-emerald-500/15 text-emerald-400',
          accent === 'muted' && 'bg-secondary text-muted-foreground',
          accent === 'default' && 'bg-primary/15 text-primary',
        )}
      >
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-lg font-semibold leading-none sm:text-2xl">{value}</p>
        <p className="mt-1 text-[10px] leading-snug text-muted-foreground sm:text-xs">{label}</p>
      </div>
    </Surface>
  );
}

function TemplateActions({
  template,
  onEdit,
  onPreview,
  onPublishTarget,
  onDelete,
  onPublish,
  layout = 'row',
}: {
  template: TemplateListItem;
  onEdit: () => void;
  onPreview: () => void;
  onPublishTarget: (groupIds: string[]) => void;
  onDelete: () => void;
  onPublish: (payload: { id: string; visibility: 'PUBLIC' | 'PRIVATE'; groupIds?: string[] }) => void;
  layout?: 'row' | 'stack';
}) {
  return (
    <div className={cn('flex items-center gap-1', layout === 'stack' && 'w-full justify-end')}>
      <Button size="sm" variant="ghost" onClick={onEdit}>
        <Pencil className="h-3.5 w-3.5" />
        <span className="sr-only sm:not-sr-only sm:ml-1.5">Edit</span>
      </Button>
      <Button size="sm" variant="ghost" onClick={onPreview} aria-label="Preview template">
        <Eye className="h-3.5 w-3.5" />
      </Button>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0" aria-label="More actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            className="z-50 min-w-[160px] rounded-xl border border-border bg-popover p-1 shadow-lg"
          >
            {template.visibility === 'PRIVATE' ? (
              <DropdownMenu.Item
                className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                onSelect={() => onPublishTarget([])}
              >
                Publish (choose groups)
              </DropdownMenu.Item>
            ) : (
              <>
                <DropdownMenu.Item
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                  onSelect={() => onPublish({ id: template.id, visibility: 'PUBLIC', groupIds: [] })}
                >
                  Publish to all retailers
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                  onSelect={() =>
                    onPublishTarget((template.targetGroups ?? []).map((g) => g.group.id))
                  }
                >
                  Publish to selected groups
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                  onSelect={() => onPublish({ id: template.id, visibility: 'PRIVATE' })}
                >
                  Make private
                </DropdownMenu.Item>
              </>
            )}
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              className="cursor-pointer rounded-lg px-3 py-2 text-sm text-destructive outline-none hover:bg-destructive/10"
              onSelect={onDelete}
            >
              <Trash2 className="mr-2 inline h-3.5 w-3.5" /> Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

function TemplateMobileCard({
  template,
  onEdit,
  onPreview,
  onAudienceView,
  onPublishTarget,
  onDelete,
  onPublish,
}: {
  template: TemplateListItem;
  onEdit: () => void;
  onPreview: () => void;
  onAudienceView: () => void;
  onPublishTarget: (groupIds: string[]) => void;
  onDelete: () => void;
  onPublish: (payload: { id: string; visibility: 'PUBLIC' | 'PRIVATE'; groupIds?: string[] }) => void;
}) {
  return (
    <article
      className="cursor-pointer px-3 py-4 transition-colors hover:bg-accent/30 sm:px-4"
      onClick={onPreview}
    >
      <div className="flex gap-3">
        <TemplateThumbnail template={template} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-medium leading-snug">{template.name}</h3>
              {template.caption ? (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{template.caption}</p>
              ) : null}
            </div>
            <Badge variant={template.visibility === 'PUBLIC' ? 'success' : 'accent'} className="shrink-0">
              {template.visibility === 'PUBLIC' ? 'Published' : 'Private'}
            </Badge>
          </div>

          <div className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Updated {new Date(template.updatedAt).toLocaleDateString()}</span>
            </div>
            {template.visibility === 'PUBLIC' && (
              <div className="text-foreground">
                <TemplatePublishAudience template={template} onClick={onAudienceView} />
              </div>
            )}
          </div>

          <div className="mt-3 border-t border-border/50 pt-3" onClick={(e) => e.stopPropagation()}>
            <TemplateActions
              template={template}
              onEdit={onEdit}
              onPreview={onPreview}
              onPublishTarget={onPublishTarget}
              onDelete={onDelete}
              onPublish={onPublish}
              layout="stack"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
