import { useCallback, useEffect, useState } from 'react';
import { BookmarkPlus, ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useEditorStore } from '../store/editorStore';
import { toast } from '@/components/ui/use-toast';
import { Button } from '@/components/primitives/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  type ElementLayoutPreset,
  loadCustomPresets,
  placeholdersToTemplates,
  presetElementSummary,
  renameCustomPreset,
  saveCustomPresets,
  upsertCustomPreset,
} from '../utils/elementLayoutPresets';
import { LayoutPresetPreview, LayoutPresetPreviewFromPreset } from '../components/LayoutPresetPreview';

export function SavedLayoutsSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex max-h-[220px] shrink-0 flex-col border-b border-border/60">
      <div className="shrink-0 px-2 pt-2">
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-md px-1.5 py-1 transition-colors hover:bg-accent/50"
          onClick={() => setCollapsed((v) => !v)}
        >
          <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <BookmarkPlus className="h-3.5 w-3.5" />
            Saved Layouts
          </span>
          <ChevronDown
            className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', collapsed && '-rotate-90')}
          />
        </button>
      </div>

      {!collapsed && (
        <SavedLayoutsList className="min-h-0 flex-1 overflow-y-auto px-1 pb-2 scrollbar-thin" />
      )}
    </div>
  );
}

