import { useEffect, useRef } from 'react';
import { useEditorStore } from '../store/editorStore';
import { clampZoom, ZOOM_BUTTON_STEP } from '@/hooks/useCanvasZoom';

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useEditorShortcuts() {
  const {
    setZoom,
    undo,
    redo,
    removeSelected,
    duplicateSelection,
    copySelection,
    pasteSelection,
    copyStyle,
    pasteStyle,
    isPreviewMode,
    nudgeSelected,
    commitHistory,
    toggleGuidesVisible,
    clearCanvasGuides,
  } = useEditorStore();

  const nudgeSessionRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if (mod && (e.key === 'Z' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && e.key === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (isPreviewMode) return;

      if (e.shiftKey && !mod && !e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        toggleGuidesVisible();
        return;
      }
      if (e.shiftKey && e.altKey && !mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        clearCanvasGuides();
        return;
      }

      if (mod && e.key === 'c') {
        e.preventDefault();
        copySelection();
        return;
      }
      if (mod && e.key === 'v') {
        e.preventDefault();
        pasteSelection();
        return;
      }
      if (mod && e.key === 'd') {
        e.preventDefault();
        duplicateSelection();
        return;
      }
      if (mod && e.altKey && e.key === 'c') {
        e.preventDefault();
        copyStyle();
        return;
      }
      if (mod && e.altKey && e.key === 'v') {
        e.preventDefault();
        pasteStyle();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeSelected();
        return;
      }

      if (ARROW_KEYS.has(e.key) && !mod && !e.altKey) {
        const { selectedIds } = useEditorStore.getState();
        if (!selectedIds.length) return;

        e.preventDefault();

        if (!nudgeSessionRef.current) {
          commitHistory();
          nudgeSessionRef.current = true;
        }

        const step = e.shiftKey ? 2 : 0.5;
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowLeft') dx = -step;
        if (e.key === 'ArrowRight') dx = step;
        if (e.key === 'ArrowUp') dy = -step;
        if (e.key === 'ArrowDown') dy = step;

        nudgeSelected(dx, dy);
        return;
      }

      if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom(clampZoom(useEditorStore.getState().zoom * ZOOM_BUTTON_STEP));
      } else if (mod && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        setZoom(clampZoom(useEditorStore.getState().zoom / ZOOM_BUTTON_STEP));
      } else if (mod && e.key === '0') {
        e.preventDefault();
        setZoom(1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (ARROW_KEYS.has(e.key)) {
        nudgeSessionRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    setZoom,
    undo,
    redo,
    removeSelected,
    duplicateSelection,
    copySelection,
    pasteSelection,
    copyStyle,
    pasteStyle,
    isPreviewMode,
    nudgeSelected,
    commitHistory,
    toggleGuidesVisible,
    clearCanvasGuides,
  ]);
}
