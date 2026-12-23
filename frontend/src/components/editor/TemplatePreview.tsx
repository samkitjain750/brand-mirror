import { forwardRef, useRef } from 'react';
import type { EditorJson, EditorPlaceholder, ResolvedPreview, Template } from '@/types';
import { LogoImage } from '@/components/editor/LogoImage';
import { getAlignClass, resolvePlaceholderContent } from '@/utils/templateRenderer';
import { ShapeVisual } from '@/features/editor/components/ShapeVisual';
import { getLogoBoxPixels, isLogoPlaceholder } from '@/utils/logoDimensions';
import { CanvasExtensionBands } from './CanvasExtensionBands';
import { getContentDimensions } from '@/utils/canvasExtensions';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { resolveBackgroundMediaType } from '@/utils/backgroundMedia';
import { TemplateBackgroundMedia } from './TemplateBackgroundMedia';
import { useTemplateFonts } from '@/features/editor/hooks/useTemplateFonts';
import {
  computePlaceholderTextStyle,
  isMultilinePlaceholderText,
} from '@/features/editor/utils/placeholderTextStyle';

interface TemplatePreviewProps {
  template: Template;
  editorJson: EditorJson;
  resolved: ResolvedPreview;
  size?: number;
  selectedPlaceholderId?: string | null;
  onSelectPlaceholder?: (id: string | null) => void;
  onMovePlaceholder?: (id: string, patch: { x: number; y: number }) => void;
  onDragStart?: () => void;
  editable?: boolean;
  /** Show play/pause controls on video backgrounds (manufacturer preview). */
  showVideoControls?: boolean;
}

function clampPercent(
  x: number,
  y: number,
  w: number,
  h: number,
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(100 - w, x)),
    y: Math.max(0, Math.min(100 - h, y)),
  };
}

function effectiveSizePercent(placeholder: EditorPlaceholder): { w: number; h: number } {
  return { w: placeholder.width, h: placeholder.height };
}

export const TemplatePreview = forwardRef<HTMLDivElement, TemplatePreviewProps>(function TemplatePreview(
  {
    template,
    editorJson,
    resolved,
    size = 400,
    selectedPlaceholderId,
    onSelectPlaceholder,
    onMovePlaceholder,
    onDragStart,
    editable = false,
    showVideoControls = false,
  },
  ref,
) {
  useTemplateFonts(editorJson);
  const scale = size / editorJson.canvasWidth;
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
  const bgType = resolveBackgroundMediaType(editorJson, template.backgroundImage);
  const bgUrl = template.backgroundImage ? resolveAssetUrl(template.backgroundImage) : null;
  const canvasBg = editorJson.canvasBackgroundColor ?? '#ffffff';
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    w: number;
    h: number;
    committed: boolean;
  } | null>(null);

  const endDrag = () => {
    dragRef.current = null;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !onMovePlaceholder) return;
    const movedPx = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);
    if (!drag.committed && movedPx > 3) {
      drag.committed = true;
      onDragStart?.();
      onSelectPlaceholder?.(drag.id);
    }
    if (!drag.committed) return;
    const dxPx = (e.clientX - drag.startClientX) / scale;
    const dyPx = (e.clientY - drag.startClientY) / scale;
    const dxPct = (dxPx / editorJson.canvasWidth) * 100;
    const dyPct = (dyPx / editorJson.canvasHeight) * 100;
    const next = clampPercent(drag.origX + dxPct, drag.origY + dyPct, drag.w, drag.h);
    onMovePlaceholder(drag.id, next);
  };

  return (
    <div
      ref={ref}
      className="relative mx-auto max-w-full shrink-0 overflow-hidden"
      style={{
        width: editorJson.canvasWidth * scale,
        height: editorJson.canvasHeight * scale,
        backgroundColor: canvasBg,
      }}
      onClick={(e) => {
        if (!editable) return;
        if ((e.target as HTMLElement).closest('[data-preview-placeholder]')) return;
        onSelectPlaceholder?.(null);
      }}
      onPointerMove={editable ? handlePointerMove : undefined}
      onPointerUp={editable ? endDrag : undefined}
      onPointerCancel={editable ? endDrag : undefined}
    >
      <CanvasExtensionBands
        extensions={editorJson.extensions}
        canvasWidth={editorJson.canvasWidth * scale}
        canvasHeight={editorJson.canvasHeight * scale}
      />

      {bgUrl && (
        <TemplateBackgroundMedia
          url={template.backgroundImage!}
          mediaType={bgType}
          className="absolute z-[3]"
          style={contentScaled}
          interactive={bgType === 'video'}
          showControls={showVideoControls && bgType === 'video'}
        />
      )}

      {editorJson.placeholders.map((placeholder) => {
        const { content, backgroundImage, isLogo } = resolvePlaceholderContent(
          placeholder,
          resolved,
          true,
        );
        const styles = placeholder.styles || {};
        const isLogoBox = isLogoPlaceholder(placeholder.type);
        const logoPx = isLogoBox
          ? getLogoBoxPixels(placeholder, editorJson.canvasWidth, editorJson.canvasHeight)
          : null;
        const { w: sizeW, h: sizeH } = effectiveSizePercent(placeholder);
        const multiline = isMultilinePlaceholderText(placeholder, content);
        const boxWidthPx = logoPx
          ? logoPx.width * scale
          : (placeholder.width / 100) * editorJson.canvasWidth * scale;
        const boxHeightPx = logoPx
          ? logoPx.height * scale
          : (placeholder.height / 100) * editorJson.canvasHeight * scale;
        const textStyle = computePlaceholderTextStyle({
          styles,
          fitText: content,
          containerWidthPx: boxWidthPx,
          containerHeightPx: boxHeightPx,
          viewScale: scale,
          multiline,
          finalRender: true,
        });

        return (
          <div
            key={placeholder.id}
            data-preview-placeholder
            className={`absolute z-[10] flex items-center overflow-visible ${getAlignClass(styles.align)} ${
              editable ? 'cursor-grab active:cursor-grabbing' : ''
            } ${selectedPlaceholderId === placeholder.id ? 'ring-2 ring-blue-500/60' : ''}`}
            style={{
              left: `${placeholder.x}%`,
              top: `${placeholder.y}%`,
              width: logoPx ? logoPx.width * scale : `${placeholder.width}%`,
              height: logoPx ? logoPx.height * scale : `${placeholder.height}%`,
              alignItems: 'center',
              ...textStyle,
              whiteSpace: multiline ? 'pre-wrap' : 'nowrap',
              overflowWrap: multiline ? 'anywhere' : 'normal',
              paddingInline: multiline ? `${Math.max(2, Math.round(scale * 2))}px` : undefined,
            }}
            onClick={(e) => {
              if (!editable) return;
              e.stopPropagation();
              onSelectPlaceholder?.(placeholder.id);
            }}
            onPointerDown={(e) => {
              if (!editable || !onMovePlaceholder) return;
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              dragRef.current = {
                id: placeholder.id,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: placeholder.x,
                origY: placeholder.y,
                w: sizeW,
                h: sizeH,
                committed: false,
              };
            }}
          >
            {placeholder.type === 'SHAPE' ? (
              <ShapeVisual styles={styles} className="h-full w-full" />
            ) : isLogo && backgroundImage ? (
              <LogoImage
                src={backgroundImage}
                alt={placeholder.type === 'MFG_LOGO' ? 'Manufacturer logo' : 'Retailer logo'}
                objectFit={styles.objectFit || 'contain'}
              />
            ) : (
              !isLogo && content
            )}
          </div>
        );
      })}
    </div>
  );
});
