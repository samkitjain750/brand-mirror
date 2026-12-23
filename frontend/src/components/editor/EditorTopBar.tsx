import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Undo2, Redo2, Eye, Save, ChevronLeft, Send, Download } from 'lucide-react';
import { templateEditorUrl, TEMPLATE_ID_SEARCH_PARAM } from '@/features/editor/utils/editorRoutes';
import { sanitizeEditorJsonForSave } from '@/features/editor/utils/sanitizeEditorJsonForSave';
import { useEditorStore } from '@/store/editorStore';
import { retailersApi, templatesApi } from '@/services';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { AUTOSAVE_MS } from '@/features/editor/constants';
import { useTemplatePersistence } from '@/features/editor/hooks/useTemplatePersistence';
import { useUnsavedEditorChanges } from '@/features/editor/hooks/useUnsavedEditorChanges';
import { cn } from '@/lib/utils';
import {
  getPreviewExportOptions,
  type PreviewExportFormat,
} from '@/features/editor/utils/previewExportFormats';

export function EditorTopBar({
  isExporting = false,
  onExport,
}: {
  isExporting?: boolean;
  onExport?: (format: PreviewExportFormat) => void;
} = {}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishName, setPublishName] = useState('');
  const [publishCaption, setPublishCaption] = useState('');
  const [publishFieldErrors, setPublishFieldErrors] = useState<{ name?: string; caption?: string }>({});
  const [leaveOpen, setLeaveOpen] = useState(false);
  const skipLeaveGuardRef = useRef(false);
  const { isDirty, markSaved } = useUnsavedEditorChanges();
  const [publishVisibility, setPublishVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [publishScope, setPublishScope] = useState<'ALL' | 'GROUPS'>('ALL');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const {
    templateName,
    templateCaption,
    templateId,
    isPreviewMode,
    editorJson,
    zoom,
    setTemplateMeta,
    setPreviewMode,
    setGridSize,
    undo,
    redo,
    canUndo,
    canRedo,
    draftStatus,
    lastDraftSavedAt,
    resetEditor,
    backgroundImage,
  } = useEditorStore();

  const exportOptions = getPreviewExportOptions(editorJson.backgroundType);

  const { saveDraftMutation, publishMutation } = useTemplatePersistence();

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (skipLeaveGuardRef.current || !isDirty()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const exitEditor = () => {
    skipLeaveGuardRef.current = true;
    resetEditor();
    navigate('/manufacturer/templates');
  };

  const handleBack = () => {
    if (!isDirty()) {
      exitEditor();
      return;
    }
    setLeaveOpen(true);
  };

  const handleLeaveCancel = () => {
    setLeaveOpen(false);
  };

  const handleLeaveWithoutSaving = () => {
    setLeaveOpen(false);
    exitEditor();
  };

  const handleSaveAndLeave = () => {
    if (!templateName.trim()) {
      toast({ title: 'Name required', description: 'Enter a template name before saving.', variant: 'destructive' });
      return;
    }
    saveDraftMutation.mutate(undefined, {
      onSuccess: () => {
        markSaved();
        setLeaveOpen(false);
        exitEditor();
      },
    });
  };

  const { data: retailerGroups = [] } = useQuery({
    queryKey: ['retailer-groups'],
    queryFn: async () => (await retailersApi.getGroups()).data.data,
  });

  const snapshotRef = useRef('');
  useEffect(() => {
    if (!templateId) return;
    const tick = () => {
      const state = useEditorStore.getState();
      const snap = JSON.stringify(state.serializeForSave()) + state.backgroundImage;
      if (snap === snapshotRef.current) return;
      snapshotRef.current = snap;
      if (!state.templateName.trim()) return;
      state.setDraftStatus('saving');
      templatesApi
        .update(templateId, {
          name: state.templateName.trim(),
          caption: state.templateCaption.trim() || undefined,
          backgroundImage: state.backgroundImage || undefined,
          editorJson: sanitizeEditorJsonForSave(state.serializeForSave(), state.backgroundImage),
        })
        .then(() => {
          state.setDraftStatus('saved', new Date().toISOString());
          markSaved();
          if (searchParams.get(TEMPLATE_ID_SEARCH_PARAM) !== templateId) {
            navigate(templateEditorUrl(templateId), { replace: true });
          }
        })
        .catch(() => state.setDraftStatus('error'));
    };
    const id = window.setInterval(tick, AUTOSAVE_MS);
    return () => clearInterval(id);
  }, [templateId, markSaved, navigate, searchParams]);

  const draftLabel =
    draftStatus === 'saving'
      ? 'Saving…'
      : draftStatus === 'saved' && lastDraftSavedAt
        ? `Saved ${new Date(lastDraftSavedAt).toLocaleTimeString()}`
        : draftStatus === 'error'
          ? 'Save failed'
          : templateId
            ? 'Draft'
            : 'Unsaved';

  const isBusy = saveDraftMutation.isPending || publishMutation.isPending;

  const openPublishDialog = () => {
    setPublishName(templateName);
    setPublishCaption(templateCaption);
    setPublishFieldErrors({});
    setPublishOpen(true);
  };

  const handlePublishConfirm = () => {
    const name = publishName.trim();
    const caption = publishCaption.trim();
    const errors: { name?: string; caption?: string } = {};

    if (!name) errors.name = 'Template name is required';
    if (!caption) errors.caption = 'Caption is required to publish';

    if (errors.name || errors.caption) {
      setPublishFieldErrors(errors);
      return;
    }

    setPublishFieldErrors({});
    setTemplateMeta(name, caption, templateId);

    if (publishVisibility === 'PUBLIC' && publishScope === 'GROUPS' && selectedGroupIds.length === 0) {
      toast({ title: 'Select at least one group', variant: 'destructive' });
      return;
    }

    publishMutation.mutate(
      {
        visibility: publishVisibility,
        groupIds: publishVisibility === 'PUBLIC' && publishScope === 'GROUPS' ? selectedGroupIds : [],
        name,
        caption,
      },
      {
        onSuccess: () => {
          toast({ title: 'Template published' });
          setPublishOpen(false);
          skipLeaveGuardRef.current = true;
          resetEditor();
          navigate('/manufacturer/templates');
        },
      },
    );
  };

  return (
    <>
      <header className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
        <Button variant="ghost" size="icon" className="shrink-0" onClick={handleBack}>
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="grid min-w-0 max-w-md flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
            <Input
              placeholder="Template name"
              value={templateName}
              onChange={(e) => setTemplateMeta(e.target.value, templateCaption, templateId)}
              className="h-9 min-w-0 border-transparent bg-secondary/50"
            />
            <Input
              placeholder="Caption (required to publish)"
              value={templateCaption}
              onChange={(e) => setTemplateMeta(templateName, e.target.value, templateId)}
              className="h-9 min-w-0 border-transparent bg-secondary/50"
            />
          </div>
          <span
            className={cn(
              'hidden shrink-0 text-xs xl:inline',
              draftStatus === 'error' ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {draftLabel}
          </span>
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <div className="flex items-center gap-0.5 rounded-xl border border-border p-0.5">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={undo} disabled={!canUndo()}>
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={redo} disabled={!canRedo()}>
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <select
            className="h-8 rounded-lg border border-border bg-background pl-2 pr-7 text-xs"
            value={editorJson.gridSize ?? 16}
            onChange={(e) => setGridSize(Number(e.target.value) as 8 | 16 | 24)}
            title="Grid size"
          >
            <option value={8}>Grid 8</option>
            <option value={16}>Grid 16</option>
            <option value={24}>Grid 24</option>
          </select>
          <span className="min-w-[44px] text-center text-xs font-medium text-muted-foreground">
            {Math.round(zoom * 100)}%
          </span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 border-l border-border/60 pl-2 sm:gap-2 sm:pl-3">
          {isPreviewMode && onExport && exportOptions.length > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-background/40 p-0.5">
              {exportOptions.map((option) => (
                <Button
                  key={option.format}
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  title={option.hint}
                  onClick={() => onExport(option.format)}
                  disabled={isExporting || isBusy || (option.format !== 'png' && option.format !== 'jpeg' && !backgroundImage)}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">
                    {isExporting ? 'Exporting…' : option.label}
                  </span>
                  <span className="lg:hidden">{option.label}</span>
                </Button>
              ))}
            </div>
          )}
          <Button
            variant={isPreviewMode ? 'primary' : 'outline'}
            size="sm"
            className="hidden sm:inline-flex"
            onClick={() => setPreviewMode(!isPreviewMode)}
          >
            <Eye className="h-4 w-4" />
            <span className="hidden lg:inline">{isPreviewMode ? 'Exit preview' : 'Preview'}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              saveDraftMutation.mutate(undefined, {
                onSuccess: () => markSaved(),
              })
            }
            disabled={isBusy}
          >
            <Save className="h-4 w-4" />
            <span>{saveDraftMutation.isPending ? 'Saving…' : 'Save'}</span>
          </Button>
          <Button size="sm" onClick={openPublishDialog} disabled={isBusy}>
            <Send className="h-4 w-4" />
            <span>Publish</span>
          </Button>
        </div>
      </header>

      <Dialog open={leaveOpen} onOpenChange={(open) => !open && handleLeaveCancel()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Save changes before leaving?</DialogTitle>
            <DialogDescription>
              This template has unsaved changes. Save your draft before going back to the gallery, or your
              changes will be lost.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={handleLeaveCancel}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleLeaveWithoutSaving}>
              Don&apos;t save
            </Button>
            <Button onClick={handleSaveAndLeave} disabled={saveDraftMutation.isPending}>
              {saveDraftMutation.isPending ? 'Saving…' : 'Save & leave'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish template</DialogTitle>
            <DialogDescription>Choose visibility and where this template should be sent.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="space-y-1.5">
                <label htmlFor="publish-template-name" className="text-sm font-medium">
                  Template name
                </label>
                <Input
                  id="publish-template-name"
                  value={publishName}
                  placeholder="e.g. Summer Sale Banner"
                  onChange={(e) => {
                    setPublishName(e.target.value);
                    if (publishFieldErrors.name) {
                      setPublishFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                />
                {publishFieldErrors.name && (
                  <p className="text-xs text-destructive">{publishFieldErrors.name}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label htmlFor="publish-template-caption" className="text-sm font-medium">
                  Caption
                </label>
                <Input
                  id="publish-template-caption"
                  value={publishCaption}
                  placeholder="Short description retailers will see"
                  onChange={(e) => {
                    setPublishCaption(e.target.value);
                    if (publishFieldErrors.caption) {
                      setPublishFieldErrors((prev) => ({ ...prev, caption: undefined }));
                    }
                  }}
                />
                {publishFieldErrors.caption && (
                  <p className="text-xs text-destructive">{publishFieldErrors.caption}</p>
                )}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Visibility</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPublishVisibility('PUBLIC')}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-sm',
                    publishVisibility === 'PUBLIC'
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground',
                  )}
                >
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setPublishVisibility('PRIVATE')}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-sm',
                    publishVisibility === 'PRIVATE'
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground',
                  )}
                >
                  Private
                </button>
              </div>
            </div>

            {publishVisibility === 'PUBLIC' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-2 text-sm font-medium">Send to</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPublishScope('ALL')}
                      className={cn(
                        'rounded-lg border px-3 py-2 text-sm',
                        publishScope === 'ALL'
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground',
                      )}
                    >
                      All retailers
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublishScope('GROUPS')}
                      className={cn(
                        'rounded-lg border px-3 py-2 text-sm',
                        publishScope === 'GROUPS'
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground',
                      )}
                    >
                      Selected groups
                    </button>
                  </div>
                </div>

                {publishScope === 'GROUPS' && (
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border/60 p-2">
                    {retailerGroups.map((group) => {
                      const checked = selectedGroupIds.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-accent/40"
                        >
                          <span>{group.name}</span>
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
                      <p className="p-2 text-xs text-muted-foreground">
                        No groups found. Create groups from Retailers page.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPublishOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handlePublishConfirm} disabled={publishMutation.isPending}>
                {publishMutation.isPending ? 'Publishing…' : 'Publish'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
