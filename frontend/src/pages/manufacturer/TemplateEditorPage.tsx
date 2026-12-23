import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { LayersPanel } from '@/features/editor/layers/LayersPanel';
import { EditorCanvas } from '@/components/editor/EditorCanvas';
import { PropertiesPanel } from '@/components/editor/PropertiesPanel';
import { EditorTopBar } from '@/components/editor/EditorTopBar';
import { useEditorStore } from '@/store/editorStore';
import { usePreviewNudgeShortcuts } from '@/features/editor/hooks/usePreviewNudgeShortcuts';
import { PreviewStyleToolbar } from '@/components/editor/PreviewStyleToolbar';
import { useAuthStore } from '@/store/authStore';
import { useBrandAssets } from '@/hooks/useBrandAssets';
import { resolveRetailerLogo } from '@/utils/storeLogo';
import {
  backgroundMediaFilename,
  exportPreviewElement,
  previewExportFilename,
  triggerImageDownload,
  triggerMediaFileDownload,
} from '@/features/editor/utils/exportPreviewImage';
import type { PreviewExportFormat } from '@/features/editor/utils/previewExportFormats';
import { retailersApi } from '@/services';
import type { Retailer } from '@/types';
import { toast } from '@/components/ui/use-toast';
import {
  PreviewRetailerBar,
  type PreviewRetailerState,
} from '@/features/editor/panels/PreviewRetailerBar';
import {
  addressFormFromEntity,
  EMPTY_ADDRESS_FORM,
  formatFullAddress,
} from '@/lib/address';
import { DesignStudioUnavailable } from '@/components/editor/DesignStudioUnavailable';
import { useDesignStudioViewport } from '@/hooks/useDesignStudioViewport';
import { useTemplateFromUrl } from '@/features/editor/hooks/useTemplateFromUrl';
import { getErrorMessage } from '@/services/api';

function retailerToPreviewState(retailer?: Retailer): PreviewRetailerState {
  if (!retailer) {
    return {
      storeName: '',
      retailerName: '',
      phone: '',
      logo: null,
      ...EMPTY_ADDRESS_FORM,
    };
  }

  return {
    storeName: retailer.storeName,
    retailerName: retailer.retailerName?.trim() ?? '',
    phone: retailer.phone ?? '',
    logo: retailer.logo ?? null,
    ...addressFormFromEntity(retailer),
  };
}

