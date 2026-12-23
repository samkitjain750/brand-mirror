import { useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { getLogoBoxPixels, isLogoPlaceholder } from '@/utils/logoDimensions';

type AlignMode = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'middle';

export function useAlignToCanvas() {
  const editorJson = useEditorStore((s) => s.editorJson);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const updatePlaceholders = useEditorStore((s) => s.updatePlaceholders);
  const commitHistory = useEditorStore((s) => s.commitHistory);

  const alignToCanvas = useCallback(
    (mode: AlignMode) => {
      if (!selectedIds.length) return;
      const selectedSet = new Set(selectedIds);
      const items = editorJson.placeholders.filter((p) => selectedSet.has(p.id));
      if (!items.length) return;

      const toBounds = (p: (typeof items)[number]) => {
        if (isLogoPlaceholder(p.type)) {
          const px = getLogoBoxPixels(p, editorJson.canvasWidth, editorJson.canvasHeight);
          const wPct = (px.width / editorJson.canvasWidth) * 100;
          const hPct = (px.height / editorJson.canvasHeight) * 100;
          return {
            left: p.x,
            top: p.y,
            right: p.x + wPct,
            bottom: p.y + hPct,
            width: wPct,
            height: hPct,
            centerX: p.x + wPct / 2,
            centerY: p.y + hPct / 2,
          };
        }
        return {
          left: p.x,
          top: p.y,
          right: p.x + p.width,
          bottom: p.y + p.height,
          width: p.width,
          height: p.height,
          centerX: p.x + p.width / 2,
          centerY: p.y + p.height / 2,
        };
      };

      commitHistory();
      if (items.length === 1) {
        const p = items[0];
        const b = toBounds(p);
        const patch: { x?: number; y?: number } = {};
        if (mode === 'left') patch.x = 0;
        if (mode === 'right') patch.x = 100 - b.width;
        if (mode === 'top') patch.y = 0;
        if (mode === 'bottom') patch.y = 100 - b.height;
        if (mode === 'center') patch.x = (100 - b.width) / 2;
        if (mode === 'middle') patch.y = (100 - b.height) / 2;
        updatePlaceholder(p.id, patch);
        return;
      }

      const bounds = items.map(toBounds);
      const group = {
        left: Math.min(...bounds.map((b) => b.left)),
        top: Math.min(...bounds.map((b) => b.top)),
        right: Math.max(...bounds.map((b) => b.right)),
        bottom: Math.max(...bounds.map((b) => b.bottom)),
      };
      const groupCenterX = (group.left + group.right) / 2;
      const groupCenterY = (group.top + group.bottom) / 2;

      updatePlaceholders(
        items.map((p) => {
          const b = toBounds(p);
          let nextX = p.x;
          let nextY = p.y;
          if (mode === 'left') nextX = group.left;
          if (mode === 'right') nextX = group.right - b.width;
          if (mode === 'center') nextX = groupCenterX - b.width / 2;
          if (mode === 'top') nextY = group.top;
          if (mode === 'bottom') nextY = group.bottom - b.height;
          if (mode === 'middle') nextY = groupCenterY - b.height / 2;
          return {
            id: p.id,
            patch: {
              x: Math.max(0, Math.min(100 - b.width, nextX)),
              y: Math.max(0, Math.min(100 - b.height, nextY)),
            },
          };
        }),
      );
    },
    [commitHistory, editorJson, selectedIds, updatePlaceholder, updatePlaceholders],
  );

  return alignToCanvas;
}
