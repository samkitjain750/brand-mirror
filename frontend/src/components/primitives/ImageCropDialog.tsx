import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type SyntheticEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PercentCrop,
} from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import './image-crop-dialog.css';
import { RotateCcw, Square, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/primitives/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  cropImageElementToBlob,
  cropImageToPreviewUrl,
  getImageDisplaySize,
  outputFilename,
} from '@/lib/cropImage';
import { toast } from '@/components/ui/use-toast';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.05;

const CHECKERBOARD =
  'bg-[repeating-conic-gradient(hsl(var(--muted)/0.35)_0%_25%,transparent_0%_50%)] bg-[length:14px_14px]';

export type CropMode = 'free' | 'square';

interface ImageCropDialogProps {
  open: boolean;
  imageSrc: string | null;
  title?: string;
  description?: string;
  defaultCropMode?: CropMode;
  sourceMimeType?: string;
  onOpenChange: (open: boolean) => void;
  onComplete: (file: File) => void;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function isCropInteractionTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return (
    target.closest(
      '.ReactCrop__crop-selection, .ReactCrop__drag-handle, .ReactCrop__drag-bar',
    ) !== null
  );
}

function buildInitialCrop(
  width: number,
  height: number,
  mode: CropMode,
): PercentCrop {
  if (mode === 'square') {
    return centerCrop(
      makeAspectCrop({ unit: '%', width: 85 }, 1, width, height),
      width,
      height,
    );
  }
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 85 }, width / height, width, height),
    width,
    height,
  );
}

interface CropEditorState {
  crop: PercentCrop | undefined;
  zoom: number;
  pan: { x: number; y: number };
  cropMode: CropMode;
}

