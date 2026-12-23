import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import { useEditorStore } from '@/store/editorStore';
import {
  getGroupBoundsPx,
  normalizeGroupBoundsUniform,
  scaleGroupUniform,
  scalePlaceholdersToGroup,
  type BoundsPx,
} from '@/features/editor/utils/placeholderBounds';
import type { EditorPlaceholder } from '@/types';
import { constrainAxisDrag, type AxisLock } from '@/features/editor/utils/axisDrag';
import { NumberInput } from '@/components/primitives/NumberInput';
import { cn } from '@/lib/utils';

interface MultiSelectionBoxProps {
  displayBounds: { left: number; top: number; width: number; height: number };
  zoom: number;
  canvasWidth: number;
  canvasHeight: number;
  handMode?: boolean;
}

export function MultiSelectionBox({
  displayBounds,
  zoom,
  canvasWidth,
  canvasHeight,
  handMode = false,
}: MultiSelectionBoxProps) {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editorJson = useEditorStore((s) => s.editorJson);
  const layerMeta = useEditorStore((s) => s.layerMeta);
  const updatePlaceholders = useEditorStore((s) => s.updatePlaceholders);
  const commitHistory = useEditorStore((s) => s.commitHistory);

  const resizeSnapshotRef = useRef<{
    group: BoundsPx;
    items: EditorPlaceholder[];
    aspectRatio: number;
  } | null>(null);
  const [lockAspectRatio, setLockAspectRatio] = useState<number | undefined>(undefined);
  const dragSnapshotRef = useRef<{
    startBoxLeft: number;
    startBoxTop: number;
    items: EditorPlaceholder[];
    axisLock: AxisLock | null;
  } | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAxis, setDragAxis] = useState<'x' | 'y' | 'both'>('both');
  const [box, setBox] = useState(displayBounds);
  useEffect(() => {
    if (!isResizing && !isDragging) setBox(displayBounds);
  }, [displayBounds, isResizing, isDragging]);

  const selectedItems = useMemo(
    () =>
      editorJson.placeholders.filter(
        (p) => selectedIds.includes(p.id) && !layerMeta[p.id]?.hidden,
      ),
    [editorJson.placeholders, layerMeta, selectedIds],
  );

  const groupLogical = useMemo(
    () => getGroupBoundsPx(selectedItems, canvasWidth, canvasHeight),
    [selectedItems, canvasWidth, canvasHeight],
  );

  const displayW = Math.round(box.width);
  const displayH = Math.round(box.height);

  const applyGroupResize = useCallback(
    (nextDisplay: BoundsPx) => {
      const snap = resizeSnapshotRef.current;
      if (!snap) return;

      const proposed: BoundsPx = {
        left: nextDisplay.left / zoom,
        top: nextDisplay.top / zoom,
        width: nextDisplay.width / zoom,
        height: nextDisplay.height / zoom,
      };
      const groupNext = normalizeGroupBoundsUniform(snap.group, proposed);

      const updates = scalePlaceholdersToGroup(
        snap.items,
        snap.group,
        groupNext,
        canvasWidth,
        canvasHeight,
        { uniform: true },
      );
      if (updates.length) updatePlaceholders(updates);
    },
    [canvasHeight, canvasWidth, updatePlaceholders, zoom],
  );

  const applyGroupDrag = useCallback(
    (nextLeft: number, nextTop: number, shiftKey = false) => {
      const snap = dragSnapshotRef.current;
      if (!snap) return;

      const constrained = constrainAxisDrag(
        snap.startBoxLeft,
        snap.startBoxTop,
        nextLeft,
        nextTop,
        shiftKey,
        snap.axisLock,
      );
      snap.axisLock = constrained.axis;
      if (constrained.axis === 'horizontal') setDragAxis('x');
      else if (constrained.axis === 'vertical') setDragAxis('y');
      nextLeft = constrained.x;
      nextTop = constrained.y;

      const dxDisplay = nextLeft - snap.startBoxLeft;
      const dyDisplay = nextTop - snap.startBoxTop;
      const dxPct = (dxDisplay / zoom / canvasWidth) * 100;
      const dyPct = (dyDisplay / zoom / canvasHeight) * 100;
      const updates = snap.items.map((p) => ({
        id: p.id,
        patch: { x: p.x + dxPct, y: p.y + dyPct },
      }));
      if (updates.length) updatePlaceholders(updates);
    },
    [canvasHeight, canvasWidth, updatePlaceholders, zoom],
  );

  const applyUniformScale = useCallback(
    (scale: number) => {
      if (!selectedItems.length || scale <= 0) return;
      commitHistory();
      const updates = scaleGroupUniform(
        selectedItems,
        groupLogical,
        scale,
        canvasWidth,
        canvasHeight,
      );
      if (updates.length) updatePlaceholders(updates);
    },
    [canvasHeight, canvasWidth, commitHistory, groupLogical, selectedItems, updatePlaceholders],
  );

  const scaleFromWidth = (w: number) => {
    if (displayW > 0) applyUniformScale(w / displayW);
  };

  const scaleFromHeight = (h: number) => {
    if (displayH > 0) applyUniformScale(h / displayH);
  };

  if (selectedItems.length < 2) return null;

  return (
    <Rnd
      className="z-[40]"
      size={{ width: box.width, height: box.height }}
      position={{ x: box.left, y: box.top }}
      disableDragging={handMode}
      dragAxis={dragAxis}
      onDragStart={() => {
        setIsDragging(true);
        setDragAxis('both');
        dragSnapshotRef.current = {
          startBoxLeft: box.left,
          startBoxTop: box.top,
          items: selectedItems.map((p) => JSON.parse(JSON.stringify(p)) as EditorPlaceholder),
          axisLock: null,
        };
        commitHistory();
      }}
      onDrag={(e, d) => {
        const snap = dragSnapshotRef.current;
        if (!snap) return;
        const constrained = constrainAxisDrag(
          snap.startBoxLeft,
          snap.startBoxTop,
          d.x,
          d.y,
          e.shiftKey,
          snap.axisLock,
        );
        snap.axisLock = constrained.axis;
        setBox((prev) => ({ ...prev, left: constrained.x, top: constrained.y }));
        applyGroupDrag(constrained.x, constrained.y, e.shiftKey);
      }}
      onDragStop={(e, d) => {
        const snap = dragSnapshotRef.current;
        if (!snap) return;
        const constrained = constrainAxisDrag(
          snap.startBoxLeft,
          snap.startBoxTop,
          d.x,
          d.y,
          e.shiftKey,
          snap.axisLock,
        );
        setBox((prev) => ({ ...prev, left: constrained.x, top: constrained.y }));
        applyGroupDrag(constrained.x, constrained.y, e.shiftKey);
        dragSnapshotRef.current = null;
        setIsDragging(false);
        setDragAxis('both');
      }}
      enableResizing={
        handMode
          ? false
          : {
              top: true,
              right: true,
              bottom: true,
              left: true,
              topRight: true,
              bottomRight: true,
              bottomLeft: true,
              topLeft: true,
            }
      }
      lockAspectRatio={lockAspectRatio}
      onResizeStart={() => {
        setIsResizing(true);
        const ratio = box.width > 0 && box.height > 0 ? box.width / box.height : 1;
        setLockAspectRatio(ratio);
        resizeSnapshotRef.current = {
          group: { ...groupLogical },
          items: selectedItems.map((p) => JSON.parse(JSON.stringify(p)) as EditorPlaceholder),
          aspectRatio: ratio,
        };
        commitHistory();
      }}
      onResize={(_e, _dir, ref, _delta, position) => {
        const snap = resizeSnapshotRef.current;
        let width = parseFloat(ref.style.width);
        let height = parseFloat(ref.style.height);
        if (snap && snap.aspectRatio > 0) {
          height = width / snap.aspectRatio;
        }
        const next = { left: position.x, top: position.y, width, height };
        setBox(next);
        applyGroupResize(next);
      }}
      onResizeStop={(_e, _dir, ref, _delta, position) => {
        const snap = resizeSnapshotRef.current;
        let width = parseFloat(ref.style.width);
        let height = parseFloat(ref.style.height);
        if (snap && snap.aspectRatio > 0) {
          height = width / snap.aspectRatio;
        }
        const next = { left: position.x, top: position.y, width, height };
        setBox(next);
        applyGroupResize(next);
        resizeSnapshotRef.current = null;
        setIsResizing(false);
        setLockAspectRatio(undefined);
      }}
      style={{ pointerEvents: handMode ? 'none' : 'auto' }}
      resizeHandleStyles={{
        top: handleStyle,
        right: handleStyle,
        bottom: handleStyle,
        left: handleStyle,
        topRight: cornerHandleStyle,
        bottomRight: cornerHandleStyle,
        bottomLeft: cornerHandleStyle,
        topLeft: cornerHandleStyle,
      }}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 border-2 border-dashed border-primary/80 bg-primary/5',
          !handMode && 'cursor-move',
        )}
        style={{ boxShadow: '0 0 0 1px rgba(59,130,246,0.18)' }}
      />

      <div
        className="pointer-events-auto absolute left-1/2 top-full z-50 mt-2 flex -translate-x-1/2 select-none items-center gap-2 rounded-lg border border-border/80 bg-popover px-2.5 py-1.5 shadow-lg"
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <label className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
          W
          <NumberInput
            value={displayW}
            min={1}
            integer
            onChange={scaleFromWidth}
            className="h-6 w-[4.75rem] rounded-lg"
            inputClassName="text-center"
            title="Selection width (px)"
          />
        </label>
        <label className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
          H
          <NumberInput
            value={displayH}
            min={1}
            integer
            onChange={scaleFromHeight}
            className="h-6 w-[4.75rem] rounded-lg"
            inputClassName="text-center"
            title="Selection height (px)"
          />
        </label>
        <span className="text-[10px] text-muted-foreground">px</span>
      </div>
    </Rnd>
  );
}

const handleStyle: React.CSSProperties = {
  width: 6,
  height: 6,
  background: 'hsl(var(--primary))',
  border: '1px solid white',
  borderRadius: 1,
};

const cornerHandleStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  background: 'hsl(var(--primary))',
  border: '1px solid white',
  borderRadius: 2,
};
