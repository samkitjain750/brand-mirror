import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assetsApi } from '@/services';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { useEditorStore } from '@/store/editorStore';
import { useAuthStore } from '@/store/authStore';
import { useBrandAssets } from '@/hooks/useBrandAssets';
import { CanvasPlaceholder } from './CanvasPlaceholder';
import { CanvasBackground } from './CanvasBackground';
import { EditorZoomControls } from './EditorZoomControls';
import { useCanvasZoom } from '@/hooks/useCanvasZoom';
import { computeFitZoom } from '@/utils/canvasZoom';
import type { ResolvedPreview, Template } from '@/types';
import { cn } from '@/lib/utils';
import { TemplatePreview } from './TemplatePreview';
import { useEditorShortcuts } from '@/features/editor/hooks/useEditorShortcuts';
import { useTemplateFonts } from '@/features/editor/hooks/useTemplateFonts';
import { AlignmentGuides } from '@/features/editor/canvas/AlignmentGuides';
import { MarqueeSelection } from '@/features/editor/canvas/MarqueeSelection';
import { DistanceMeasurements } from '@/features/editor/canvas/DistanceMeasurements';
import { RulersAndGuides } from '@/features/editor/canvas/RulersAndGuides';
import { CanvasExtensionBands } from './CanvasExtensionBands';
import { CanvasExtensionResizeHandles } from './CanvasExtensionResizeHandles';
import { getContentDimensions, hasExtensions } from '@/utils/canvasExtensions';
import { resolveBackgroundMediaType } from '@/utils/backgroundMedia';
import { QuickActionsToolbar } from '@/features/editor/toolbar/QuickActionsToolbar';
import type { MarqueeRect } from '@/features/editor/types';
import { createPlaceholderForVariable } from '@/features/editor/utils/variables';
import { trackRecentVariable } from '@/features/editor/utils/variableRecent';
import { getLogoBoxPixels, isLogoPlaceholder } from '@/utils/logoDimensions';
import { MultiSelectionBox } from './MultiSelectionBox';
import { CanvasElementsLayer } from './CanvasElementsLayer';

interface EditorCanvasProps {
  previewResolved?: Partial<ResolvedPreview>;
  previewCaptureRef?: React.RefObject<HTMLDivElement | null>;
}

