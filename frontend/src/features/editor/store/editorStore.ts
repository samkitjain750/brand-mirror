import { create } from 'zustand';
import type {
  BackgroundMediaType,
  CanvasExtensionSide,
  EditorJson,
  EditorPlaceholder,
  ExtensionFill,
  LayerMeta,
  PlaceholderStyles,
} from '@/types';
import { DEFAULT_EDITOR_JSON } from '@/types';
import { inferLayerName, contentForLayerName } from '@/features/editor/utils/variables';
import { fitCanvasDimensions } from '@/utils/canvasDimensions';
import {
  clampExtensionSize,
  defaultExtensionFill,
  getContentRect,
  getExtensionSizes,
  mergeExtensions,
  shiftPlaceholdersOnExpand,
  shiftPlaceholdersOnShrink,
} from '@/utils/canvasExtensions';
import { getLogoBoxPixels, isLogoPlaceholder, normalizeLogoPlaceholder } from '@/utils/logoDimensions';
import { BACKGROUND_LAYER_ID, HISTORY_LIMIT } from '../constants';
import type { PlaceholderTemplate } from '../utils/elementLayoutPresets';
import { createDefaultEditorPlaceholders, templatesToPlaceholders } from '../utils/elementLayoutPresets';
import { snapRect } from '../utils/snap';
import { preloadTemplateFonts } from '../utils/fonts';
import { inferBackgroundMediaType } from '@/utils/backgroundMedia';
import type { CanvasGuide, DraftStatus, EditorMediaAsset, EditorSnapshot, GuideLine, MarqueeRect } from '../types';

function cloneSnapshot(s: EditorSnapshot): EditorSnapshot {
  return JSON.parse(JSON.stringify(s)) as EditorSnapshot;
}

function makeSnapshot(
  editorJson: EditorJson,
  backgroundImage: string | null,
  layerMeta: Record<string, LayerMeta>,
  canvasGuides: CanvasGuide[],
  rulersVisible: boolean,
  guidesVisible: boolean,
  guidesLocked: boolean,
): EditorSnapshot {
  return {
    editorJson: JSON.parse(JSON.stringify(editorJson)) as EditorJson,
    backgroundImage,
    layerMeta: { ...layerMeta },
    canvasGuides: JSON.parse(JSON.stringify(canvasGuides)) as CanvasGuide[],
    rulersVisible,
    guidesVisible,
    guidesLocked,
  };
}

function buildDefaultEditorJson(): EditorJson {
  return {
    ...DEFAULT_EDITOR_JSON,
    placeholders: createDefaultEditorPlaceholders(),
  };
}

const INITIAL_EDITOR_JSON = buildDefaultEditorJson();

function newId() {
  return `ph-${crypto.randomUUID().slice(0, 8)}`;
}

interface EditorState {
  editorJson: EditorJson;
  backgroundImage: string | null;
  selectedIds: string[];
  isPreviewMode: boolean;
  zoom: number;
  showGrid: boolean;
  templateName: string;
  templateCaption: string;
  templateId: string | null;
  layerMeta: Record<string, LayerMeta>;
  past: EditorSnapshot[];
  future: EditorSnapshot[];
  pendingAutoFit: boolean;
  activeGuides: GuideLine[];
  marquee: MarqueeRect | null;
  clipboard: EditorPlaceholder[] | null;
  copiedStyle: PlaceholderStyles | null;
  editorAssets: EditorMediaAsset[];
  draftStatus: DraftStatus;
  lastDraftSavedAt: string | null;
  canvasGuides: CanvasGuide[];
  rulersVisible: boolean;
  guidesVisible: boolean;
  guidesLocked: boolean;

