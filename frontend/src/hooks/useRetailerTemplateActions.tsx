import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { templatesApi, assetsApi } from '@/services';
import { BrandedPreviewModal } from '@/components/retailer/BrandedPreviewModal';
import {
  RetailerImageSaveSheet,
  type RetailerImageSavePayload,
} from '@/components/retailer/RetailerImageSaveSheet';
import { TemplatePreview } from '@/components/editor/TemplatePreview';
import {
  dataUrlToPngBlob,
  exportPreviewElement,
  previewExportFilename,
  sharePreviewImageFile,
  triggerImageDownload,
  waitForPreviewImages,
} from '@/features/editor/utils/exportPreviewImage';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import type { EditorJson, TemplatePreviewData } from '@/types';
import { invalidateEngagementQueries } from '@/utils/invalidateEngagementQueries';

type ExportJob = { preview: TemplatePreviewData; action: 'download' | 'share' };
type BusyAction = 'preview' | 'download' | 'share';

async function waitForImages(root: HTMLElement): Promise<void> {
  await waitForPreviewImages(root);
}

function TemplateQuickExportHost({
  job,
  onDone,
  onTracked,
  onMobileSave,
}: {
  job: ExportJob | null;
  onDone: () => void;
  onTracked: () => void;
  onMobileSave: (payload: RetailerImageSavePayload & { templateId: string }) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const editorJson = job?.preview.editorJson as EditorJson | undefined;
  const displayWidth = editorJson ? Math.min(editorJson.canvasWidth, 1536) : 1200;

  useEffect(() => {
    if (!job || !ref.current || !editorJson) return;

    let cancelled = false;

    (async () => {
      try {
        await waitForImages(ref.current!);
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
        await new Promise<void>((r) => setTimeout(r, 80));

        const dataUrl = await exportPreviewElement(ref.current!, {
          editorJson,
          displayWidth,
          format: 'png',
        });
        const filename = previewExportFilename(job.preview.template.name, 'png');

        if (job.action === 'download') {
          const saved = await triggerImageDownload(dataUrl, filename);
          if (!saved) {
            const blob = await dataUrlToPngBlob(dataUrl);
            onMobileSave({
              dataUrl,
              blob,
              filename,
              templateName: job.preview.template.name,
              templateId: job.preview.template.id,
            });
            return;
          }
          await assetsApi.trackDownload(job.preview.template.id);
          onTracked();
          toast({ title: 'Downloaded', description: `${filename} saved to your device.` });
        } else {
          const method = await sharePreviewImageFile(
            dataUrl,
            filename,
            job.preview.template.name,
            job.preview.template.caption?.trim() || undefined,
          );
          await assetsApi.trackShare(job.preview.template.id);
          onTracked();
          toast({
            title: method === 'clipboard' ? 'Copied to clipboard' : 'Shared',
            description:
              method === 'clipboard'
                ? 'Paste the image into WhatsApp, Instagram, or any app.'
                : 'Your branded creative was shared.',
          });
        }
      } catch (err) {
        if (!cancelled && !(err instanceof Error && err.name === 'AbortError')) {
          console.error('Quick export failed', err);
          toast({
            title: job.action === 'download' ? 'Download failed' : 'Share failed',
            description:
              err instanceof Error ? err.message : 'Try again after images finish loading.',
            variant: 'destructive',
          });
        }
      } finally {
        if (!cancelled) onDone();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [job, editorJson, displayWidth, onDone, onTracked, onMobileSave]);

  if (!job || !editorJson) return null;

  return (
    <div
      className="pointer-events-none fixed -z-10 overflow-visible"
      style={{ left: -10_000, top: 0, opacity: 1 }}
      aria-hidden
    >
      <TemplatePreview
        ref={ref}
        template={job.preview.template}
        editorJson={editorJson}
        resolved={job.preview.resolved}
        size={displayWidth}
      />
    </div>
  );
}

export function useRetailerTemplateActions() {
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<TemplatePreviewData | null>(null);
  const [exportJob, setExportJob] = useState<ExportJob | null>(null);
  const [mobileSave, setMobileSave] = useState<
    (RetailerImageSavePayload & { templateId: string }) | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<BusyAction | null>(null);

  const previewMutation = useMutation({
    mutationFn: (id: string) => templatesApi.getPreview(id),
    onSuccess: (res) => setPreview(res.data.data),
    onError: (err) =>
      toast({ title: 'Preview failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const clearBusy = useCallback(() => {
    setBusyId(null);
    setBusyAction(null);
  }, []);

  const handlePreview = useCallback(
    (id: string) => {
      setBusyId(id);
      setBusyAction('preview');
      previewMutation.mutate(id, { onSettled: clearBusy });
    },
    [previewMutation, clearBusy],
  );

  const startExport = useCallback(
    async (id: string, action: 'download' | 'share') => {
      setBusyId(id);
      setBusyAction(action);
      try {
        const res = await templatesApi.getPreview(id);
        setExportJob({ preview: res.data.data, action });
      } catch (err) {
        toast({
          title: action === 'download' ? 'Download failed' : 'Share failed',
          description: getErrorMessage(err),
          variant: 'destructive',
        });
        clearBusy();
      }
    },
    [clearBusy],
  );

  const handleDownload = useCallback((id: string) => startExport(id, 'download'), [startExport]);
  const handleShare = useCallback((id: string) => startExport(id, 'share'), [startExport]);

  const overlays: ReactNode = (
    <>
      <TemplateQuickExportHost
        job={exportJob}
        onTracked={() => invalidateEngagementQueries(queryClient)}
        onMobileSave={(payload) => {
          setExportJob(null);
          clearBusy();
          setMobileSave(payload);
        }}
        onDone={() => {
          setExportJob(null);
          clearBusy();
        }}
      />
      {mobileSave && (
        <RetailerImageSaveSheet
          payload={mobileSave}
          onClose={() => setMobileSave(null)}
          onSaved={async () => {
            await assetsApi.trackDownload(mobileSave.templateId);
            invalidateEngagementQueries(queryClient);
          }}
        />
      )}
      {preview && <BrandedPreviewModal preview={preview} onClose={() => setPreview(null)} />}
    </>
  );

  return {
    handlePreview,
    handleDownload,
    handleShare,
    busyId,
    busyAction,
    overlays,
    isCardBusy: (id: string) => busyId === id,
    isDownloading: (id: string) => busyId === id && busyAction === 'download',
    isSharing: (id: string) => busyId === id && busyAction === 'share',
  };
}