function TemplateEditorContent() {
  const navigate = useNavigate();
  const { isLoadingTemplate, templateLoadError } = useTemplateFromUrl();
  const normalizeLogosOnCanvas = useEditorStore((s) => s.normalizeLogosOnCanvas);
  const isPreviewMode = useEditorStore((s) => s.isPreviewMode);
  const editorJson = useEditorStore((s) => s.editorJson);
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const commitHistory = useEditorStore((s) => s.commitHistory);
  const layerMeta = useEditorStore((s) => s.layerMeta);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const zoom = useEditorStore((s) => s.zoom);
  const brandAssets = useBrandAssets();
  const [previewHydrated, setPreviewHydrated] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedRetailerId, setSelectedRetailerId] = useState<string>('custom');
  const [previewRetailer, setPreviewRetailer] = useState<PreviewRetailerState>({
    storeName: brandAssets.storeName ?? '',
    retailerName: brandAssets.retailerName ?? '',
    phone: brandAssets.retailerPhone ?? '',
    logo: brandAssets.retailerLogo ?? null,
    ...addressFormFromEntity({ address: brandAssets.retailerAddress }),
  });
  const previewCaptureRef = useRef<HTMLDivElement>(null);
  const lastSyncedRetailerId = useRef<string | null>(null);
  const user = useAuthStore((s) => s.user);
  const previewStorageKey = `mirror.previewRetailer.${user?.manufacturer?.id ?? 'default'}`;
  const { data: retailers = [] } = useQuery({
    queryKey: ['retailers'],
    queryFn: async () => (await retailersApi.getAll()).data.data,
  });

  useEffect(() => {
    if (!templateLoadError) return;
    toast({
      title: 'Could not open template',
      description: getErrorMessage(templateLoadError),
      variant: 'destructive',
    });
    navigate('/manufacturer/templates', { replace: true });
  }, [navigate, templateLoadError]);

  useEffect(() => {
    normalizeLogosOnCanvas();
  }, [normalizeLogosOnCanvas]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(previewStorageKey);
      if (!raw) {
        setPreviewHydrated(true);
        return;
      }
      const parsed = JSON.parse(raw) as {
        selectedRetailerId?: string;
        retailer?: Partial<PreviewRetailerState> & { address?: string };
      };
      if (parsed.selectedRetailerId) setSelectedRetailerId(parsed.selectedRetailerId);
      if (parsed.retailer) {
        const addr = addressFormFromEntity(
          parsed.retailer.address
            ? { address: parsed.retailer.address, ...parsed.retailer }
            : parsed.retailer,
        );
        const legacy = parsed.retailer as { name?: string };
        setPreviewRetailer({
          storeName: parsed.retailer.storeName ?? legacy.name ?? '',
          retailerName: parsed.retailer.retailerName ?? '',
          phone: parsed.retailer.phone ?? '',
          logo: parsed.retailer.logo ?? null,
          ...addr,
        });
      }
    } catch {
      // ignore invalid local storage data
    } finally {
      setPreviewHydrated(true);
    }
  }, [previewStorageKey]);

  // Re-apply retailer details from the API when a saved retailer source is restored
  // (localStorage may predate retailerName / structured address fields).
  useEffect(() => {
    if (!previewHydrated || selectedRetailerId === 'custom') {
      lastSyncedRetailerId.current = null;
      return;
    }
    if (!retailers.length) return;

    const retailer = retailers.find((r) => r.id === selectedRetailerId);
    if (!retailer) return;
    if (lastSyncedRetailerId.current === selectedRetailerId) return;

    lastSyncedRetailerId.current = selectedRetailerId;
    setPreviewRetailer(retailerToPreviewState(retailer));
  }, [previewHydrated, retailers, selectedRetailerId]);

  useEffect(() => {
    setPreviewRetailer((prev) => {
      const hasAddress =
        prev.addressLine1 || prev.city || prev.state || prev.pincode;
      const addr = hasAddress
        ? {
            addressLine1: prev.addressLine1,
            city: prev.city,
            state: prev.state,
            pincode: prev.pincode,
          }
        : addressFormFromEntity({ address: brandAssets.retailerAddress });
      return {
        storeName: prev.storeName || brandAssets.storeName || '',
        retailerName: prev.retailerName || brandAssets.retailerName || '',
        phone: prev.phone || brandAssets.retailerPhone || '',
        logo: prev.logo ?? brandAssets.retailerLogo ?? null,
        ...addr,
      };
    });
  }, [
    brandAssets.retailerAddress,
    brandAssets.retailerLogo,
    brandAssets.retailerName,
    brandAssets.storeName,
    brandAssets.retailerPhone,
  ]);

  useEffect(() => {
    if (!previewHydrated) return;
    localStorage.setItem(
      previewStorageKey,
      JSON.stringify({
        selectedRetailerId,
        retailer: previewRetailer,
      }),
    );
  }, [previewHydrated, previewRetailer, previewStorageKey, selectedRetailerId]);

  const selectedRetailer = useMemo(
    () => retailers.find((r) => r.id === selectedRetailerId),
    [retailers, selectedRetailerId],
  );

  const selectedPreviewPlaceholder = useMemo(
    () => editorJson.placeholders.find((p) => p.id === selectedIds[0]) ?? null,
    [editorJson.placeholders, selectedIds],
  );

  const previewResolved = useMemo(
    () => ({
      manufacturerLogo: brandAssets.manufacturerLogo ?? null,
      manufacturerLogos: brandAssets.manufacturerLogos ?? [],
      manufacturerName: brandAssets.manufacturerName ?? 'Manufacturer Name',
      manufacturerAddress: brandAssets.manufacturerAddress ?? 'Manufacturer Address',
      manufacturerPhone: brandAssets.manufacturerPhone ?? 'Manufacturer Phone',
      retailerLogo: resolveRetailerLogo(previewRetailer.logo, previewRetailer.storeName),
      storeName: previewRetailer.storeName || 'Store Name',
      retailerName:
        previewRetailer.retailerName.trim() ||
        previewRetailer.storeName ||
        'Retailer Name',
      retailerAddress: formatFullAddress(previewRetailer) || 'Retailer Address',
      retailerPhone: previewRetailer.phone || 'Retailer Phone',
    }),
    [brandAssets, previewRetailer],
  );

  const nudgePreviewSelection = useCallback(
    (dxPct: number, dyPct: number) => {
      const id = selectedIds[0];
      if (!id) return;
      const placeholder = editorJson.placeholders.find((p) => p.id === id);
      if (!placeholder) return;
      updatePlaceholder(id, {
        x: placeholder.x + dxPct,
        y: placeholder.y + dyPct,
      });
    },
    [editorJson.placeholders, selectedIds, updatePlaceholder],
  );

  usePreviewNudgeShortcuts({
    enabled: isPreviewMode,
    selectedId: selectedIds[0] ?? null,
    locked: selectedIds[0] ? Boolean(layerMeta[selectedIds[0]]?.locked) : false,
    onNudge: nudgePreviewSelection,
    commitHistory,
  });

  const applyRetailer = (retailer?: Retailer) => {
    lastSyncedRetailerId.current = retailer?.id ?? null;
    setPreviewRetailer(retailerToPreviewState(retailer));
  };

  const applyStyle = (patch: Record<string, unknown>) => {
    if (!selectedPreviewPlaceholder) return;
    updatePlaceholder(selectedPreviewPlaceholder.id, {
      styles: {
        ...(selectedPreviewPlaceholder.styles || {}),
        ...patch,
      },
    });
  };

  const toggleStyle = (key: 'fontWeight' | 'fontStyle' | 'textDecoration', on: string, off: string) => {
    if (!selectedPreviewPlaceholder) return;
    commitHistory();
    const current = selectedPreviewPlaceholder.styles?.[key];
    applyStyle({ [key]: current === on ? off : on });
  };

  const exportPreview = async (format: PreviewExportFormat) => {
    setIsExporting(true);
    useEditorStore.getState().setSelectedIds([]);

    try {
      const state = useEditorStore.getState();
      const templateName = state.templateName;

      if (format === 'gif' || format === 'video') {
        const backgroundUrl = state.backgroundImage;
        if (!backgroundUrl) {
          toast({ title: 'No background media to download', variant: 'destructive' });
          return;
        }

        const filename = backgroundMediaFilename(templateName, backgroundUrl, format);
        const saved = await triggerMediaFileDownload(backgroundUrl, filename);
        if (!saved) {
          toast({
            title: 'Use a computer to download',
            description: 'On this device, open the template on desktop to download media files.',
            variant: 'destructive',
          });
          return;
        }

        toast({
          title: `Downloaded ${format === 'gif' ? 'GIF' : 'video'}`,
          description: 'Downloaded the original background file. Use PNG for a branded still image.',
        });
        return;
      }

      const node = previewCaptureRef.current;
      if (!node) {
        toast({ title: 'Preview not ready', variant: 'destructive' });
        return;
      }

      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const displayWidth = editorJson.canvasWidth * zoom;
      const imageFormat = format === 'jpeg' ? 'jpeg' : 'png';
      const dataUrl = await exportPreviewElement(node, {
        editorJson,
        displayWidth,
        format: imageFormat,
      });
      const saved = await triggerImageDownload(
        dataUrl,
        previewExportFilename(templateName, imageFormat === 'jpeg' ? 'jpg' : 'png'),
      );
      if (!saved) {
        toast({
          title: 'Use a computer to download',
          description: 'On this device, open the template on desktop or use Share from the retailer app.',
          variant: 'destructive',
        });
        return;
      }
      toast({ title: `Downloaded ${imageFormat === 'jpeg' ? 'JPG' : 'PNG'}` });
    } catch (err) {
      console.error('Preview export failed', err);
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Try again after images finish loading.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoadingTemplate) {
    return (
      <div className="editor-ui flex h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading template…</p>
      </div>
    );
  }

  return (
    <div className="editor-ui flex h-screen flex-col overflow-hidden bg-background">
      <EditorTopBar isExporting={isExporting} onExport={exportPreview} />
      {isPreviewMode && (
        <PreviewRetailerBar
          retailers={retailers}
          selectedRetailerId={selectedRetailerId}
          previewRetailer={previewRetailer}
          selectedRetailer={selectedRetailer}
          onSelectRetailerId={setSelectedRetailerId}
          onApplyRetailer={applyRetailer}
          onPreviewRetailerChange={setPreviewRetailer}
        />
      )}
      <div className="flex min-h-0 min-w-0 flex-1">
        <LayersPanel />
        <EditorCanvas previewResolved={isPreviewMode ? previewResolved : undefined} previewCaptureRef={previewCaptureRef} />
        {isPreviewMode ? (
          <PreviewStyleToolbar
            placeholder={selectedPreviewPlaceholder}
            onApplyStyle={applyStyle}
            onToggleStyle={toggleStyle}
          />
        ) : (
          <PropertiesPanel />
        )}
      </div>
    </div>
  );
}

export default function TemplateEditorPage() {
  const canUseDesignStudio = useDesignStudioViewport();

  if (!canUseDesignStudio) {
    return <DesignStudioUnavailable />;
  }

  return <TemplateEditorContent />;
}