export function SavedLayoutsList({
  className,
  onApplied,
}: {
  className?: string;
  onApplied?: () => void;
}) {
  const manufacturerId = useAuthStore((s) => s.user?.manufacturer?.id ?? 'default');
  const { editorJson, backgroundImage, applyElementLayoutPreset } = useEditorStore();
  const [presetName, setPresetName] = useState('');
  const [customPresets, setCustomPresets] = useState<ElementLayoutPreset[]>(() =>
    loadCustomPresets(manufacturerId),
  );
  const [pendingPreset, setPendingPreset] = useState<ElementLayoutPreset | null>(null);
  const [presetToDelete, setPresetToDelete] = useState<ElementLayoutPreset | null>(null);
  const [presetToRename, setPresetToRename] = useState<ElementLayoutPreset | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const refreshCustom = useCallback(() => {
    setCustomPresets(loadCustomPresets(manufacturerId));
  }, [manufacturerId]);

  useEffect(() => {
    if (presetToRename) {
      setRenameDraft(presetToRename.name);
    }
  }, [presetToRename]);

  const confirmApply = (preset: ElementLayoutPreset) => {
    applyElementLayoutPreset(preset.placeholders);
    toast({ title: `Applied: ${preset.name}` });
    setPendingPreset(null);
    onApplied?.();
  };

  const applyPreset = (preset: ElementLayoutPreset) => {
    if (editorJson.placeholders.length > 0) {
      setPendingPreset(preset);
      return;
    }
    confirmApply(preset);
  };

  const saveCurrent = () => {
    const name = presetName.trim();
    if (!name) {
      toast({ title: 'Enter a layout name', variant: 'destructive' });
      return;
    }
    if (editorJson.placeholders.length === 0) {
      toast({ title: 'Add elements to the canvas first', variant: 'destructive' });
      return;
    }
    const preset: ElementLayoutPreset = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      name,
      description: `${editorJson.placeholders.length} elements`,
      placeholders: placeholdersToTemplates(editorJson.placeholders),
      createdAt: new Date().toISOString(),
    };
    const { presets, updated } = upsertCustomPreset(manufacturerId, preset);
    setCustomPresets(presets);
    setPresetName('');
    toast({
      title: updated ? 'Layout updated' : 'Layout saved',
      description: name,
    });
  };

  const confirmDelete = () => {
    if (!presetToDelete) return;
    saveCustomPresets(
      manufacturerId,
      loadCustomPresets(manufacturerId).filter((p) => p.id !== presetToDelete.id),
    );
    refreshCustom();
    setPresetToDelete(null);
    toast({ title: 'Layout removed', description: presetToDelete.name });
  };

  const confirmRename = () => {
    if (!presetToRename) return;
    const result = renameCustomPreset(manufacturerId, presetToRename.id, renameDraft);
    if (!result.ok) {
      toast({
        title: result.error ?? 'Could not rename layout',
        variant: 'destructive',
      });
      return;
    }
    setCustomPresets(result.presets);
    setPresetToRename(null);
    toast({ title: 'Layout renamed', description: renameDraft.trim() });
  };

  const allPresets = customPresets;

  return (
    <>
      <div className={className}>
        <div className="mb-1.5 flex gap-1 px-1">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Save layout…"
            className="h-7 min-w-0 flex-1 select-text rounded-md border-0 bg-accent/40 px-2 text-[11px] outline-none ring-1 ring-transparent focus:ring-primary/30"
            onKeyDown={(e) => e.key === 'Enter' && saveCurrent()}
          />
          <button
            type="button"
            onClick={saveCurrent}
            className="flex h-7 shrink-0 items-center gap-1 rounded-md bg-primary px-2 text-[10px] font-medium text-primary-foreground hover:bg-primary/90"
            title="Save current layout"
          >
            <BookmarkPlus className="h-3 w-3" />
            Save
          </button>
        </div>
        {allPresets.map((preset) => (
          <LayoutPresetRow
            key={preset.id}
            preset={preset}
            onApply={() => applyPreset(preset)}
            onRename={() => setPresetToRename(preset)}
            onDelete={() => setPresetToDelete(preset)}
            compact
          />
        ))}
      </div>

      <Dialog open={pendingPreset !== null} onOpenChange={(open) => !open && setPendingPreset(null)}>
        <DialogContent className="fixed inset-0 z-50 flex h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none">
          <DialogHeader className="shrink-0 space-y-1 border-b border-border/60 px-6 py-4 text-left">
            <DialogTitle>Replace current layout?</DialogTitle>
            <DialogDescription>
              {pendingPreset && (
                <>
                  This will replace the current{' '}
                  <span className="font-medium text-foreground">{editorJson.placeholders.length}</span>{' '}
                  element{editorJson.placeholders.length === 1 ? '' : 's'} with{' '}
                  <span className="font-medium text-foreground">&ldquo;{pendingPreset.name}&rdquo;</span>.
                  Your existing elements will be removed.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {pendingPreset && (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-2 md:p-6">
              <LayoutPresetPreview
                placeholders={placeholdersToTemplates(editorJson.placeholders)}
                editorJson={editorJson}
                backgroundImage={backgroundImage}
                label="Current layout"
                fill
                className="min-h-0"
              />
              <LayoutPresetPreviewFromPreset
                preset={pendingPreset}
                editorJson={editorJson}
                backgroundImage={backgroundImage}
                label="New layout"
                fill
                className="min-h-0"
              />
            </div>
          )}

          <div className="flex shrink-0 justify-end gap-2 border-t border-border/60 px-6 py-4">
            <Button variant="ghost" onClick={() => setPendingPreset(null)}>
              Cancel
            </Button>
            <Button onClick={() => pendingPreset && confirmApply(pendingPreset)}>
              Replace layout
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={presetToDelete !== null} onOpenChange={(open) => !open && setPresetToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete saved layout?</DialogTitle>
            <DialogDescription>
              {presetToDelete && (
                <>
                  &ldquo;{presetToDelete.name}&rdquo; will be permanently removed. This cannot be undone.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPresetToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete layout
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={presetToRename !== null} onOpenChange={(open) => !open && setPresetToRename(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rename layout</DialogTitle>
            <DialogDescription>Choose a new name for this saved layout.</DialogDescription>
          </DialogHeader>
          <input
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            className="h-9 w-full select-text rounded-md border border-border bg-background px-3 text-sm outline-none ring-primary/30 focus:ring-2"
            placeholder="Layout name"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmRename();
            }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPresetToRename(null)}>
              Cancel
            </Button>
            <Button onClick={confirmRename} disabled={!renameDraft.trim()}>
              Save name
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function LayoutPresetRow({
  preset,
  onApply,
  onRename,
  onDelete,
  compact = false,
}: {
  preset: ElementLayoutPreset;
  onApply: () => void;
  onRename: () => void;
  onDelete: () => void;
  compact?: boolean;
}) {
  const summary = preset.description || presetElementSummary(preset);
  const count = preset.placeholders.length;

  return (
    <div className="group relative flex h-8 items-center gap-0.5 rounded-md px-1.5 transition-colors hover:bg-accent/70">
      <button
        type="button"
        onClick={onApply}
        title={compact ? `${preset.name} — ${summary}` : undefined}
        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
      >
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-muted/80 text-[9px] font-semibold text-muted-foreground">
          {count}
        </div>
        <p className="min-w-0 flex-1 truncate text-xs font-medium">{preset.name}</p>
        {!compact && (
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {count} element{count === 1 ? '' : 's'}
          </span>
        )}
      </button>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={onRename}
          className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          aria-label="Rename layout"
          title="Rename layout"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-0.5 text-muted-foreground hover:text-destructive"
          aria-label="Delete layout"
          title="Delete layout"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      {!compact && (
        <div className="pointer-events-none absolute left-full top-0 z-50 ml-2 hidden w-52 rounded-lg border border-border/80 bg-popover p-2.5 text-[10px] leading-relaxed text-muted-foreground shadow-xl group-hover:block">
          <p className="mb-1 font-medium text-foreground">{preset.name}</p>
          <p>{summary}</p>
        </div>
      )}
    </div>
  );
}
