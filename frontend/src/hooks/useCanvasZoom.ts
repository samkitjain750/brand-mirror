import { useEffect, useRef, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;

/** Gentle multiplicative step for toolbar buttons. */
export const ZOOM_BUTTON_STEP = 1.08;

/** Clamp zoom to editor limits. */
export function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

function normalizeWheelDelta(e: WheelEvent, viewportHeight: number) {
  let delta = e.deltaY;
  if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 16;
  if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= viewportHeight;
  // Ignore trackpad / mouse spikes that cause jumps
  return Math.max(-60, Math.min(60, delta));
}

/**
 * Trackpad pinch (ctrl+wheel on macOS) and mouse zoom (ctrl/alt + wheel).
 * Wheel deltas are accumulated and applied once per animation frame for smooth zoom.
 */
export function useCanvasZoom() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const setZoom = useEditorStore((s) => s.setZoom);
  const zoomRef = useRef(useEditorStore.getState().zoom);
  const pendingDeltaRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    return useEditorStore.subscribe((state) => {
      zoomRef.current = state.zoom;
    });
  }, []);

  const flushWheelZoom = useCallback(() => {
    rafIdRef.current = null;
    const delta = pendingDeltaRef.current;
    pendingDeltaRef.current = 0;
    if (delta === 0) return;

    const sensitivity = 0.00085;
    const factor = Math.exp(-delta * sensitivity);
    const next = clampZoom(zoomRef.current * factor);
    if (Math.abs(next - zoomRef.current) < 0.0005) return;

    zoomRef.current = next;
    setZoom(next);
  }, [setZoom]);

  const applyWheelZoom = useCallback(
    (e: WheelEvent) => {
      const shouldZoom = e.ctrlKey || e.metaKey || e.altKey;
      if (!shouldZoom) return;

      e.preventDefault();
      e.stopPropagation();

      const viewportHeight = viewportRef.current?.clientHeight ?? 800;
      pendingDeltaRef.current += normalizeWheelDelta(e, viewportHeight);

      if (rafIdRef.current !== null) return;
      rafIdRef.current = requestAnimationFrame(flushWheelZoom);
    },
    [flushWheelZoom],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    el.addEventListener('wheel', applyWheelZoom, { passive: false });
    return () => {
      el.removeEventListener('wheel', applyWheelZoom);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [applyWheelZoom]);

  return { viewportRef, MIN_ZOOM, MAX_ZOOM };
}
