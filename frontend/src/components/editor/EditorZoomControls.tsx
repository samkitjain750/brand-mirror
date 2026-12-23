import { ZoomIn, ZoomOut, Maximize2, Hand } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { Button } from '@/components/primitives/Button';
import { clampZoom, ZOOM_BUTTON_STEP } from '@/hooks/useCanvasZoom';

interface EditorZoomControlsProps {
  onFitToView?: () => void;
  handMode?: boolean;
  onToggleHandMode?: () => void;
}

export function EditorZoomControls({ onFitToView, handMode = false, onToggleHandMode }: EditorZoomControlsProps) {
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);

  const zoomIn = () => setZoom(clampZoom(zoom * ZOOM_BUTTON_STEP));
  const zoomOut = () => setZoom(clampZoom(zoom / ZOOM_BUTTON_STEP));

  return (
    <div className="pointer-events-none absolute bottom-4 left-1/2 z-40 -translate-x-1/2">
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-border/80 bg-surface/95 p-1 shadow-lg backdrop-blur-xl">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Zoom out (Ctrl −)"
          onClick={zoomOut}
        >
          <ZoomOut className="h-4 w-4" />
        </Button>

        <input
          type="range"
          min={10}
          max={400}
          step={1}
          value={Math.round(zoom * 100)}
          title="Drag to zoom"
          className="h-1.5 w-28 cursor-pointer accent-primary"
          onChange={(e) => setZoom(clampZoom(Number(e.target.value) / 100))}
        />

        <span className="min-w-[2.75rem] text-center text-xs font-medium tabular-nums text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Zoom in (Ctrl +)"
          onClick={zoomIn}
        >
          <ZoomIn className="h-4 w-4" />
        </Button>

        {onFitToView && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Fit canvas to view"
            onClick={onFitToView}
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        )}
        {onToggleHandMode && (
          <Button
            variant={handMode ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8"
            title="Hand tool (H or hold Space)"
            onClick={onToggleHandMode}
          >
            <Hand className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
