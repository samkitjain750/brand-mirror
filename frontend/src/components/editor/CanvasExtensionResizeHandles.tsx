import { useCallback, useRef, useState, type CSSProperties } from 'react';
import type { CanvasExtensionSide, CanvasExtensions } from '@/types';
import {
  clampExtensionSize,
  getContentDimensions,
  getExtensionSizes,
} from '@/utils/canvasExtensions';
import { cn } from '@/lib/utils';

const HANDLE_HIT = 12;

interface CanvasExtensionResizeHandlesProps {
  extensions?: CanvasExtensions;
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  handMode?: boolean;
  onResizeStart: () => void;
  onResize: (
    side: CanvasExtensionSide,
    size: number,
    options?: { recordHistory?: boolean },
  ) => void;
}

function nextSizeForDrag(
  side: CanvasExtensionSide,
  startSize: number,
  dx: number,
  dy: number,
): number {
  switch (side) {
    case 'top':
    case 'bottom':
      return clampExtensionSize(startSize + dy);
    case 'left':
      return clampExtensionSize(startSize - dx);
    case 'right':
      return clampExtensionSize(startSize + dx);
    default:
      return startSize;
  }
}

export function CanvasExtensionResizeHandles({
  extensions,
  canvasWidth,
  canvasHeight,
  zoom,
  handMode = false,
  onResizeStart,
  onResize,
}: CanvasExtensionResizeHandlesProps) {
  const sizes = getExtensionSizes(extensions);
  const [activeSide, setActiveSide] = useState<CanvasExtensionSide | null>(null);
  const [previewSize, setPreviewSize] = useState<number | null>(null);
  const startSizeRef = useRef(0);

  const content = getContentDimensions(canvasWidth / zoom, canvasHeight / zoom, extensions);
  const cx = content.x * zoom;
  const cy = content.y * zoom;
  const cw = content.width * zoom;
  const ch = content.height * zoom;

  const beginResize = useCallback(
    (side: CanvasExtensionSide, e: React.PointerEvent<HTMLDivElement>) => {
      if (handMode) return;
      const startSize = sizes[side];
      if (startSize <= 0) return;

      e.stopPropagation();
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);

      startSizeRef.current = startSize;
      setActiveSide(side);
      setPreviewSize(startSize);
      onResizeStart();

      const startX = e.clientX;
      const startY = e.clientY;

      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startX) / zoom;
        const dy = (ev.clientY - startY) / zoom;
        const next = nextSizeForDrag(side, startSizeRef.current, dx, dy);
        setPreviewSize(next);
        onResize(side, next, { recordHistory: false });
      };

      const onEnd = () => {
        setActiveSide(null);
        setPreviewSize(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
    },
    [handMode, onResize, onResizeStart, sizes, zoom],
  );

  if (!sizes.top && !sizes.right && !sizes.bottom && !sizes.left) return null;

  const handles: {
    side: CanvasExtensionSide;
    style: CSSProperties;
    cursor: string;
    labelStyle: CSSProperties;
  }[] = [];

  if (sizes.top > 0) {
    handles.push({
      side: 'top',
      cursor: 'ns-resize',
      style: {
        left: 0,
        top: cy - HANDLE_HIT / 2,
        width: canvasWidth,
        height: HANDLE_HIT,
      },
      labelStyle: { left: '50%', top: cy + 8, transform: 'translateX(-50%)' },
    });
  }
  if (sizes.bottom > 0) {
    handles.push({
      side: 'bottom',
      cursor: 'ns-resize',
      style: {
        left: 0,
        top: cy + ch - HANDLE_HIT / 2,
        width: canvasWidth,
        height: HANDLE_HIT,
      },
      labelStyle: { left: '50%', top: cy + ch - 28, transform: 'translateX(-50%)' },
    });
  }
  if (sizes.left > 0) {
    handles.push({
      side: 'left',
      cursor: 'ew-resize',
      style: {
        left: cx - HANDLE_HIT / 2,
        top: cy,
        width: HANDLE_HIT,
        height: ch,
      },
      labelStyle: { left: cx + 8, top: cy + 8 },
    });
  }
  if (sizes.right > 0) {
    handles.push({
      side: 'right',
      cursor: 'ew-resize',
      style: {
        left: cx + cw - HANDLE_HIT / 2,
        top: cy,
        width: HANDLE_HIT,
        height: ch,
      },
      labelStyle: { left: cx + cw - 56, top: cy + 8 },
    });
  }

  return (
    <>
      {handles.map(({ side, style, cursor, labelStyle }) => {
        const isHorizontal = side === 'top' || side === 'bottom';
        const isActive = activeSide === side;
        const sizeLabel = isActive && previewSize != null ? previewSize : sizes[side];

        return (
          <div key={side}>
            <div
              data-editor-extension-handle="true"
              role="separator"
              aria-orientation={isHorizontal ? 'horizontal' : 'vertical'}
              aria-label={`Resize ${side} extension`}
              className={cn(
                'group/handle absolute z-[6] touch-none',
                handMode ? 'pointer-events-none' : 'pointer-events-auto',
                isActive && 'bg-primary/10',
              )}
              style={{ ...style, cursor: handMode ? 'default' : cursor }}
              onPointerDown={(e) => beginResize(side, e)}
            >
              <div
                className={cn(
                  'pointer-events-none absolute bg-primary transition-opacity',
                  isHorizontal
                    ? 'left-6 right-6 top-1/2 h-0.5 -translate-y-1/2'
                    : 'top-6 bottom-6 left-1/2 w-0.5 -translate-x-1/2',
                  isActive ? 'opacity-100' : 'opacity-0 group-hover/handle:opacity-70',
                )}
              />
            </div>

            {isActive && previewSize != null && (
              <div
                className="pointer-events-none absolute z-[7] rounded-md bg-popover px-2 py-1 text-[11px] font-medium tabular-nums text-foreground shadow-md ring-1 ring-border/60"
                style={labelStyle}
              >
                {sizeLabel}px
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
