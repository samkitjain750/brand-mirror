import { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Type,
  Image as ImageIcon,
  MapPin,
  Layers,
  Search,
  ChevronDown,
  Plus,
  Square,
} from 'lucide-react';
import { Button } from '@/components/primitives/Button';
import { InsertPanel } from '../panels/InsertPanel';
import { SavedLayoutsSidebar } from '../panels/SavedLayoutsPanel';
import { useEditorStore } from '../store/editorStore';
import { BACKGROUND_LAYER_ID } from '../constants';
import { cn } from '@/lib/utils';
import type { EditorPlaceholder, PlaceholderType } from '@/types';

const typeIcons: Record<PlaceholderType, typeof Type> = {
  MFG_LOGO: ImageIcon,
  RET_LOGO: ImageIcon,
  MFG_ADDRESS: MapPin,
  RET_ADDRESS: MapPin,
  TEXT: Type,
  IMAGE: ImageIcon,
  SHAPE: Square,
};

function layerLabel(p: EditorPlaceholder) {
  return p.name || p.text || p.type.replace(/_/g, ' ');
}

function SortableLayerRow({
  layer,
  selected,
  selectedIds,
  meta,
  onSelect,
  onToggleVisibility,
  onToggleLock,
  renamingId,
  onRename,
  onStartRename,
}: {
  layer: EditorPlaceholder;
  selected: boolean;
  meta?: { locked?: boolean; hidden?: boolean };
  selectedIds: string[];
  onSelect: (id: string, multi: boolean) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  renamingId: string | null;
  onRename: (id: string, name: string) => void;
  onStartRename: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: layer.id,
  });
  const Icon = typeIcons[layer.type] || Type;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex h-8 items-center gap-1 rounded-md px-1 text-sm transition-colors',
        selected ? 'bg-primary/15 text-primary' : 'hover:bg-accent/60',
        meta?.hidden && 'opacity-40',
        isDragging && 'z-10 bg-accent shadow-md',
      )}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, input')) return;
        const multi = e.shiftKey || e.metaKey || e.ctrlKey;
        if (multi) {
          onSelect(layer.id, true);
        } else if (!selectedIds.includes(layer.id)) {
          onSelect(layer.id, false);
        }
      }}
    >
      <button
        type="button"
        className="cursor-grab touch-none rounded p-0.5 text-muted-foreground/50 hover:text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
      >
        <span className="text-[10px] leading-none">⠿</span>
      </button>
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      {renamingId === layer.id ? (
        <input
          className="min-w-0 flex-1 select-text rounded border border-border bg-background px-1 py-0.5 text-xs"
          defaultValue={layerLabel(layer)}
          autoFocus
          onBlur={(e) => onRename(layer.id, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRename(layer.id, (e.target as HTMLInputElement).value);
            if (e.key === 'Escape') onStartRename('');
          }}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span
          className="min-w-0 flex-1 truncate text-xs"
          onDoubleClick={(e) => {
            e.stopPropagation();
            onStartRename(layer.id);
          }}
        >
          {layerLabel(layer)}
        </span>
      )}
      <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          className="rounded p-0.5 hover:bg-secondary"
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisibility(layer.id);
          }}
        >
          {meta?.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        </button>
        <button
          type="button"
          className="rounded p-0.5 hover:bg-secondary"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLock(layer.id);
          }}
        >
          {meta?.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
}

export function LayersPanel() {
  const {
    editorJson,
    backgroundImage,
    selectedIds,
    layerMeta,
    selectLayer,
    toggleLayerLock,
    toggleLayerVisibility,
    commitHistory,
    reorderLayers,
    renameLayer,
  } = useEditorStore();

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const [insertOpen, setInsertOpen] = useState(false);
  const insertButtonRef = useRef<HTMLButtonElement>(null);
  const [insertAnchor, setInsertAnchor] = useState<DOMRect | null>(null);
  const layers = useMemo(
    () =>
      [...editorJson.placeholders]
        .reverse()
        .filter((l) => layerLabel(l).toLowerCase().includes(query.toLowerCase())),
    [editorJson.placeholders, query],
  );
  const layerIds = layers.map((l) => l.id);
  const elementCount = editorJson.placeholders.length + (backgroundImage ? 1 : 0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = layerIds.indexOf(String(active.id));
    const newIndex = layerIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    commitHistory();
    const from = editorJson.placeholders.length - 1 - oldIndex;
    const to = editorJson.placeholders.length - 1 - newIndex;
    reorderLayers(from, to);
  };

  const handleRename = (id: string, name: string) => {
    renameLayer(id, name.trim() || layerLabel(editorJson.placeholders.find((p) => p.id === id)!));
    setRenamingId(null);
  };

  return (
    <aside className="relative flex w-[260px] shrink-0 flex-col border-r border-border bg-surface">
      <div className="shrink-0 border-b border-border/60 p-2">
        <Button
          ref={insertButtonRef}
          variant="outline"
          size="sm"
          className="h-8 w-full justify-center gap-1.5"
          onClick={() => {
            if (insertOpen) {
              setInsertOpen(false);
              return;
            }
            const rect = insertButtonRef.current?.getBoundingClientRect() ?? null;
            setInsertAnchor(rect);
            setInsertOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Insert
        </Button>
      </div>

      <InsertPanel
        open={insertOpen}
        anchorRect={insertAnchor}
        excludeRef={insertButtonRef}
        onClose={() => setInsertOpen(false)}
      />

      <SavedLayoutsSidebar />

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-2 pt-2">
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-md px-1.5 py-1 transition-colors hover:bg-accent/50"
            onClick={() => setCollapsed((v) => !v)}
          >
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Layers className="h-3.5 w-3.5" />
              Layers
              <span className="font-normal tabular-nums text-muted-foreground/70">{elementCount}</span>
            </span>
            <ChevronDown
              className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', collapsed && '-rotate-90')}
            />
          </button>
        </div>

        {!collapsed && (
          <>
            <div className="relative shrink-0 px-2 pb-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search layers…"
                className="h-8 w-full select-text rounded-md border-0 bg-accent/40 pl-8 pr-2 text-xs outline-none ring-1 ring-transparent focus:bg-accent/60 focus:ring-primary/30"
              />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-2 scrollbar-thin">
              {backgroundImage && (
                <div
                  className={cn(
                    'mb-0.5 flex h-8 items-center gap-1.5 rounded-md px-2 text-xs transition-colors',
                    selectedIds.includes(BACKGROUND_LAYER_ID)
                      ? 'bg-primary/15 text-primary'
                      : 'hover:bg-accent/60',
                  )}
                  onClick={() => selectLayer(BACKGROUND_LAYER_ID)}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">Background</span>
                  <Lock className="h-3 w-3 text-muted-foreground/60" />
                </div>
              )}

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={layerIds} strategy={verticalListSortingStrategy}>
                  {layers.map((layer) => (
                    <SortableLayerRow
                      key={layer.id}
                      layer={layer}
                      selected={selectedIds.includes(layer.id)}
                      selectedIds={selectedIds}
                      meta={layerMeta[layer.id]}
                      onSelect={selectLayer}
                      onToggleVisibility={toggleLayerVisibility}
                      onToggleLock={toggleLayerLock}
                      renamingId={renamingId}
                      onRename={handleRename}
                      onStartRename={setRenamingId}
                    />
                  ))}
                </SortableContext>
              </DndContext>

              {!layers.length && !backgroundImage && (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">No layers yet.</p>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
