import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, MapPin, Square, Type as TypeIcon } from 'lucide-react';
import type { EditorJson, EditorPlaceholder, PlaceholderType } from '@/types';
import { cn } from '@/lib/utils';
import { getLogoBoxPixels, isLogoPlaceholder } from '@/utils/logoDimensions';
import { getContentDimensions } from '@/utils/canvasExtensions';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import {
  type ElementLayoutPreset,
  type PlaceholderTemplate,
} from '../utils/elementLayoutPresets';

interface LayoutPresetPreviewProps {
  placeholders: PlaceholderTemplate[];
  editorJson: EditorJson;
  backgroundImage?: string | null;
  label?: string;
  /** Fixed canvas width in px. Ignored when `fill` is true. */
  size?: number;
  /** Expand preview to fill the parent container. */
  fill?: boolean;
  className?: string;
}

function placeholderLabel(placeholder: PlaceholderTemplate) {
  return placeholder.name || placeholder.text || placeholder.type.replace(/_/g, ' ');
}

function PlaceholderGlyph({ type, size }: { type: PlaceholderType; size: number }) {
  const iconStyle = { width: size, height: size };
  if (type === 'MFG_LOGO' || type === 'RET_LOGO' || type === 'IMAGE') {
    return <ImageIcon style={iconStyle} />;
  }
  if (type === 'SHAPE') return <Square style={iconStyle} />;
  if (type === 'MFG_ADDRESS' || type === 'RET_ADDRESS') {
    return <MapPin style={iconStyle} />;
  }
  return <TypeIcon style={iconStyle} />;
}

function LayoutWireframeCanvas({
  placeholders,
  editorJson,
  backgroundImage,
  size,
}: {
  placeholders: PlaceholderTemplate[];
  editorJson: EditorJson;
  backgroundImage?: string | null;
  size: number;
}) {
  const scale = size / editorJson.canvasWidth;
  const canvasWidth = editorJson.canvasWidth * scale;
  const canvasHeight = editorJson.canvasHeight * scale;
  const canvasBg = editorJson.canvasBackgroundColor ?? '#ffffff';
  const contentRect = getContentDimensions(
    editorJson.canvasWidth,
    editorJson.canvasHeight,
    editorJson.extensions,
  );
  const contentScaled = {
    left: contentRect.x * scale,
    top: contentRect.y * scale,
    width: contentRect.width * scale,
    height: contentRect.height * scale,
  };

  return (
    <div
      className="relative overflow-hidden shadow-sm ring-1 ring-border/40"
      style={{
        width: canvasWidth,
        height: canvasHeight,
        backgroundColor: canvasBg,
      }}
    >
      {backgroundImage && (
        <img
          src={resolveAssetUrl(backgroundImage) ?? backgroundImage}
          alt=""
          className="absolute z-[1] object-contain"
          style={contentScaled}
          draggable={false}
        />
      )}

      {placeholders.map((placeholder, index) => {
        const asEditor = placeholder as EditorPlaceholder;
        const isLogo = isLogoPlaceholder(placeholder.type);
        const logoPx = isLogo
          ? getLogoBoxPixels(asEditor, editorJson.canvasWidth, editorJson.canvasHeight)
          : null;
        const width = logoPx ? logoPx.width * scale : (placeholder.width / 100) * canvasWidth;
        const height = logoPx ? logoPx.height * scale : (placeholder.height / 100) * canvasHeight;
        const left = (placeholder.x / 100) * canvasWidth;
        const top = (placeholder.y / 100) * canvasHeight;
        const labelText = placeholderLabel(placeholder);
        const minSide = Math.max(1, Math.min(width, height));
        const labelFontPx = Math.max(8, Math.min(14, minSide * (isLogo ? 0.18 : 0.22)));
        const badgePadX = Math.max(3, Math.round(labelFontPx * 0.5));
        const badgePadY = Math.max(2, Math.round(labelFontPx * 0.25));
        const rotation = placeholder.rotation ?? 0;

        return (
          <div
            key={`${placeholder.type}-${placeholder.x}-${placeholder.y}-${index}`}
            className="absolute z-[10] flex items-center justify-center border border-dashed border-slate-400/75 bg-slate-50/80 shadow-sm"
            style={{
              left,
              top,
              width,
              height,
              transform: rotation ? `rotate(${rotation}deg)` : undefined,
              transformOrigin: 'center center',
            }}
          >
            <span
              className="pointer-events-none inline-flex max-w-[92%] select-none items-center gap-0.5 truncate rounded-md border border-slate-300/80 bg-white/95 font-semibold tracking-wide text-slate-700 shadow-sm"
              style={{
                fontSize: `${labelFontPx}px`,
                lineHeight: 1.1,
                padding: `${badgePadY}px ${badgePadX}px`,
              }}
            >
              <PlaceholderGlyph type={placeholder.type} size={Math.max(7, labelFontPx * 0.85)} />
              <span className="truncate">{labelText}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function useFitCanvasSize(
  containerRef: React.RefObject<HTMLDivElement | null>,
  canvasWidth: number,
  canvasHeight: number,
  enabled: boolean,
) {
  const [size, setSize] = useState(() => Math.min(canvasWidth, 320));

  useEffect(() => {
    if (!enabled) return;
    const node = containerRef.current;
    if (!node) return;

    const update = () => {
      const { width, height } = node.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const scale = Math.min(width / canvasWidth, height / canvasHeight);
      setSize(Math.max(120, canvasWidth * scale));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [canvasHeight, canvasWidth, enabled]);

  return size;
}

export function LayoutPresetPreview({
  placeholders,
  editorJson,
  backgroundImage,
  label,
  size: fixedSize = 320,
  fill = false,
  className,
}: LayoutPresetPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fitSize = useFitCanvasSize(
    containerRef,
    editorJson.canvasWidth,
    editorJson.canvasHeight,
    fill,
  );
  const renderSize = fill ? fitSize : fixedSize;

  const wireframe = useMemo(
    () => (
      <LayoutWireframeCanvas
        placeholders={placeholders}
        editorJson={editorJson}
        backgroundImage={backgroundImage}
        size={renderSize}
      />
    ),
    [backgroundImage, editorJson, placeholders, renderSize],
  );

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      {label && <p className="mb-2 shrink-0 text-sm font-medium text-muted-foreground">{label}</p>}
      <div
        ref={containerRef}
        className={cn(
          'flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted/20',
          fill ? 'p-4' : 'p-3',
        )}
        style={fill ? undefined : { aspectRatio: editorJson.canvasWidth / editorJson.canvasHeight }}
      >
        {wireframe}
      </div>
    </div>
  );
}

export function LayoutPresetPreviewFromPreset({
  preset,
  editorJson,
  backgroundImage,
  label,
  size,
  fill,
  className,
}: {
  preset: ElementLayoutPreset;
  editorJson: EditorJson;
  backgroundImage?: string | null;
  label?: string;
  size?: number;
  fill?: boolean;
  className?: string;
}) {
  return (
    <LayoutPresetPreview
      placeholders={preset.placeholders}
      editorJson={editorJson}
      backgroundImage={backgroundImage}
      label={label}
      size={size}
      fill={fill}
      className={className}
    />
  );
}
