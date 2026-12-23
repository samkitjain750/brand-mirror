import { useCallback, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Upload, X } from 'lucide-react';
import { assetsApi } from '@/services';
import { useEditorStore } from '@/store/editorStore';
import { Button } from '@/components/primitives/Button';
import { NumberInput } from '@/components/primitives/NumberInput';
import { Input } from '@/components/primitives/Input';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { cn } from '@/lib/utils';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { CanvasExtensionsPanel } from '@/components/editor/CanvasExtensionsPanel';
import {
  CollapsibleSection,
  PropertyPanelHeader,
  PropertyRow,
  PropertySection,
} from './shared';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime';

export function CanvasPropertiesPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const {
    editorJson,
    backgroundImage,
    setBackground,
    setCanvasBackgroundColor,
    setShowGrid,
    showGrid,
  } = useEditorStore();

  const handleFile = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const res = await assetsApi.uploadBackground(file);
        const { url, width, height, mediaType, posterUrl } = res.data.data;
        setBackground(url, { mediaType, width, height, posterUrl });
        toast({ title: 'Background updated' });
      } catch (err) {
        toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' });
      } finally {
        setUploading(false);
        setDragOver(false);
      }
    },
    [setBackground],
  );

  const bgColor = editorJson.canvasBackgroundColor ?? '#ffffff';
  const mediaLabel = editorJson.backgroundType ?? 'image';
  const isVideo = mediaLabel === 'video';
  const resolvedBackground = resolveAssetUrl(backgroundImage ?? undefined);

  return (
    <>
      <PropertyPanelHeader
        title="Canvas"
        subtitle={`${editorJson.canvasWidth} × ${editorJson.canvasHeight}`}
      />
      <div className="space-y-3 p-3">
        <PropertySection title="General">
          <PropertyRow label="Width">
            <NumberInput
              variant="inline"
              value={editorJson.canvasWidth}
              min={1}
              integer
              disabled
              onChange={() => {}}
            />
          </PropertyRow>
          <PropertyRow label="Height">
            <NumberInput
              variant="inline"
              value={editorJson.canvasHeight}
              min={1}
              integer
              disabled
              onChange={() => {}}
            />
          </PropertyRow>
        </PropertySection>

        <PropertySection title="Background">
          <PropertyRow label="Color">
            <Input
              type="color"
              value={bgColor}
              className="h-7 w-full cursor-pointer p-0.5"
              onChange={(e) => setCanvasBackgroundColor(e.target.value)}
            />
          </PropertyRow>

          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />

          {backgroundImage ? (
            <div className="space-y-1.5">
              <div className="overflow-hidden rounded-md border border-border/60">
                {isVideo ? (
                  <video src={resolvedBackground ?? backgroundImage} className="aspect-video w-full object-cover" muted playsInline />
                ) : (
                  <img src={resolvedBackground ?? backgroundImage} alt="" className="aspect-video w-full object-cover" />
                )}
              </div>
              <div className="flex items-center justify-between gap-1 rounded-md bg-muted/40 px-2 py-1">
                <span className="flex min-w-0 items-center gap-1 truncate text-[10px] text-muted-foreground">
                  <ImagePlus className="h-3 w-3 shrink-0" />
                  <span className="truncate capitalize">{mediaLabel}</span>
                </span>
                <div className="flex shrink-0 gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                  >
                    <RefreshCw className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setBackground(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file) void handleFile(file);
              }}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-2 py-4 text-center',
                dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/40',
                uploading && 'pointer-events-none opacity-60',
              )}
            >
              <Upload className="mb-1 h-4 w-4 text-muted-foreground" />
              <p className="text-[10px] text-muted-foreground">Drop or click to upload</p>
            </div>
          )}
        </PropertySection>

        <PropertySection title="Workspace">
          <label className="flex items-center justify-between rounded-md px-1 py-1 text-[11px]">
            <span>Grid</span>
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
          </label>
        </PropertySection>

        <CollapsibleSection title="Advanced">
          <CanvasExtensionsPanel />
        </CollapsibleSection>
      </div>
    </>
  );
}