  getSnapshot: () => EditorSnapshot;
  applySnapshot: (s: EditorSnapshot) => void;
  commitHistory: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  setEditorJson: (json: EditorJson) => void;
  setBackgroundImage: (url: string | null) => void;
  setBackground: (
    url: string | null,
    options?: {
      mediaType?: BackgroundMediaType;
      width?: number;
      height?: number;
      posterUrl?: string;
    },
  ) => void;
  setCanvasDimensions: (width: number, height: number) => void;
  setCanvasBackgroundColor: (color: string) => void;
  expandCanvasSide: (side: CanvasExtensionSide, pixels: number, fill?: ExtensionFill) => void;
  setSideExtensionSize: (
    side: CanvasExtensionSide,
    size: number,
    options?: { recordHistory?: boolean },
  ) => void;
  setSideExtensionFill: (side: CanvasExtensionSide, fill: ExtensionFill) => void;
  clearSideExtension: (side: CanvasExtensionSide) => void;
  setSelectedIds: (ids: string[]) => void;
  selectLayer: (id: string, multi?: boolean) => void;
  setPreviewMode: (mode: boolean) => void;
  setZoom: (zoom: number) => void;
  setShowGrid: (show: boolean) => void;
  setSnapToGrid: (enabled: boolean) => void;
  setGridSize: (size: 8 | 16 | 24) => void;
  setTemplateMeta: (name: string, caption: string, id?: string | null) => void;
  updatePlaceholder: (id: string, updates: Partial<EditorPlaceholder>) => void;
  updatePlaceholders: (updates: { id: string; patch: Partial<EditorPlaceholder> }[]) => void;
  nudgeSelected: (dxPct: number, dyPct: number) => void;
  applyLogoPreset: (id: string) => void;
  normalizeLogosOnCanvas: () => void;
  reorderLayers: (fromIndex: number, toIndex: number) => void;
  renameLayer: (id: string, name: string) => void;
  toggleLayerLock: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  addPlaceholder: (placeholder: EditorPlaceholder) => void;
  applyElementLayoutPreset: (templates: PlaceholderTemplate[]) => void;
  removePlaceholder: (id: string) => void;
  removeSelected: () => void;
  duplicateSelection: () => void;
  copySelection: () => void;
  pasteSelection: () => void;
  copyStyle: () => void;
  pasteStyle: () => void;
  addEditorAsset: (asset: Omit<EditorMediaAsset, 'id' | 'createdAt'>) => void;
  setActiveGuides: (guides: GuideLine[]) => void;
  clearActiveGuides: () => void;
  setMarquee: (rect: MarqueeRect | null) => void;
  selectInMarquee: (rect: MarqueeRect, canvasW: number, canvasH: number, append?: boolean) => void;
  setDraftStatus: (status: DraftStatus, savedAt?: string) => void;
  setRulersVisible: (visible: boolean) => void;
  toggleRulersVisible: () => void;
  setGuidesVisible: (visible: boolean) => void;
  toggleGuidesVisible: () => void;
  setGuidesLocked: (locked: boolean) => void;
  toggleGuidesLocked: () => void;
  addCanvasGuide: (orientation: 'horizontal' | 'vertical', position: number) => void;
  updateCanvasGuide: (id: string, position: number) => void;
  removeCanvasGuide: (id: string) => void;
  clearCanvasGuides: () => void;
  serializeForSave: () => EditorJson;
  undo: () => void;
  redo: () => void;
  resetEditor: () => void;
  loadTemplate: (
    id: string,
    name: string,
    caption: string,
    backgroundImage: string | null,
    editorJson: EditorJson,
  ) => void;
  clearPendingAutoFit: () => void;
  /** @deprecated use commitHistory */
  pushHistory: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  editorJson: INITIAL_EDITOR_JSON,
  backgroundImage: null,
  selectedIds: [],
  isPreviewMode: false,
  zoom: 1,
  showGrid: true,
  templateName: '',
  templateCaption: '',
  templateId: null,
  layerMeta: {},
  past: [],
  future: [],
  pendingAutoFit: false,
  activeGuides: [],
  marquee: null,
  clipboard: null,
  copiedStyle: null,
  editorAssets: [],
  draftStatus: 'idle',
  lastDraftSavedAt: null,
  canvasGuides: [],
  rulersVisible: false,
  guidesVisible: false,
  guidesLocked: false,