export function EditorCanvas({ previewResolved, previewCaptureRef }: EditorCanvasProps = {}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const { viewportRef } = useCanvasZoom();
  useEditorShortcuts();
  const hasCenteredRef = useRef(false);

  const {
    editorJson,
    backgroundImage,
    selectedIds,
    isPreviewMode,
    zoom,
    showGrid,
    layerMeta,
    activeGuides,
    updatePlaceholder,
    selectLayer,
    addPlaceholder,
    setBackground,
    setCanvasDimensions,
    setZoom,
    pendingAutoFit,
    clearPendingAutoFit,
    setMarquee,
    selectInMarquee,
    canvasGuides,
    guidesVisible,
    guidesLocked,
    addCanvasGuide,
    updateCanvasGuide,
    removeCanvasGuide,
    clearCanvasGuides,
    toggleGuidesVisible,
    toggleGuidesLocked,
    commitHistory,
    setSideExtensionSize,
    templateName,
    templateId,
  } = useEditorStore();

  const user = useAuthStore((s) => s.user);

  const [localMarquee, setLocalMarquee] = useState<MarqueeRect | null>(null);
  const [handToolEnabled, setHandToolEnabled] = useState(false);
  const [spacePanActive, setSpacePanActive] = useState(false);
  const [altInspectMode, setAltInspectMode] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const marqueeRef = useRef<MarqueeRect | null>(null);
  const marqueeAppendRef = useRef(false);
  const panRef = useRef<{ startX: number; startY: number; startLeft: number; startTop: number } | null>(null);

  const videoSizedRef = useRef(false);

  useEffect(() => {
    videoSizedRef.current = false;
  }, [backgroundImage]);

  const fitToView = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const { editorJson: json } = useEditorStore.getState();
    setZoom(
      computeFitZoom(
        json.canvasWidth,
        json.canvasHeight,
        viewport.clientWidth,
        viewport.clientHeight,
      ),
    );
  }, [setZoom, viewportRef]);

  useEffect(() => {
    if (!pendingAutoFit) return;
    const runFit = () => {
      fitToView();
      clearPendingAutoFit();
    };
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(runFit);
    });
    return () => cancelAnimationFrame(id);
  }, [
    pendingAutoFit,
    editorJson.canvasWidth,
    editorJson.canvasHeight,
    backgroundImage,
    fitToView,
    clearPendingAutoFit,
  ]);

  const resolved = useBrandAssets();
  const previewData = previewResolved ?? resolved;
  useTemplateFonts(editorJson);

  const previewTemplate = useMemo<Template>(
    () => ({
      id: templateId ?? 'draft',
      manufacturerId: user?.manufacturer?.id ?? 'preview',
      name: templateName || 'Untitled Template',
      caption: '',
      backgroundImage,
      visibility: 'PRIVATE',
      editorJson,
      createdAt: '',
      updatedAt: '',
      manufacturer: {
        companyName: user?.manufacturer?.companyName || 'Manufacturer',
        logo: resolved.manufacturerLogo ?? null,
        address: resolved.manufacturerAddress ?? null,
      },
    }),
    [
      backgroundImage,
      editorJson,
      resolved.manufacturerAddress,
      resolved.manufacturerLogo,
      templateId,
      templateName,
      user?.manufacturer?.address,
      user?.manufacturer?.companyName,
      user?.manufacturer?.id,
    ],
  );

  const bgType = resolveBackgroundMediaType(editorJson, backgroundImage);

  const handleVideoDimensions = useCallback(
    (vw: number, vh: number) => {
      if (videoSizedRef.current) return;
      videoSizedRef.current = true;
      setCanvasDimensions(vw, vh);
    },
    [setCanvasDimensions],
  );

  const displayWidth = editorJson.canvasWidth * zoom;
  const displayHeight = editorJson.canvasHeight * zoom;
  const contentRect = getContentDimensions(
    editorJson.canvasWidth,
    editorJson.canvasHeight,
    editorJson.extensions,
  );
  const contentDisplay = {
    left: contentRect.x * zoom,
    top: contentRect.y * zoom,
    width: contentRect.width * zoom,
    height: contentRect.height * zoom,
  };
  const canvasBgColor = editorJson.canvasBackgroundColor ?? '#ffffff';
  const gridSize = editorJson.gridSize ?? 16;
  const handMode = handToolEnabled || spacePanActive;
  const workspacePadding = 900;
  const workspaceWidth = displayWidth + workspacePadding * 2;
  const workspaceHeight = displayHeight + workspacePadding * 2;
  const canvasLeft = (workspaceWidth - displayWidth) / 2;
  const canvasTop = (workspaceHeight - displayHeight) / 2;

  const handleCanvasDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();

      const variableKey = e.dataTransfer.getData('application/x-editor-variable-key');
      const variableLabel = e.dataTransfer.getData('application/x-editor-variable-label');
      if (variableKey && variableLabel) {
        trackRecentVariable(variableKey);
        const placeholder = createPlaceholderForVariable(
          variableKey,
          variableLabel,
          editorJson.placeholders.length,
        );
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;
          placeholder.x = Math.max(0, Math.min(100 - placeholder.width, (px / displayWidth) * 100));
          placeholder.y = Math.max(0, Math.min(100 - placeholder.height, (py / displayHeight) * 100));
        }
        addPlaceholder(placeholder);
        toast({ title: 'Variable added' });
        return;
      }

      const file = e.dataTransfer.files[0];
      if (!file) return;
      try {
        const res = await assetsApi.uploadBackground(file);
        const { url, width, height, mediaType, posterUrl } = res.data.data;
        videoSizedRef.current = mediaType === 'video';
        setBackground(url, { mediaType, width, height, posterUrl });
        toast({ title: 'Background updated' });
      } catch (err) {
        toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' });
      }
    },
    [addPlaceholder, displayHeight, displayWidth, editorJson.placeholders.length, setBackground],
  );

  const startMarquee = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    // Allow drag-select on canvas/background media/workspace, but not when starting on a placeholder.
    if (target.closest('[data-editor-placeholder="true"]')) return;
    if (target.closest('[data-editor-extension-handle="true"]')) return;
    if (isPreviewMode || handMode) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    marqueeAppendRef.current = e.shiftKey || e.metaKey || e.ctrlKey;

    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    const m: MarqueeRect = { startX, startY, endX: startX, endY: startY };
    marqueeRef.current = m;
    setLocalMarquee(m);
    setMarquee(m);

    const onMove = (ev: MouseEvent) => {
      const next = {
        ...m,
        endX: ev.clientX - rect.left,
        endY: ev.clientY - rect.top,
      };
      marqueeRef.current = next;
      setLocalMarquee(next);
    };

    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const final = marqueeRef.current;
      if (final) {
        const append = marqueeAppendRef.current || ev.shiftKey || ev.metaKey || ev.ctrlKey;
        selectInMarquee(final, displayWidth, displayHeight, append);
      }
      marqueeRef.current = null;
      setLocalMarquee(null);
      setMarquee(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const selectionBounds = useMemo(() => {
    if (selectedIds.length < 2) return null;
    const selected = editorJson.placeholders.filter(
      (p) => selectedIds.includes(p.id) && !layerMeta[p.id]?.hidden,
    );
    if (selected.length < 2) return null;

    const rects = selected.map((p) => {
      if (isLogoPlaceholder(p.type)) {
        const logo = getLogoBoxPixels(p, editorJson.canvasWidth, editorJson.canvasHeight);
        const wPct = (logo.width / editorJson.canvasWidth) * 100;
        const hPct = (logo.height / editorJson.canvasHeight) * 100;
        return {
          left: (p.x / 100) * displayWidth,
          top: (p.y / 100) * displayHeight,
          right: ((p.x + wPct) / 100) * displayWidth,
          bottom: ((p.y + hPct) / 100) * displayHeight,
        };
      }
      return {
        left: (p.x / 100) * displayWidth,
        top: (p.y / 100) * displayHeight,
        right: ((p.x + p.width) / 100) * displayWidth,
        bottom: ((p.y + p.height) / 100) * displayHeight,
      };
    });

    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    const right = Math.max(...rects.map((r) => r.right));
    const bottom = Math.max(...rects.map((r) => r.bottom));

    return { left, top, width: right - left, height: bottom - top };
  }, [selectedIds, editorJson.placeholders, layerMeta, displayWidth, displayHeight]);

  const visiblePlaceholders = useMemo(
    () => editorJson.placeholders.filter((p) => !layerMeta[p.id]?.hidden),
    [editorJson.placeholders, layerMeta],
  );

  const toCanvasBounds = useCallback(
    (p: (typeof editorJson.placeholders)[number]) => {
      if (isLogoPlaceholder(p.type)) {
        const logo = getLogoBoxPixels(p, editorJson.canvasWidth, editorJson.canvasHeight);
        const wPct = (logo.width / editorJson.canvasWidth) * 100;
        const hPct = (logo.height / editorJson.canvasHeight) * 100;
        const left = (p.x / 100) * displayWidth;
        const top = (p.y / 100) * displayHeight;
        const right = ((p.x + wPct) / 100) * displayWidth;
        const bottom = ((p.y + hPct) / 100) * displayHeight;
        return { left, top, right, bottom, width: right - left, height: bottom - top };
      }
      const left = (p.x / 100) * displayWidth;
      const top = (p.y / 100) * displayHeight;
      const right = ((p.x + p.width) / 100) * displayWidth;
      const bottom = ((p.y + p.height) / 100) * displayHeight;
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    },
    [displayHeight, displayWidth, editorJson.canvasHeight, editorJson.canvasWidth],
  );

  const distanceOverlay = useMemo(() => {
    if (!altInspectMode || isPreviewMode) return { segments: [], hoverSize: null as null | { x: number; y: number; width: number; height: number } };

    const selectedVisible = visiblePlaceholders.filter((p) => selectedIds.includes(p.id));
    const measuredSelection = selectedVisible.length === 1
      ? toCanvasBounds(selectedVisible[0])
      : selectionBounds
        ? {
            left: selectionBounds.left,
            top: selectionBounds.top,
            right: selectionBounds.left + selectionBounds.width,
            bottom: selectionBounds.top + selectionBounds.height,
            width: selectionBounds.width,
            height: selectionBounds.height,
          }
        : null;

    const hoverSize =
      !selectedVisible.length && hoveredId
        ? (() => {
            const hovered = visiblePlaceholders.find((p) => p.id === hoveredId);
            if (!hovered) return null;
            const bounds = toCanvasBounds(hovered);
            return { x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height };
          })()
        : null;

    if (!measuredSelection) {
      return { segments: [], hoverSize };
    }

    const overlapX = (a: { left: number; right: number }, b: { left: number; right: number }) =>
      Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const overlapY = (a: { top: number; bottom: number }, b: { top: number; bottom: number }) =>
      Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

    const others = visiblePlaceholders
      .filter((p) => !selectedIds.includes(p.id))
      .map((p) => ({ id: p.id, ...toCanvasBounds(p) }));

    type SideCandidate = { gap: number; edge: number; mid: number; otherId?: string };
    const best: Record<'left' | 'right' | 'top' | 'bottom', SideCandidate> = {
      left: { gap: measuredSelection.left, edge: 0, mid: measuredSelection.top + measuredSelection.height / 2 },
      right: {
        gap: displayWidth - measuredSelection.right,
        edge: displayWidth,
        mid: measuredSelection.top + measuredSelection.height / 2,
      },
      top: { gap: measuredSelection.top, edge: 0, mid: measuredSelection.left + measuredSelection.width / 2 },
      bottom: {
        gap: displayHeight - measuredSelection.bottom,
        edge: displayHeight,
        mid: measuredSelection.left + measuredSelection.width / 2,
      },
    };

    for (const o of others) {
      const yOverlap = overlapY(measuredSelection, o);
      if (yOverlap > 0) {
        if (o.right <= measuredSelection.left) {
          const gap = measuredSelection.left - o.right;
          if (gap < best.left.gap) {
            best.left = { gap, edge: o.right, mid: Math.max(measuredSelection.top, o.top) + yOverlap / 2, otherId: o.id };
          }
        }
        if (o.left >= measuredSelection.right) {
          const gap = o.left - measuredSelection.right;
          if (gap < best.right.gap) {
            best.right = { gap, edge: o.left, mid: Math.max(measuredSelection.top, o.top) + yOverlap / 2, otherId: o.id };
          }
        }
      }

      const xOverlap = overlapX(measuredSelection, o);
      if (xOverlap > 0) {
        if (o.bottom <= measuredSelection.top) {
          const gap = measuredSelection.top - o.bottom;
          if (gap < best.top.gap) {
            best.top = { gap, edge: o.bottom, mid: Math.max(measuredSelection.left, o.left) + xOverlap / 2, otherId: o.id };
          }
        }
        if (o.top >= measuredSelection.bottom) {
          const gap = o.top - measuredSelection.bottom;
          if (gap < best.bottom.gap) {
            best.bottom = { gap, edge: o.top, mid: Math.max(measuredSelection.left, o.left) + xOverlap / 2, otherId: o.id };
          }
        }
      }
    }

    const withEqualSpacing: Record<'left' | 'right' | 'top' | 'bottom', boolean> = {
      left: false,
      right: false,
      top: false,
      bottom: false,
    };
    const equalTolerance = 1.25;
    if (best.left.otherId && best.right.otherId && Math.abs(best.left.gap - best.right.gap) <= equalTolerance) {
      withEqualSpacing.left = true;
      withEqualSpacing.right = true;
    }
    if (best.top.otherId && best.bottom.otherId && Math.abs(best.top.gap - best.bottom.gap) <= equalTolerance) {
      withEqualSpacing.top = true;
      withEqualSpacing.bottom = true;
    }

    const segments = [
      {
        id: 'dist-left',
        x1: best.left.edge,
        y1: best.left.mid,
        x2: measuredSelection.left,
        y2: best.left.mid,
        labelX: (best.left.edge + measuredSelection.left) / 2,
        labelY: best.left.mid - 10,
        label: `${Math.round(best.left.gap)} px`,
        isEqualSpacing: withEqualSpacing.left,
      },
      {
        id: 'dist-right',
        x1: measuredSelection.right,
        y1: best.right.mid,
        x2: best.right.edge,
        y2: best.right.mid,
        labelX: (measuredSelection.right + best.right.edge) / 2,
        labelY: best.right.mid - 10,
        label: `${Math.round(best.right.gap)} px`,
        isEqualSpacing: withEqualSpacing.right,
      },
      {
        id: 'dist-top',
        x1: best.top.mid,
        y1: best.top.edge,
        x2: best.top.mid,
        y2: measuredSelection.top,
        labelX: best.top.mid + 12,
        labelY: (best.top.edge + measuredSelection.top) / 2,
        label: `${Math.round(best.top.gap)} px`,
        isEqualSpacing: withEqualSpacing.top,
      },
      {
        id: 'dist-bottom',
        x1: best.bottom.mid,
        y1: measuredSelection.bottom,
        x2: best.bottom.mid,
        y2: best.bottom.edge,
        labelX: best.bottom.mid + 12,
        labelY: (measuredSelection.bottom + best.bottom.edge) / 2,
        label: `${Math.round(best.bottom.gap)} px`,
        isEqualSpacing: withEqualSpacing.bottom,
      },
    ];

    return { segments, hoverSize };
  }, [
    altInspectMode,
    displayHeight,
    displayWidth,
    hoveredId,
    isPreviewMode,
    selectedIds,
    selectionBounds,
    toCanvasBounds,
    visiblePlaceholders,
  ]);

  const centerCanvasInViewport = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollLeft = Math.max(0, (workspaceWidth - viewport.clientWidth) / 2);
    viewport.scrollTop = Math.max(0, (workspaceHeight - viewport.clientHeight) / 2);
  }, [viewportRef, workspaceWidth, workspaceHeight]);

  useEffect(() => {
    // Initial center when editor opens.
    if (hasCenteredRef.current) return;
    const id = requestAnimationFrame(() => {
      centerCanvasInViewport();
      hasCenteredRef.current = true;
    });
    return () => cancelAnimationFrame(id);
  }, [centerCanvasInViewport]);

  useEffect(() => {
    // Recenter when the logical canvas dimensions change (new background/template).
    const id = requestAnimationFrame(centerCanvasInViewport);
    return () => cancelAnimationFrame(id);
  }, [centerCanvasInViewport, editorJson.canvasWidth, editorJson.canvasHeight]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePanActive(true);
      } else if (e.key === 'Alt') {
        setAltInspectMode(true);
      } else if (e.key.toLowerCase() === 'h') {
        setHandToolEnabled((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePanActive(false);
      } else if (e.key === 'Alt') {
        setAltInspectMode(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const startPan = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!handMode) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (e.button !== 0 && e.button !== 1) return;
    e.preventDefault();
    setIsPanning(true);
    panRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startLeft: viewport.scrollLeft,
      startTop: viewport.scrollTop,
    };

    const onMove = (ev: MouseEvent) => {
      const pan = panRef.current;
      if (!pan || !viewportRef.current) return;
      const dx = ev.clientX - pan.startX;
      const dy = ev.clientY - pan.startY;
      viewportRef.current.scrollLeft = pan.startLeft - dx;
      viewportRef.current.scrollTop = pan.startTop - dy;
    };
    const onUp = () => {
      panRef.current = null;
      setIsPanning(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#0a0f18]">
      <EditorZoomControls
        onFitToView={fitToView}
        handMode={handToolEnabled}
        onToggleHandMode={() => setHandToolEnabled((prev) => !prev)}
      />
      <QuickActionsToolbar />

      <div
        ref={viewportRef}
        className={cn(
          'relative flex flex-1 overflow-auto scrollbar-thin',
          // Workspace background area
          'bg-[radial-gradient(circle_at_center,rgba(38,80,160,0.10)_0%,rgba(10,15,24,1)_62%),linear-gradient(to_right,rgba(148,163,184,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.045)_1px,transparent_1px)]',
          'bg-[size:100%_100%,36px_36px,36px_36px]',
          handMode && (isPanning ? 'cursor-grabbing' : 'cursor-grab'),
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleCanvasDrop}
        onMouseDown={startPan}
      >
        <div
          className="relative shrink-0"
          style={{ width: workspaceWidth, height: workspaceHeight }}
        >
          <div
            ref={canvasRef}
            className={cn(
              'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white shadow-2xl ring-1 ring-white/10 select-none',
              isPreviewMode ? 'overflow-hidden' : 'overflow-visible',
              showGrid &&
                !isPreviewMode &&
                'bg-[length:var(--grid)_var(--grid)] bg-[linear-gradient(rgba(0,0,0,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,.05)_1px,transparent_1px)]',
            )}
            style={{
              width: displayWidth,
              height: displayHeight,
              backgroundColor: canvasBgColor,
              ['--grid' as string]: `${gridSize * zoom}px`,
            }}
            onMouseDown={isPreviewMode ? undefined : startMarquee}
          >
            {isPreviewMode ? (
              <TemplatePreview
                ref={previewCaptureRef}
                template={previewTemplate}
                editorJson={{
                  ...editorJson,
                  placeholders: editorJson.placeholders.filter((p) => !layerMeta[p.id]?.hidden),
                }}
                resolved={previewData as ResolvedPreview}
                size={displayWidth}
                editable
                selectedPlaceholderId={selectedIds[0] ?? null}
                onSelectPlaceholder={(id) => {
                  if (id) selectLayer(id, false);
                  else useEditorStore.getState().setSelectedIds([]);
                }}
                onMovePlaceholder={(id, patch) => updatePlaceholder(id, patch)}
                onDragStart={() => commitHistory()}
              />
            ) : (
              <>
                <CanvasExtensionBands
                  extensions={editorJson.extensions}
                  canvasWidth={displayWidth}
                  canvasHeight={displayHeight}
                  zoom={zoom}
                />

                <CanvasExtensionResizeHandles
                  extensions={editorJson.extensions}
                  canvasWidth={displayWidth}
                  canvasHeight={displayHeight}
                  zoom={zoom}
                  handMode={handMode}
                  onResizeStart={() => commitHistory()}
                  onResize={setSideExtensionSize}
                />

                {hasExtensions(editorJson.extensions) && (
                  <div
                    className="pointer-events-none absolute z-[2] border border-dashed border-slate-400/50"
                    style={{
                      left: contentDisplay.left,
                      top: contentDisplay.top,
                      width: contentDisplay.width,
                      height: contentDisplay.height,
                    }}
                  />
                )}

                {backgroundImage && (
                  <div
                    className="absolute z-[3] overflow-hidden"
                    style={{
                      left: contentDisplay.left,
                      top: contentDisplay.top,
                      width: contentDisplay.width,
                      height: contentDisplay.height,
                    }}
                  >
                    <CanvasBackground
                      url={backgroundImage}
                      mediaType={bgType}
                      width={contentDisplay.width}
                      height={contentDisplay.height}
                      onVideoDimensions={handleVideoDimensions}
                    />
                  </div>
                )}

                <CanvasElementsLayer canvasWidth={displayWidth} canvasHeight={displayHeight}>
                <AlignmentGuides guides={activeGuides} />
                <DistanceMeasurements
                  segments={distanceOverlay.segments}
                  hoverSize={distanceOverlay.hoverSize}
                />
                {localMarquee && <MarqueeSelection rect={localMarquee} />}
                {selectionBounds && (
                  <MultiSelectionBox
                    displayBounds={selectionBounds}
                    zoom={zoom}
                    canvasWidth={editorJson.canvasWidth}
                    canvasHeight={editorJson.canvasHeight}
                    handMode={handMode}
                  />
                )}
                {editorJson.placeholders.map((placeholder) => {
                  if (layerMeta[placeholder.id]?.hidden) return null;
                  return (
                    <CanvasPlaceholder
                      key={placeholder.id}
                      placeholder={placeholder}
                      canvasWidth={displayWidth}
                      canvasHeight={displayHeight}
                      logicalWidth={editorJson.canvasWidth}
                      logicalHeight={editorJson.canvasHeight}
                      selected={selectedIds.includes(placeholder.id)}
                      locked={layerMeta[placeholder.id]?.locked}
                      previewMode={false}
                      resolved={resolved}
                      onSelect={(id, multi) => selectLayer(id, multi)}
                      onUpdate={updatePlaceholder}
                      onHoverChange={setHoveredId}
                      handMode={handMode}
                    />
                  );
                })}
              </CanvasElementsLayer>
              </>
            )}
          </div>
          {!isPreviewMode && (
            <RulersAndGuides
              canvasLeft={canvasLeft}
              canvasTop={canvasTop}
              canvasWidth={displayWidth}
              canvasHeight={displayHeight}
              guidesVisible={guidesVisible}
              guidesLocked={guidesLocked}
              guides={canvasGuides}
              onCreateGuide={(orientation, position) => addCanvasGuide(orientation, position)}
              onMoveGuide={updateCanvasGuide}
              onRemoveGuide={removeCanvasGuide}
              onClearGuides={clearCanvasGuides}
              onToggleGuides={toggleGuidesVisible}
              onToggleLockGuides={toggleGuidesLocked}
            />
          )}
        </div>
      </div>
    </div>
  );
}
