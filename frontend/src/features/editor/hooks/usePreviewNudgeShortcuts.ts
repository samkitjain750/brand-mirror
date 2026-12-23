import { useEffect, useRef } from 'react';

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

interface UsePreviewNudgeShortcutsOptions {
  enabled: boolean;
  selectedId: string | null;
  locked?: boolean;
  onNudge: (dxPct: number, dyPct: number) => void;
  commitHistory: () => void;
}

export function usePreviewNudgeShortcuts({
  enabled,
  selectedId,
  locked = false,
  onNudge,
  commitHistory,
}: UsePreviewNudgeShortcutsOptions) {
  const nudgeSessionRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (!ARROW_KEYS.has(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!selectedId || locked) return;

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

      onNudge(dx, dy);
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
  }, [commitHistory, enabled, locked, onNudge, selectedId]);
}
