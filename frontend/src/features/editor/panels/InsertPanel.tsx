import { useEffect, useRef, useState } from 'react';
import { Braces, Image as ImageIcon, Shapes, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorStore } from '../store/editorStore';
import { toast } from '@/components/ui/use-toast';
import { VariablesList } from './VariablesPanel';
import { assetsApi } from '@/services';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

import { SHAPE_PRESETS } from '../utils/shapes';
import { ShapeInsertThumb } from '../components/ShapeInsertThumb';

type InsertTab = 'variables' | 'images' | 'shapes';

const TABS: { id: InsertTab; label: string; icon: typeof Braces }[] = [
  { id: 'variables', label: 'Variables', icon: Braces },
  { id: 'images', label: 'Images', icon: ImageIcon },
  { id: 'shapes', label: 'Shapes', icon: Shapes },
];

interface InsertPanelProps {
  open: boolean;
  anchorRect: DOMRect | null;
  onClose: () => void;
  excludeRef?: React.RefObject<HTMLElement | null>;
}

export function InsertPanel({ open, anchorRect, onClose, excludeRef }: InsertPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<InsertTab>('variables');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onPointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (excludeRef?.current?.contains(target)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointer);
    };
  }, [open, onClose, excludeRef]);

  if (!open || !anchorRect) return null;

  const panelHeight = Math.min(480, window.innerHeight * 0.7);
  const top = Math.min(Math.max(8, anchorRect.top), window.innerHeight - panelHeight - 8);
  const left = anchorRect.right + 8;

  return (
    <div
      ref={panelRef}
      className="editor-ui fixed z-50 flex h-[min(480px,70vh)] w-[340px] select-none overflow-hidden rounded-xl border border-border/80 bg-popover shadow-2xl shadow-black/40"
      style={{ top, left }}
    >
      <nav className="flex w-[108px] shrink-0 flex-col border-r border-border/60 bg-muted/20 py-2">
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="text-xs font-semibold text-foreground">Insert</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'mx-1.5 flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors',
              tab === id
                ? 'bg-accent font-medium text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="leading-tight">{label}</span>
          </button>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {tab === 'variables' && <VariablesList className="min-h-0 flex-1 pt-2" compact onInserted={onClose} />}
        {tab === 'images' && <ImagesInsertTab onClose={onClose} />}
        {tab === 'shapes' && <ShapesInsertTab onClose={onClose} />}
      </div>
    </div>
  );
}

function PanelHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="shrink-0 border-b border-border/50 px-3 py-2.5">
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>}
    </div>
  );
}

function ShapesInsertTab({ onClose }: { onClose: () => void }) {
  const { addPlaceholder } = useEditorStore();
  const count = useEditorStore((s) => s.editorJson.placeholders.length);

  const insertShape = (preset: (typeof SHAPE_PRESETS)[number]) => {
    addPlaceholder({
      id: `ph-${crypto.randomUUID().slice(0, 8)}`,
      type: 'SHAPE',
      x: 18 + (count % 4) * 4,
      y: 18 + (count % 4) * 4,
      width: preset.width,
      height: preset.height,
      name: preset.name,
      styles: { ...preset.styles },
    });
    toast({ title: `${preset.label} added` });
    onClose();
  };

  return (
    <>
      <PanelHeader title="Shapes" description="Add rectangles, circles, or lines to your design." />
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5 scrollbar-thin">
        {SHAPE_PRESETS.map((preset) => (
          <InsertActionRow
            key={preset.kind}
            label={preset.label}
            meta="Shape"
            thumb={<ShapeInsertThumb kind={preset.kind} />}
            onClick={() => insertShape(preset)}
          />
        ))}
      </div>
    </>
  );
}

function ImagesInsertTab({ onClose }: { onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { editorAssets, addEditorAsset, addPlaceholder } = useEditorStore();
  const count = useEditorStore((s) => s.editorJson.placeholders.length);

  const addImage = (url: string, name: string) => {
    addPlaceholder({
      id: `ph-${crypto.randomUUID().slice(0, 8)}`,
      type: 'IMAGE',
      x: 22 + (count % 4) * 3,
      y: 22 + (count % 4) * 3,
      width: 22,
      height: 22,
      name,
      styles: { imageUrl: url, objectFit: 'contain' },
    });
    toast({ title: 'Image added' });
    onClose();
  };

  const upload = async (file: File) => {
    try {
      const res = await assetsApi.uploadBackground(file);
      const { url } = res.data.data;
      addEditorAsset({ name: file.name, url, category: 'stickers' });
      addImage(url, file.name);
    } catch {
      toast({ title: 'Upload failed', variant: 'destructive' });
    }
  };

  return (
    <>
      <PanelHeader title="Images" description="Upload or reuse library assets." />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = '';
        }}
      />
      <div className="shrink-0 px-2 pb-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border/70 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/50 hover:text-foreground"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Upload image
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5 scrollbar-thin">
        {editorAssets.length === 0 ? (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">No library images yet.</p>
        ) : (
          editorAssets.map((asset) => (
            <InsertActionRow
              key={asset.id}
              icon={ImageIcon}
              label={asset.name}
              meta={asset.category}
              thumb={asset.url}
              onClick={() => addImage(asset.url, asset.name)}
            />
          ))
        )}
      </div>
    </>
  );
}

function InsertActionRow({
  label,
  meta,
  onClick,
  icon: Icon,
  thumb,
}: {
  label: string;
  meta: string;
  onClick: () => void;
  icon?: typeof ImageIcon;
  thumb?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left transition-colors hover:bg-accent/70"
    >
      {typeof thumb === 'string' ? (
        <img src={resolveAssetUrl(thumb) ?? thumb} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
      ) : thumb ? (
        thumb
      ) : Icon ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-muted/60">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{label}</p>
      </div>
      <span className="max-w-[40%] truncate text-[10px] text-muted-foreground">{meta}</span>
    </button>
  );
}
