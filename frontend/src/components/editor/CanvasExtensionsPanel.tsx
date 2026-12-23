import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { Input } from '@/components/primitives/Input';
import { NumberInput } from '@/components/primitives/NumberInput';
import { ExtensionFillEditor } from './ExtensionFillEditor';
import type { CanvasExtensionSide } from '@/types';
import { defaultExtensionFill, getContentRect, getExtensionSizes } from '@/utils/canvasExtensions';
import { cn } from '@/lib/utils';

const SIDES: { side: CanvasExtensionSide; label: string }[] = [
  { side: 'top', label: 'Top' },
  { side: 'right', label: 'Right' },
  { side: 'bottom', label: 'Bottom' },
  { side: 'left', label: 'Left' },
];

export function CanvasExtensionsPanel() {
  const {
    editorJson,
    commitHistory,
    expandCanvasSide,
    setSideExtensionSize,
    setSideExtensionFill,
    setCanvasBackgroundColor,
  } = useEditorStore();

  const [openSide, setOpenSide] = useState<CanvasExtensionSide | null>('top');
  const [addPixels, setAddPixels] = useState<Record<CanvasExtensionSide, number>>({
    top: 120,
    right: 120,
    bottom: 120,
    left: 120,
  });

  const sizes = getExtensionSizes(editorJson.extensions);
  const content = getContentRect(editorJson);
  const bg = editorJson.canvasBackgroundColor ?? '#ffffff';

  const handleExpand = (side: CanvasExtensionSide) => {
    const px = addPixels[side];
    if (px < 1) return;
    commitHistory();
    expandCanvasSide(side, px, defaultExtensionFill(bg));
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Add space on any side for variables. Each side can use its own color, gradient, or image.
      </p>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <span>Content: {content.width} × {content.height}</span>
        <span>Total: {editorJson.canvasWidth} × {editorJson.canvasHeight}</span>
      </div>

      <label className="block text-xs font-medium text-foreground">
        Canvas base color
        <div className="mt-1 flex items-center gap-2">
          <input
            type="color"
            value={bg}
            onChange={(e) => {
              commitHistory();
              setCanvasBackgroundColor(e.target.value);
            }}
            className="h-9 w-12 cursor-pointer rounded border border-border"
          />
          <Input
            value={bg}
            onChange={(e) => {
              commitHistory();
              setCanvasBackgroundColor(e.target.value);
            }}
            className="h-9 font-mono text-xs"
          />
        </div>
      </label>

      <div className="space-y-1">
        {SIDES.map(({ side, label }) => {
          const size = sizes[side];
          const ext = editorJson.extensions?.[side];
          const isOpen = openSide === side;
          const fill = ext?.fill ?? defaultExtensionFill(bg);

          return (
            <div key={side} className="rounded-xl border border-border/80 bg-background/40">
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium"
                onClick={() => setOpenSide(isOpen ? null : side)}
              >
                <span>
                  {label}
                  {size > 0 && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">{size}px</span>
                  )}
                </span>
                <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} />
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-border/60 px-3 pb-3 pt-2">
                  <div className="flex gap-2">
                    <NumberInput
                      placeholder="Add px"
                      value={addPixels[side]}
                      min={1}
                      integer
                      onChange={(px) => setAddPixels((prev) => ({ ...prev, [side]: px }))}
                      className="h-9 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleExpand(side)}
                      className="flex h-9 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  {size > 0 && (
                    <>
                      <label className="block text-xs text-muted-foreground">
                        Side size (px)
                        <NumberInput
                          value={size}
                          min={0}
                          integer
                          onChange={(px) => {
                            commitHistory();
                            setSideExtensionSize(side, px);
                          }}
                          className="mt-1 h-9 text-xs"
                        />
                      </label>
                      <div>
                        <p className="mb-1.5 text-xs font-medium">Side appearance</p>
                        <ExtensionFillEditor
                          fill={fill}
                          compact
                          onChange={(next) => setSideExtensionFill(side, next)}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