  getSnapshot: () => {
    const { editorJson, backgroundImage, layerMeta, canvasGuides, rulersVisible, guidesVisible, guidesLocked } = get();
    return makeSnapshot(editorJson, backgroundImage, layerMeta, canvasGuides, rulersVisible, guidesVisible, guidesLocked);
  },

  applySnapshot: (s) =>
    set({
      editorJson: s.editorJson,
      backgroundImage: s.backgroundImage,
      layerMeta: s.layerMeta,
      canvasGuides: s.canvasGuides ?? [],
      rulersVisible: s.rulersVisible ?? false,
      guidesVisible: s.guidesVisible ?? false,
      guidesLocked: s.guidesLocked ?? false,
    }),

  commitHistory: () => {
    const snap = cloneSnapshot(get().getSnapshot());
    const { past } = get();
    const nextPast = [...past, snap];
    if (nextPast.length > HISTORY_LIMIT) nextPast.shift();
    set({ past: nextPast, future: [] });
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  pushHistory: () => get().commitHistory(),

  setEditorJson: (editorJson) => set({ editorJson }),

  setBackgroundImage: (backgroundImage) => {
    get().commitHistory();
    set({ backgroundImage });
  },

  setBackground: (url, options) => {
    get().commitHistory();
    const { editorJson } = get();
    let nextJson = { ...editorJson };

    if (url && options?.width && options?.height) {
      const { width, height } = fitCanvasDimensions(options.width, options.height);
      const ext = getExtensionSizes(nextJson.extensions);
      nextJson = {
        ...nextJson,
        canvasWidth: width + ext.left + ext.right,
        canvasHeight: height + ext.top + ext.bottom,
        backgroundType: options.mediaType ?? 'image',
        backgroundPoster:
          options.mediaType === 'video' ? options.posterUrl ?? nextJson.backgroundPoster : undefined,
      };
      const normalizedPlaceholders = nextJson.placeholders.map((ph) => {
        if (!isLogoPlaceholder(ph.type)) return ph;
        return { ...ph, ...normalizeLogoPlaceholder(ph, width, height) };
      });
      nextJson = { ...nextJson, placeholders: normalizedPlaceholders };
    } else if (!url) {
      nextJson = { ...nextJson, backgroundType: undefined, backgroundPoster: undefined };
    } else if (options?.mediaType) {
      nextJson = {
        ...nextJson,
        backgroundType: options.mediaType,
        backgroundPoster:
          options.mediaType === 'video' ? options.posterUrl ?? nextJson.backgroundPoster : undefined,
      };
    }

    set({
      backgroundImage: url,
      editorJson: nextJson,
      pendingAutoFit: Boolean(url && options?.width && options?.height),
    });
  },

  clearPendingAutoFit: () => set({ pendingAutoFit: false }),

  setCanvasDimensions: (width, height) => {
    const { editorJson } = get();
    const fitted = fitCanvasDimensions(width, height);
    const ext = getExtensionSizes(editorJson.extensions);
    const newW = fitted.width + ext.left + ext.right;
    const newH = fitted.height + ext.top + ext.bottom;
    const content = getContentRect(editorJson);
    if (newW === editorJson.canvasWidth && newH === editorJson.canvasHeight) return;
    const placeholders = editorJson.placeholders.map((ph) => {
      if (!isLogoPlaceholder(ph.type)) return ph;
      return { ...ph, ...normalizeLogoPlaceholder(ph, content.width, content.height) };
    });
    set({
      editorJson: { ...editorJson, canvasWidth: newW, canvasHeight: newH, placeholders },
      pendingAutoFit: Boolean(get().backgroundImage),
    });
  },

  setCanvasBackgroundColor: (canvasBackgroundColor) => {
    get().commitHistory();
    set({ editorJson: { ...get().editorJson, canvasBackgroundColor } });
  },

  expandCanvasSide: (side, pixels, fill) => {
    const add = clampExtensionSize(pixels);
    if (add <= 0) return;
    get().commitHistory();
    const { editorJson } = get();
    const bg = editorJson.canvasBackgroundColor ?? '#ffffff';
    const current = editorJson.extensions?.[side];
    const nextExt = mergeExtensions(editorJson.extensions, side, {
      size: (current?.size ?? 0) + add,
      fill: current?.fill ?? fill ?? defaultExtensionFill(bg),
    });

    let placeholders = shiftPlaceholdersOnExpand(
      editorJson.placeholders,
      side,
      add,
      editorJson.canvasWidth,
      editorJson.canvasHeight,
    );

    const newW =
      side === 'left' || side === 'right'
        ? editorJson.canvasWidth + add
        : editorJson.canvasWidth;
    const newH =
      side === 'top' || side === 'bottom'
        ? editorJson.canvasHeight + add
        : editorJson.canvasHeight;

    const content = getContentRect({
      ...editorJson,
      canvasWidth: newW,
      canvasHeight: newH,
      extensions: nextExt,
    });
    placeholders = placeholders.map((ph) => {
      if (!isLogoPlaceholder(ph.type)) return ph;
      return { ...ph, ...normalizeLogoPlaceholder(ph, content.width, content.height) };
    });

    set({
      editorJson: {
        ...editorJson,
        canvasWidth: newW,
        canvasHeight: newH,
        extensions: nextExt,
        placeholders,
      },
    });
  },

  setSideExtensionSize: (side, size, options) => {
    const nextSize = clampExtensionSize(size);
    const { editorJson } = get();
    const current = editorJson.extensions?.[side]?.size ?? 0;
    if (nextSize === current) return;
    if (options?.recordHistory !== false) {
      get().commitHistory();
    }

    const delta = nextSize - current;
    let placeholders = editorJson.placeholders;
    if (delta > 0) {
      placeholders = shiftPlaceholdersOnExpand(
        placeholders,
        side,
        delta,
        editorJson.canvasWidth,
        editorJson.canvasHeight,
      );
    } else if (delta < 0) {
      placeholders = shiftPlaceholdersOnShrink(
        placeholders,
        side,
        -delta,
        editorJson.canvasWidth,
        editorJson.canvasHeight,
      );
    }

    const newW =
      side === 'left' || side === 'right'
        ? editorJson.canvasWidth + delta
        : editorJson.canvasWidth;
    const newH =
      side === 'top' || side === 'bottom'
        ? editorJson.canvasHeight + delta
        : editorJson.canvasHeight;

    const bg = editorJson.canvasBackgroundColor ?? '#ffffff';
    const nextExtensions = { ...editorJson.extensions };
    if (nextSize > 0) {
      nextExtensions[side] = {
        size: nextSize,
        fill: editorJson.extensions?.[side]?.fill ?? defaultExtensionFill(bg),
      };
    } else {
      delete nextExtensions[side];
    }
    const hasAny = Object.values(nextExtensions).some((v) => v && v.size > 0);

    set({
      editorJson: {
        ...editorJson,
        canvasWidth: Math.max(320, newW),
        canvasHeight: Math.max(320, newH),
        extensions: hasAny ? nextExtensions : undefined,
        placeholders,
      },
    });
  },

  setSideExtensionFill: (side, fill) => {
    get().commitHistory();
    const { editorJson } = get();
    const size = editorJson.extensions?.[side]?.size ?? 0;
    if (size <= 0) return;
    set({
      editorJson: {
        ...editorJson,
        extensions: mergeExtensions(editorJson.extensions, side, { size, fill }),
      },
    });
  },

  clearSideExtension: (side) => {
    get().setSideExtensionSize(side, 0);
  },

  setSelectedIds: (selectedIds) => set({ selectedIds }),
  selectLayer: (id, multi = false) => {
    const { selectedIds, editorJson } = get();
    if (multi) {
      set({
        selectedIds: selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
      });
      return;
    }

    const placeholder = editorJson.placeholders.find((p) => p.id === id);
    if (placeholder) {
      const name = placeholder.name?.trim() || inferLayerName(placeholder);
      const needsName = !placeholder.name?.trim();
      const contentKey = contentForLayerName(name, placeholder.text);

      if (needsName || contentKey) {
        const placeholders = editorJson.placeholders.map((p) =>
          p.id === id
            ? {
                ...p,
                ...(needsName ? { name } : {}),
                ...(contentKey ? { text: contentKey } : {}),
              }
            : p,
        );
        set({ selectedIds: [id], editorJson: { ...editorJson, placeholders } });
        return;
      }
    }

    set({ selectedIds: [id] });
  },

  setPreviewMode: (isPreviewMode) =>
    set({
      isPreviewMode,
      selectedIds: [],
      marquee: null,
      ...(isPreviewMode ? { pendingAutoFit: true, showGrid: false } : {}),
    }),
  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.1, zoom)) }),
  setShowGrid: (showGrid) => set({ showGrid }),

  setSnapToGrid: (snapToGrid) => {
    const { editorJson } = get();
    get().commitHistory();
    set({ editorJson: { ...editorJson, snapToGrid } });
  },

  setGridSize: (gridSize) => {
    const { editorJson } = get();
    get().commitHistory();
    set({ editorJson: { ...editorJson, gridSize } });
  },

  setTemplateMeta: (templateName, templateCaption, templateId = null) =>
    set({ templateName, templateCaption, templateId }),

  updatePlaceholder: (id, updates) => {
    const { editorJson } = get();
    const placeholders = editorJson.placeholders.map((p) =>
      p.id === id ? { ...p, ...updates, styles: { ...p.styles, ...updates.styles } } : p,
    );
    set({ editorJson: { ...editorJson, placeholders } });
  },

  updatePlaceholders: (updates) => {
    const { editorJson } = get();
    const map = new Map(updates.map((u) => [u.id, u.patch]));
    const placeholders = editorJson.placeholders.map((p) => {
      const patch = map.get(p.id);
      if (!patch) return p;
      return { ...p, ...patch, styles: { ...p.styles, ...patch.styles } };
    });
    set({ editorJson: { ...editorJson, placeholders } });
  },

  nudgeSelected: (dxPct, dyPct) => {
    const { selectedIds, editorJson, layerMeta } = get();
    const ids = selectedIds.filter(
      (id) => id !== BACKGROUND_LAYER_ID && !layerMeta[id]?.locked,
    );
    if (!ids.length || (dxPct === 0 && dyPct === 0)) return;

    const { canvasWidth: cw, canvasHeight: ch, snapToGrid, gridSize = 16 } = editorJson;

    const updates = ids
      .map((id) => {
        const p = editorJson.placeholders.find((ph) => ph.id === id);
        if (!p) return null;

        let nx = p.x + dxPct;
        let ny = p.y + dyPct;

        if (snapToGrid) {
          const wPx = (p.width / 100) * cw;
          const hPx = (p.height / 100) * ch;
          const snapped = snapRect(
            (nx / 100) * cw,
            (ny / 100) * ch,
            wPx,
            hPx,
            gridSize,
            true,
          );
          nx = (snapped.x / cw) * 100;
          ny = (snapped.y / ch) * 100;
        }

        return { id, patch: { x: nx, y: ny } };
      })
      .filter(Boolean) as { id: string; patch: Partial<EditorPlaceholder> }[];

    if (updates.length) get().updatePlaceholders(updates);
  },

  applyLogoPreset: (id) => {
    get().commitHistory();
    const { editorJson } = get();
    const placeholders = editorJson.placeholders.map((ph) => {
      if (ph.id !== id || !isLogoPlaceholder(ph.type)) return ph;
      const normalized = normalizeLogoPlaceholder(
        { ...ph, width: 15, height: 15 },
        editorJson.canvasWidth,
        editorJson.canvasHeight,
      );
      return { ...ph, ...normalized };
    });
    set({ editorJson: { ...editorJson, placeholders } });
  },

  normalizeLogosOnCanvas: () => {
    const { editorJson } = get();
    let changed = false;
    const placeholders = editorJson.placeholders.map((ph) => {
      if (!isLogoPlaceholder(ph.type)) return ph;
      const norm = normalizeLogoPlaceholder(ph, editorJson.canvasWidth, editorJson.canvasHeight);
      if (
        Math.abs(norm.width - ph.width) < 0.01 &&
        Math.abs(norm.height - ph.height) < 0.01 &&
        ph.styles?.size === 'square'
      ) {
        return ph;
      }
      changed = true;
      return { ...ph, ...norm };
    });
    if (changed) set({ editorJson: { ...editorJson, placeholders } });
  },

  reorderLayers: (fromIndex, toIndex) => {
    get().commitHistory();
    const { editorJson } = get();
    const placeholders = [...editorJson.placeholders];
    const [moved] = placeholders.splice(fromIndex, 1);
    placeholders.splice(toIndex, 0, moved);
    set({ editorJson: { ...editorJson, placeholders } });
  },

  renameLayer: (id, name) => {
    get().commitHistory();
    get().updatePlaceholder(id, { name });
  },

  toggleLayerLock: (id) => {
    const { layerMeta } = get();
    get().commitHistory();
    set({ layerMeta: { ...layerMeta, [id]: { ...layerMeta[id], locked: !layerMeta[id]?.locked } } });
  },

  toggleLayerVisibility: (id) => {
    const { layerMeta } = get();
    get().commitHistory();
    set({ layerMeta: { ...layerMeta, [id]: { ...layerMeta[id], hidden: !layerMeta[id]?.hidden } } });
  },

  addPlaceholder: (placeholder) => {
    get().commitHistory();
    const { editorJson } = get();
    const name = placeholder.name?.trim() || inferLayerName(placeholder);
    const text =
      placeholder.text?.trim() ||
      contentForLayerName(name, placeholder.text) ||
      placeholder.text ||
      '';
    const next = { ...placeholder, name, text };
    set({
      editorJson: { ...editorJson, placeholders: [...editorJson.placeholders, next] },
      selectedIds: [next.id],
    });
  },

  applyElementLayoutPreset: (templates) => {
    get().commitHistory();
    const { editorJson } = get();
    const placeholders = templatesToPlaceholders(templates);
    set({
      editorJson: { ...editorJson, placeholders },
      selectedIds: [],
      layerMeta: {},
    });
  },

  removePlaceholder: (id) => {
    get().commitHistory();
    const { editorJson, layerMeta, selectedIds } = get();
    const nextMeta = { ...layerMeta };
    delete nextMeta[id];
    set({
      editorJson: { ...editorJson, placeholders: editorJson.placeholders.filter((p) => p.id !== id) },
      layerMeta: nextMeta,
      selectedIds: selectedIds.filter((x) => x !== id),
    });
  },

  removeSelected: () => {
    const { selectedIds } = get();
    if (!selectedIds.length) return;
    get().commitHistory();
    const { editorJson, layerMeta } = get();
    const idSet = new Set(selectedIds);
    const nextMeta = { ...layerMeta };
    selectedIds.forEach((id) => delete nextMeta[id]);
    set({
      editorJson: { ...editorJson, placeholders: editorJson.placeholders.filter((p) => !idSet.has(p.id)) },
      layerMeta: nextMeta,
      selectedIds: [],
    });
  },

  duplicateSelection: () => {
    const { selectedIds, editorJson } = get();
    if (!selectedIds.length) return;
    get().commitHistory();
    const copies = editorJson.placeholders
      .filter((p) => selectedIds.includes(p.id))
      .map((p) => ({
        ...p,
        id: newId(),
        x: p.x + 2,
        y: p.y + 2,
        groupId: undefined,
      }));
    set({
      editorJson: { ...editorJson, placeholders: [...editorJson.placeholders, ...copies] },
      selectedIds: copies.map((c) => c.id),
    });
  },

  copySelection: () => {
    const { selectedIds, editorJson } = get();
    const items = editorJson.placeholders.filter((p) => selectedIds.includes(p.id));
    if (items.length) set({ clipboard: JSON.parse(JSON.stringify(items)) });
  },

  pasteSelection: () => {
    const { clipboard, editorJson } = get();
    if (!clipboard?.length) return;
    get().commitHistory();
    const pasted = clipboard.map((p) => ({
      ...p,
      id: newId(),
      x: p.x + 3,
      y: p.y + 3,
      groupId: undefined,
    }));
    set({
      editorJson: { ...editorJson, placeholders: [...editorJson.placeholders, ...pasted] },
      selectedIds: pasted.map((p) => p.id),
    });
  },

  copyStyle: () => {
    const { selectedIds, editorJson } = get();
    const first = editorJson.placeholders.find((p) => p.id === selectedIds[0]);
    if (first?.styles) set({ copiedStyle: { ...first.styles } });
  },

  pasteStyle: () => {
    const { copiedStyle, selectedIds } = get();
    if (!copiedStyle || !selectedIds.length) return;
    get().commitHistory();
    selectedIds.forEach((id) => get().updatePlaceholder(id, { styles: { ...copiedStyle } }));
  },

  addEditorAsset: (asset) => {
    const entry: EditorMediaAsset = {
      ...asset,
      id: newId(),
      createdAt: new Date().toISOString(),
    };
    set({ editorAssets: [entry, ...get().editorAssets] });
  },

  setActiveGuides: (activeGuides) => set({ activeGuides }),
  clearActiveGuides: () => set({ activeGuides: [] }),
  setMarquee: (marquee) => set({ marquee }),
  setDraftStatus: (draftStatus, savedAt) =>
    set({ draftStatus, lastDraftSavedAt: savedAt ?? get().lastDraftSavedAt }),

  setRulersVisible: (rulersVisible) => set({ rulersVisible }),
  toggleRulersVisible: () => set({ rulersVisible: !get().rulersVisible }),
  setGuidesVisible: (guidesVisible) => set({ guidesVisible }),
  toggleGuidesVisible: () => set({ guidesVisible: !get().guidesVisible }),
  setGuidesLocked: (guidesLocked) => set({ guidesLocked }),
  toggleGuidesLocked: () => set({ guidesLocked: !get().guidesLocked }),
  addCanvasGuide: (orientation, position) => {
    get().commitHistory();
    const clamped = orientation === 'vertical'
      ? Math.max(0, Math.min(get().editorJson.canvasWidth * get().zoom, position))
      : Math.max(0, Math.min(get().editorJson.canvasHeight * get().zoom, position));
    set({
      canvasGuides: [...get().canvasGuides, { id: `guide-${crypto.randomUUID().slice(0, 8)}`, orientation, position: clamped }],
    });
  },
  updateCanvasGuide: (id, position) => {
    const { canvasGuides } = get();
    set({ canvasGuides: canvasGuides.map((g) => (g.id === id ? { ...g, position } : g)) });
  },
  removeCanvasGuide: (id) => {
    get().commitHistory();
    set({ canvasGuides: get().canvasGuides.filter((g) => g.id !== id) });
  },
  clearCanvasGuides: () => {
    if (!get().canvasGuides.length) return;
    get().commitHistory();
    set({ canvasGuides: [] });
  },

  selectInMarquee: (rect, canvasW, canvasH, append = false) => {
    const left = Math.min(rect.startX, rect.endX);
    const right = Math.max(rect.startX, rect.endX);
    const top = Math.min(rect.startY, rect.endY);
    const bottom = Math.max(rect.startY, rect.endY);
    const width = right - left;
    const height = bottom - top;

    const { editorJson, layerMeta, selectedIds } = get();
    const { canvasWidth, canvasHeight } = editorJson;

    if (width < 4 && height < 4) {
      if (!append) set({ selectedIds: [] });
      return;
    }

    const ids = editorJson.placeholders
      .filter((p) => !layerMeta[p.id]?.hidden && !layerMeta[p.id]?.locked)
      .filter((p) => {
        let px: number;
        let py: number;
        let pw: number;
        let ph: number;

        if (isLogoPlaceholder(p.type)) {
          const logo = getLogoBoxPixels(p, canvasWidth, canvasHeight);
          px = (p.x / 100) * canvasW;
          py = (p.y / 100) * canvasH;
          pw = (logo.width / canvasWidth) * canvasW;
          ph = (logo.height / canvasHeight) * canvasH;
        } else {
          px = (p.x / 100) * canvasW;
          py = (p.y / 100) * canvasH;
          pw = (p.width / 100) * canvasW;
          ph = (p.height / 100) * canvasH;
        }

        return px < right && px + pw > left && py < bottom && py + ph > top;
      })
      .map((p) => p.id);

    if (append) {
      const merged = new Set([
        ...selectedIds.filter((id) => id !== BACKGROUND_LAYER_ID),
        ...ids,
      ]);
      set({ selectedIds: [...merged] });
    } else {
      set({ selectedIds: ids });
    }
  },

  serializeForSave: () => {
    const { editorJson, layerMeta } = get();
    return {
      ...editorJson,
      layerMeta,
      snapToGrid: editorJson.snapToGrid,
      gridSize: editorJson.gridSize,
    };
  },

  undo: () => {
    const { past, future } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    const current = cloneSnapshot(get().getSnapshot());
    set({
      past: past.slice(0, -1),
      future: [current, ...future],
      ...prev,
    });
  },

  redo: () => {
    const { future, past } = get();
    if (!future.length) return;
    const next = future[0];
    const current = cloneSnapshot(get().getSnapshot());
    set({
      future: future.slice(1),
      past: [...past, current],
      ...next,
    });
  },

  resetEditor: () =>
    set({
      editorJson: buildDefaultEditorJson(),
      backgroundImage: null,
      selectedIds: [],
      isPreviewMode: false,
      zoom: 1,
      showGrid: true,
      templateName: '',
      templateCaption: '',
      templateId: null,
      layerMeta: {},
      past: [],
      future: [],
      pendingAutoFit: false,
      activeGuides: [],
      marquee: null,
      clipboard: null,
      copiedStyle: null,
      editorAssets: [],
      draftStatus: 'idle',
      lastDraftSavedAt: null,
      canvasGuides: [],
      rulersVisible: false,
      guidesVisible: false,
      guidesLocked: false,
    }),

  loadTemplate: (id, name, caption, backgroundImage, editorJson) => {
    const normalizedPlaceholders = editorJson.placeholders.map((ph) => {
      if (!isLogoPlaceholder(ph.type)) return ph;
      return { ...ph, ...normalizeLogoPlaceholder(ph, editorJson.canvasWidth, editorJson.canvasHeight) };
    });
    set({
      templateId: id,
      templateName: name,
      templateCaption: caption,
      backgroundImage,
      editorJson: {
        ...editorJson,
        placeholders: normalizedPlaceholders,
        backgroundType:
          editorJson.backgroundType ??
          inferBackgroundMediaType(backgroundImage) ??
          (backgroundImage ? 'image' : undefined),
        snapToGrid: editorJson.snapToGrid ?? false,
        gridSize: editorJson.gridSize ?? 16,
      },
      selectedIds: [],
      isPreviewMode: false,
      layerMeta: editorJson.layerMeta ?? {},
      past: [],
      future: [],
      pendingAutoFit: Boolean(backgroundImage),
      activeGuides: [],
      marquee: null,
      draftStatus: 'idle',
      canvasGuides: [],
      rulersVisible: false,
      guidesVisible: false,
      guidesLocked: false,
    });
    void preloadTemplateFonts({
      ...editorJson,
      placeholders: normalizedPlaceholders,
    });
  },
}));
