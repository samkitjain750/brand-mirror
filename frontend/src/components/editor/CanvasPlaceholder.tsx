import { useEffect, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import { RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EditorPlaceholder, PlaceholderType, ResolvedPreview } from '@/types';
import { LogoImage } from '@/components/editor/LogoImage';
import { resolveRetailerLogo } from '@/utils/storeLogo';
import { resolveManufacturerLogo } from '@/utils/brandLogo';
import { getAlignClass, resolvePlaceholderContent } from '@/utils/templateRenderer';
import { resolveVariablesInText } from '@/features/editor/utils/variables';
import { editorSampleResolved } from '@/features/editor/utils/editorSampleResolved';
import {
  getLogoBoxPixels,
  isLogoPlaceholder,
  logoSidePxToPercent,
} from '@/utils/logoDimensions';
import { computeAlignment } from '@/features/editor/utils/alignment';
import { constrainAxisDrag, type AxisLock } from '@/features/editor/utils/axisDrag';
import { snapRect } from '@/features/editor/utils/snap';
import { placeholderUsesVariables } from '@/features/editor/utils/editorCanvasTextColor';
import {
  computePlaceholderTextStyle,
  isMultilinePlaceholderText,
} from '@/features/editor/utils/placeholderTextStyle';
import { ShapeVisual } from '@/features/editor/components/ShapeVisual';
import { useEditorStore } from '@/store/editorStore';

interface CanvasPlaceholderProps {
  placeholder: EditorPlaceholder;
  canvasWidth: number;
  canvasHeight: number;
  logicalWidth: number;
  logicalHeight: number;
  selected: boolean;
  locked?: boolean;
  previewMode: boolean;
  resolved?: Partial<ResolvedPreview>;
  onSelect: (id: string, multi?: boolean) => void;
  onUpdate: (id: string, updates: Partial<EditorPlaceholder>) => void;
  onHoverChange?: (id: string | null) => void;
  handMode?: boolean;
}

const TEXT_TYPES: PlaceholderType[] = ['TEXT', 'MFG_ADDRESS', 'RET_ADDRESS'];

function isTextElement(type: PlaceholderType) {
  return TEXT_TYPES.includes(type);
}

export function CanvasPlaceholder({
  placeholder,
  canvasWidth,
  canvasHeight,
  logicalWidth,
  logicalHeight,
  selected,
  locked,
  previewMode,
  resolved,
  onSelect,
  onUpdate,
  onHoverChange,
  handMode = false,
}: CanvasPlaceholderProps) {
  const dragStartRef = useRef<{
    anchorX: number;
    anchorY: number;
    positions: Record<string, { x: number; y: number }>;
    axisLock: AxisLock | null;
  } | null>(null);
  const {
    editorJson,
    selectedIds,
    commitHistory,
    setActiveGuides,
    clearActiveGuides,
    updatePlaceholders,
    canvasGuides,
    guidesVisible,
  } = useEditorStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');
  const [dragAxis, setDragAxis] = useState<'x' | 'y' | 'both'>('both');
  const editRef = useRef<HTMLTextAreaElement>(null);
  const isTextBox = isTextElement(placeholder.type);
  const isShape = placeholder.type === 'SHAPE';

  useEffect(() => {
    if (!selected) setIsEditing(false);
  }, [selected]);

  useEffect(() => {
    if (!isEditing) return;
    const raw = placeholder.text || '';
    const sample = editorSampleResolved(resolved);
    const resolvedPreview = raw.includes('{{') ? resolveVariablesInText(raw, sample) : raw;
    setEditDraft(placeholderUsesVariables(raw) ? resolvedPreview : raw);
    editRef.current?.focus();
  }, [isEditing, placeholder.id, placeholder.text, resolved]);

  const { content, backgroundImage, isLogo: isLogoContent } = resolvePlaceholderContent(
    placeholder,
    resolved || {},
    previewMode,
  );

  const isLogoBox = isLogoPlaceholder(placeholder.type);
  const logoPixels = isLogoBox ? getLogoBoxPixels(placeholder, canvasWidth, canvasHeight) : null;

  const x = (placeholder.x / 100) * canvasWidth;
  const y = (placeholder.y / 100) * canvasHeight;
  const width = logoPixels?.width ?? (placeholder.width / 100) * canvasWidth;
  const height = logoPixels?.height ?? (placeholder.height / 100) * canvasHeight;
  const styles = placeholder.styles || {};
  const rotation = placeholder.rotation ?? 0;
  const zoomScale = logicalWidth > 0 ? canvasWidth / logicalWidth : 1;
  const textRaw = placeholder.text || '';
  const sampleResolved = editorSampleResolved(resolved);
  const displayPreviewText = textRaw.includes('{{')
    ? resolveVariablesInText(textRaw, sampleResolved)
    : textRaw;
  const multilineText = isMultilinePlaceholderText(placeholder, displayPreviewText);
  const fitText = textRaw.includes('{{') ? displayPreviewText : textRaw;
  const viewScale = logicalWidth > 0 ? canvasWidth / logicalWidth : 1;
  const previewTextStyle = computePlaceholderTextStyle({
    styles,
    fitText,
    containerWidthPx: width,
    containerHeightPx: height,
    viewScale,
    multiline: multilineText,
    finalRender: previewMode,
  });

  const saveInlineText = (value: string) => {
    commitHistory();
    onUpdate(placeholder.id, { text: value });
    setIsEditing(false);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (handMode || locked || !isTextBox) return;
    e.stopPropagation();
    setIsEditing(true);
  };

  const isMultiSelectKey = (e: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean }) =>
    Boolean(e.shiftKey || e.metaKey || e.ctrlKey);

  const select = (e: { stopPropagation: () => void; shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean }) => {
    if (handMode) return;
    e.stopPropagation();
    if (isMultiSelectKey(e)) {
      onSelect(placeholder.id, true);
      return;
    }
    // Keep group selection when clicking an already-selected box (for drag)
    if (!selectedIds.includes(placeholder.id)) {
      const id = placeholder.id;
      window.setTimeout(() => onSelect(id, false), 0);
    }
  };

  const borderWidthPx = Math.max(0.5, Math.min(3, 2 * zoomScale));
  const borderRadiusPx = Math.max(4, Math.min(14, 10 * zoomScale));

  const applyPosition = (nx: number, ny: number, shiftKey = false) => {
    const start = dragStartRef.current;
    if (start) {
      const constrained = constrainAxisDrag(start.anchorX, start.anchorY, nx, ny, shiftKey, start.axisLock);
      nx = constrained.x;
      ny = constrained.y;
      start.axisLock = constrained.axis;
      if (constrained.axis === 'horizontal') setDragAxis('x');
      else if (constrained.axis === 'vertical') setDragAxis('y');
    }

    const gridSize = editorJson.gridSize ?? 16;
    const snapped = snapRect(nx, ny, width, height, gridSize, Boolean(editorJson.snapToGrid));

    let finalX = snapped.x;
    let finalY = snapped.y;
    const axisLock = start?.axisLock;

    if (axisLock) {
      clearActiveGuides();
      if (axisLock === 'horizontal') {
        finalY = start!.anchorY;
      } else {
        finalX = start!.anchorX;
      }
    } else {
      const aligned = computeAlignment(
        placeholder.id,
        snapped.x,
        snapped.y,
        width,
        height,
        editorJson.placeholders,
        logicalWidth,
        logicalHeight,
        guidesVisible ? canvasGuides : [],
      );
      finalX = aligned.x;
      finalY = aligned.y;
      setActiveGuides(aligned.guides);
    }

    if (selectedIds.length > 1 && selectedIds.includes(placeholder.id) && start) {
      const dx = finalX - start.anchorX;
      const dy = finalY - start.anchorY;
      const updates = selectedIds.map((id) => {
        const pos = start.positions[id];
        if (!pos) return null;
        return {
          id,
          patch: {
            x: ((pos.x + dx) / canvasWidth) * 100,
            y: ((pos.y + dy) / canvasHeight) * 100,
          },
        };
      }).filter(Boolean) as { id: string; patch: Partial<EditorPlaceholder> }[];
      updatePlaceholders(updates);
    } else {
      onUpdate(placeholder.id, {
        x: (finalX / canvasWidth) * 100,
        y: (finalY / canvasHeight) * 100,
      });
    }
  };

  if (previewMode) {
    if (isShape) {
      return (
        <div
          className="absolute overflow-visible"
          style={{
            left: `${placeholder.x}%`,
            top: `${placeholder.y}%`,
            width: `${placeholder.width}%`,
            height: `${placeholder.height}%`,
            zIndex: 10,
            transform: rotation ? `rotate(${rotation}deg)` : undefined,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <ShapeVisual styles={styles} className="h-full w-full" />
        </div>
      );
    }

    return (
      <div
        className={cn(
          'absolute flex items-center overflow-visible',
          isLogoContent && 'overflow-hidden',
          getAlignClass(styles.align),
        )}
        style={{
          left: `${placeholder.x}%`,
          top: `${placeholder.y}%`,
          width: isLogoBox ? width : `${placeholder.width}%`,
          height: isLogoBox ? height : `${placeholder.height}%`,
          zIndex: 10,
          transform: rotation ? `rotate(${rotation}deg)` : undefined,
          ...previewTextStyle,
          whiteSpace: multilineText ? 'pre-wrap' : 'nowrap',
          overflowWrap: multilineText ? 'anywhere' : 'normal',
          textAlign: multilineText ? (styles.align ?? 'center') : undefined,
        }}
      >
        {isLogoContent && backgroundImage ? (
          <LogoImage
            src={backgroundImage}
            alt={placeholder.type === 'MFG_LOGO' ? 'Manufacturer logo' : 'Retailer logo'}
            objectFit={styles.objectFit || 'contain'}
            className="absolute inset-0"
          />
        ) : (
          !isLogoContent && content
        )}
      </div>
    );
  }

  const liveLogoSrc =
    isLogoBox && !previewMode
      ? placeholder.type === 'MFG_LOGO'
        ? resolveManufacturerLogo(placeholder, resolved ?? {})
        : placeholder.type === 'RET_LOGO'
          ? resolveRetailerLogo(resolved?.retailerLogo, resolved?.storeName)
          : placeholder.styles?.imageUrl
      : null;

  const showStyledPreview = isTextBox && !isEditing && !liveLogoSrc;

  return (
    <Rnd
      data-editor-placeholder="true"
      size={{ width, height }}
      position={{ x, y }}
      disableDragging={locked}
      enableResizing={
        !locked &&
        !handMode &&
        !(selectedIds.length > 1 && selectedIds.includes(placeholder.id))
          ? {
              top: !isLogoBox,
              right: true,
              bottom: !isLogoBox,
              left: true,
              topRight: !isLogoBox,
              bottomRight: true,
              bottomLeft: !isLogoBox,
              topLeft: !isLogoBox,
            }
          : false
      }
      lockAspectRatio={isLogoBox ? 1 : false}
      dragAxis={dragAxis}
      scale={1}
      onDragStart={(e, d) => {
        if (handMode) return;
        e.stopPropagation();
        commitHistory();
        const multi = isMultiSelectKey(e);
        if (!multi && !selectedIds.includes(placeholder.id)) {
          onSelect(placeholder.id, false);
        }
        const activeIds = useEditorStore.getState().selectedIds;
        const positions: Record<string, { x: number; y: number }> = {};
        editorJson.placeholders.forEach((p) => {
          if (activeIds.includes(p.id)) {
            positions[p.id] = {
              x: (p.x / 100) * canvasWidth,
              y: (p.y / 100) * canvasHeight,
            };
          }
        });
        dragStartRef.current = { anchorX: d.x, anchorY: d.y, positions, axisLock: null };
        setDragAxis('both');
      }}
      onDrag={(e, d) => applyPosition(d.x, d.y, e.shiftKey)}
      onDragStop={(e, d) => {
        if (handMode) return;
        applyPosition(d.x, d.y, e.shiftKey);
        clearActiveGuides();
        dragStartRef.current = null;
        setDragAxis('both');
      }}
      onResizeStart={() => {
        if (handMode) return;
        commitHistory();
      }}
      onResizeStop={(_e, _dir, ref, _delta, position) => {
        if (handMode) return;
        if (isLogoBox) {
          const sidePx = parseFloat(ref.style.width);
          const pct = logoSidePxToPercent(sidePx, canvasWidth, canvasHeight);
          onUpdate(placeholder.id, {
            ...pct,
            x: (position.x / canvasWidth) * 100,
            y: (position.y / canvasHeight) * 100,
            styles: { ...styles, size: 'square' },
          });
        } else {
          onUpdate(placeholder.id, {
            width: (parseFloat(ref.style.width) / canvasWidth) * 100,
            height: (parseFloat(ref.style.height) / canvasHeight) * 100,
            x: (position.x / canvasWidth) * 100,
            y: (position.y / canvasHeight) * 100,
          });
        }
      }}
      onMouseDown={select}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => onHoverChange?.(placeholder.id)}
      onMouseLeave={() => onHoverChange?.(null)}
      style={{
        zIndex: selected ? 30 : 20,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
        transformOrigin: 'center center',
        borderWidth: borderWidthPx,
        borderRadius: borderRadiusPx,
      }}
      className={cn(
        'flex select-none items-center justify-center overflow-visible',
        'border-dashed bg-slate-50/75 shadow-sm backdrop-blur-[1px]',
        selected
          ? 'border-primary bg-white/92 ring-2 ring-primary/35'
          : 'border-slate-400/70 hover:border-primary/70',
        locked && 'opacity-70',
        getAlignClass(styles.align),
        isLogoBox && 'aspect-square',
        liveLogoSrc && 'overflow-hidden bg-white',
        showStyledPreview &&
          (selected
            ? 'bg-white/5 shadow-none backdrop-blur-none'
            : 'border-slate-300/35 bg-transparent shadow-none backdrop-blur-none'),
        isShape && 'border-transparent bg-transparent shadow-none backdrop-blur-none',
      )}
    >
      {isShape && (
        <ShapeVisual styles={styles} className="pointer-events-none absolute inset-0 flex items-center justify-center" />
      )}
      {liveLogoSrc && (
        <LogoImage
          src={liveLogoSrc}
          alt={placeholder.type === 'MFG_LOGO' ? 'Manufacturer logo' : 'Retailer logo'}
          objectFit={styles.objectFit || 'contain'}
          className="pointer-events-none absolute inset-0 opacity-90"
        />
      )}
      {selected && !locked && isTextBox && !isEditing && (
        <button
          type="button"
          className="absolute -top-8 right-0 z-50 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow hover:bg-accent hover:text-foreground"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setIsEditing(true);
          }}
        >
          Edit text
        </button>
      )}
      {selected && !locked && (
        <button
          type="button"
          className="absolute -top-8 left-1/2 z-50 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-primary bg-surface shadow"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            commitHistory();
            onUpdate(placeholder.id, { rotation: ((rotation + 15) % 360 + 360) % 360 });
          }}
          title="Rotate 15°"
        >
          <RotateCw className="h-3 w-3 text-primary" />
        </button>
      )}
      {showStyledPreview && (
        <div
          className={cn(
            'pointer-events-none absolute inset-0 flex overflow-visible px-1 py-0.5',
            multilineText ? 'items-start' : 'items-center',
            getAlignClass(styles.align),
          )}
        >
          <span
            className={cn(
              'w-full',
              multilineText ? 'whitespace-pre-wrap break-words' : 'whitespace-nowrap',
              styles.align === 'left'
                ? 'text-left'
                : styles.align === 'right'
                  ? 'text-right'
                  : 'text-center',
            )}
            style={previewTextStyle}
          >
            {displayPreviewText}
          </span>
        </div>
      )}
      {isEditing && (
        <textarea
          ref={editRef}
          className="absolute inset-0 z-10 resize-none border-0 bg-white/95 p-1.5 text-slate-900 outline-none ring-2 ring-inset ring-primary/50"
          style={previewTextStyle}
          value={editDraft}
          onChange={(e) => setEditDraft(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={() => saveInlineText(editDraft)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setIsEditing(false);
            }
            if (e.key === 'Enter' && !e.shiftKey && !multilineText) {
              e.preventDefault();
              saveInlineText(editDraft);
            }
          }}
        />
      )}
    </Rnd>
  );
}