export function ImageCropDialog({
  open,
  imageSrc,
  title = 'Crop logo',
  description = 'Drag the crop handles to adjust the area. Use the zoom slider to get closer.',
  defaultCropMode = 'free',
  sourceMimeType,
  onOpenChange,
  onComplete,
}: ImageCropDialogProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const initialStateRef = useRef<CropEditorState | null>(null);
  const isTouchDevice = useMediaQuery('(pointer: coarse)');

  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<Crop>();
  const [cropMode, setCropMode] = useState<CropMode>(defaultCropMode);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [imageReady, setImageReady] = useState(false);

  const panSessionRef = useRef({ startX: 0, startY: 0, panX: 0, panY: 0 });

  const aspect = cropMode === 'square' ? 1 : undefined;

  const updatePreview = useCallback((nextCrop: Crop | undefined) => {
    const img = imgRef.current;
    if (!img || !nextCrop?.width || !nextCrop?.height) {
      setPreviewUrl(null);
      return;
    }
    setPreviewUrl(cropImageToPreviewUrl(img, nextCrop, 200));
  }, []);

  const handleImageLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      const { width, height } = event.currentTarget;
      if (!width || !height) return;

      const initial = buildInitialCrop(width, height, cropMode);
      setCrop(initial);
      setCompletedCrop(initial);
      updatePreview(initial);
      setImageReady(true);

      initialStateRef.current = {
        crop: initial,
        zoom: 1,
        pan: { x: 0, y: 0 },
        cropMode,
      };
    },
    [cropMode, updatePreview],
  );

  useEffect(() => {
    if (!open) {
      setCrop(undefined);
      setCompletedCrop(undefined);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setPreviewUrl(null);
      setImageReady(false);
      setCropMode(defaultCropMode);
      initialStateRef.current = null;
    }
  }, [open, defaultCropMode]);

  useEffect(() => {
    if (!open || !imageReady || !imgRef.current) return;
    const { width, height } = getImageDisplaySize(imgRef.current);
    if (!width || !height) return;
    const next = buildInitialCrop(width, height, cropMode);
    setCrop(next);
    setCompletedCrop(next);
    updatePreview(next);
  }, [cropMode, open, imageReady, updatePreview]);

  const handleCropChange = (_pixelCrop: Crop, percentCrop: PercentCrop) => {
    setCrop(percentCrop);
    updatePreview(percentCrop);
  };

  const handleCropComplete = (_pixelCrop: Crop, percentCrop: PercentCrop) => {
    setCompletedCrop(percentCrop);
    updatePreview(percentCrop);
  };

  const handleReset = () => {
    const initial = initialStateRef.current;
    if (!initial) return;
    setCrop(initial.crop);
    setCompletedCrop(initial.crop);
    setZoom(initial.zoom);
    setPan(initial.pan);
    setCropMode(initial.cropMode);
    updatePreview(initial.crop);
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -1 : 1;
    setZoom((current) =>
      clamp(Number((current + direction * ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM),
    );
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isTouchDevice) return;
    if (isCropInteractionTarget(event.target)) return;
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('.ReactCrop__child-wrapper, .ReactCrop__child-wrapper img')) return;

    setIsPanning(true);
    panSessionRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    const session = panSessionRef.current;
    setPan({
      x: session.panX + (event.clientX - session.startX),
      y: session.panY + (event.clientY - session.startY),
    });
  };

  const endPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setIsPanning(false);
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleApply = async () => {
    const img = imgRef.current;
    const activeCrop = completedCrop ?? crop;
    if (!imageSrc || !img || !activeCrop?.width || !activeCrop?.height) return;

    setSaving(true);
    try {
      const preferPng =
        sourceMimeType === 'image/png' || imageSrc.toLowerCase().includes('.png');
      const blob = await cropImageElementToBlob(img, activeCrop, {
        sourceMimeType,
        preferPng,
      });
      onComplete(new File([blob], outputFilename(blob), { type: blob.type }));
      onOpenChange(false);
    } catch {
      toast({
        title: 'Could not crop logo',
        description: 'Try uploading the image again or choose a different file.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92dvh,880px)] w-[calc(100%-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:w-full sm:rounded-2xl">
        <div className="shrink-0 border-b border-border/60 px-5 py-4 pr-12 sm:px-6">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid gap-0 lg:grid-cols-[1fr_200px]">
            <div className="flex flex-col gap-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Crop mode</span>
                <div className="inline-flex rounded-xl border border-border/60 bg-muted/30 p-0.5">
                <button
                  type="button"
                  onClick={() => setCropMode('free')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200',
                    cropMode === 'free'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Free
                </button>
                <button
                  type="button"
                  onClick={() => setCropMode('square')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200',
                    cropMode === 'square'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Square className="h-3.5 w-3.5" />
                  Square
                </button>
              </div>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {isTouchDevice
                  ? 'Drag handles · pinch or use zoom slider'
                  : 'Drag image · resize handles · scroll to zoom'}
              </span>
            </div>

            <div
              ref={viewportRef}
              className={cn(
                'relative flex h-[min(46vh,320px)] min-h-[220px] w-full items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-[hsl(222_63%_8%)] sm:h-[min(42vh,320px)]',
                !isTouchDevice && (isPanning ? 'cursor-grabbing' : 'cursor-grab'),
              )}
              onWheel={isTouchDevice ? undefined : handleWheel}
              onPointerDown={isTouchDevice ? undefined : handlePointerDown}
              onPointerMove={isTouchDevice ? undefined : handlePointerMove}
              onPointerUp={isTouchDevice ? undefined : endPan}
              onPointerCancel={isTouchDevice ? undefined : endPan}
            >
              <motion.div
                className="inline-flex origin-center items-center justify-center will-change-transform"
                animate={{
                  x: isTouchDevice ? 0 : pan.x,
                  y: isTouchDevice ? 0 : pan.y,
                  scale: zoom,
                }}
                transition={
                  isPanning
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 320, damping: 32 }
                }
              >
                {imageSrc ? (
                  <ReactCrop
                    className={cn('bm-image-crop', isPanning && 'ReactCrop--crop-active')}
                    crop={crop}
                    aspect={aspect}
                    ruleOfThirds
                    keepSelection
                    onChange={handleCropChange}
                    onComplete={handleCropComplete}
                  >
                    <img
                      ref={imgRef}
                      src={imageSrc}
                      alt="Crop source"
                      crossOrigin={
                        imageSrc.startsWith('http://') || imageSrc.startsWith('https://')
                          ? 'anonymous'
                          : undefined
                      }
                      draggable={false}
                      onLoad={handleImageLoad}
                      className="max-h-[min(42vh,280px)] max-w-[min(calc(100vw-3rem),520px)] w-auto select-none sm:max-h-[min(40vh,300px)]"
                      style={{ display: 'block', height: 'auto', touchAction: 'none' }}
                    />
                  </ReactCrop>
                ) : null}
              </motion.div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">Zoom</span>
                <span className="tabular-nums text-muted-foreground">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={ZOOM_STEP}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-primary"
                aria-label="Zoom"
              />
            </div>
          </div>

          <div className="flex flex-col border-t border-border/60 bg-muted/15 p-4 sm:p-5 lg:border-l lg:border-t-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Preview
            </p>
            <div
              className={cn(
                'mt-3 flex min-h-[120px] items-center justify-center rounded-xl border border-border/60 p-4 lg:min-h-[140px] lg:flex-1',
                CHECKERBOARD,
              )}
            >
              <AnimatePresence mode="wait">
                {previewUrl ? (
                  <motion.img
                    key={previewUrl}
                    src={previewUrl}
                    alt="Cropped preview"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="max-h-36 max-w-full object-contain drop-shadow-md"
                  />
                ) : (
                  <motion.p
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-xs text-muted-foreground"
                  >
                    Adjust the crop area to see a live preview
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              PNG logos keep transparent backgrounds. JPEG logos export as JPG.
            </p>
          </div>
        </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-background px-4 py-4 sm:px-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={!imageReady || saving}
            className="text-muted-foreground"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleApply}
              disabled={!imageReady || !(completedCrop ?? crop)?.width || saving}
            >
              {saving ? 'Saving…' : 'Apply crop'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
