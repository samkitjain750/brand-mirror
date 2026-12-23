import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Download, Share2, X } from 'lucide-react';
import { assetsApi } from '@/services';
import { Button } from '@/components/primitives/Button';
import { TemplatePreview } from '@/components/editor/TemplatePreview';
import {
  backgroundMediaFilename,
  dataUrlToPngBlob,
  exportPreviewElement,
  previewExportFilename,
  sharePreviewImageFile,
  triggerImageDownload,
  triggerMediaFileDownload,
} from '@/features/editor/utils/exportPreviewImage';
import {
  getPreviewExportOptions,
  type PreviewExportFormat,
} from '@/features/editor/utils/previewExportFormats';
import {
  RetailerImageSaveSheet,
  type RetailerImageSavePayload,
} from '@/components/retailer/RetailerImageSaveSheet';
import { toast } from '@/components/ui/use-toast';
import type { EditorJson, TemplatePreviewData } from '@/types';
import { usePreviewFitSize } from '@/hooks/usePreviewFitSize';
import { invalidateEngagementQueries } from '@/utils/invalidateEngagementQueries';

export function BrandedPreviewModal({
  preview,
  onClose,
}: {
  preview: TemplatePreviewData;
  onClose: () => void;
}) {
  const editorJson = preview.editorJson as EditorJson;
  const caption = preview.template.caption?.trim() ?? '';
  const previewSize = usePreviewFitSize(editorJson, {
    chromeHeight: caption ? 228 : 168,
    padding: 24,
    maxWidth: 960,
    minWidth: 280,
  });
  const queryClient = useQueryClient();
  const previewRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [mobileSave, setMobileSave] = useState<RetailerImageSavePayload | null>(null);

  const captureImage = useCallback(
    async (format: 'png' | 'jpeg') => {
      const node = previewRef.current;
      if (!node) throw new Error('Preview not ready');
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      return exportPreviewElement(node, {
        editorJson,
        displayWidth: previewSize,
        format,
      });
    },
    [editorJson, previewSize],
  );

  const exportOptions = getPreviewExportOptions(editorJson.backgroundType);

  const handleDownload = async (format: PreviewExportFormat) => {
    setIsExporting(true);
    try {
      if (format === 'gif' || format === 'video') {
        const backgroundUrl = preview.template.backgroundImage;
        if (!backgroundUrl) {
          toast({ title: 'No media file available', variant: 'destructive' });
          return;
        }

        const filename = backgroundMediaFilename(preview.template.name, backgroundUrl, format);
        const saved = await triggerMediaFileDownload(backgroundUrl, filename);
        if (!saved) {
          toast({
            title: 'Use a computer to download',
            description: 'Media downloads work best on desktop browsers.',
            variant: 'destructive',
          });
          return;
        }

        await assetsApi.trackDownload(preview.template.id);
        invalidateEngagementQueries(queryClient);
        toast({
          title: `Downloaded ${format === 'gif' ? 'GIF' : 'video'}`,
          description: 'Original background saved. Use PNG for a branded still image.',
        });
        return;
      }

      const imageFormat = format === 'jpeg' ? 'jpeg' : 'png';
      const dataUrl = await captureImage(imageFormat);
      const filename = previewExportFilename(
        preview.template.name,
        imageFormat === 'jpeg' ? 'jpg' : 'png',
      );
      const saved = await triggerImageDownload(dataUrl, filename);
      if (!saved) {
        const blob = await dataUrlToPngBlob(dataUrl);
        setMobileSave({
          dataUrl,
          blob,
          filename,
          templateName: preview.template.name,
        });
        return;
      }
      await assetsApi.trackDownload(preview.template.id);
      invalidateEngagementQueries(queryClient);
      toast({ title: 'Downloaded', description: `${filename} saved to your device.` });
    } catch (err) {
      console.error('Retailer preview download failed', err);
      toast({
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Try again after images finish loading.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const dataUrl = await captureImage('png');
      const filename = previewExportFilename(preview.template.name, 'png');
      const method = await sharePreviewImageFile(
        dataUrl,
        filename,
        preview.template.name,
        caption || undefined,
      );
      await assetsApi.trackShare(preview.template.id);
      invalidateEngagementQueries(queryClient);
      toast({
        title: method === 'clipboard' ? 'Copied to clipboard' : 'Shared',
        description:
          method === 'clipboard'
            ? caption
              ? 'Image copied — paste it into your app, then paste the caption from the preview.'
              : 'Paste the image into WhatsApp, Instagram, or any app.'
            : caption
              ? 'Your branded creative and caption were shared.'
              : 'Your branded creative was shared.',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      toast({
        title: 'Share failed',
        description: err instanceof Error ? err.message : 'Try downloading and sharing the file manually.',
        variant: 'destructive',
      });
    } finally {
      setIsSharing(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const saveSheet: ReactNode =
    mobileSave && (
      <RetailerImageSaveSheet
        payload={mobileSave}
        onClose={() => setMobileSave(null)}
        onSaved={async () => {
          await assetsApi.trackDownload(preview.template.id);
          invalidateEngagementQueries(queryClient);
        }}
      />
    );

  return (
    <>
    {saveSheet}
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview: ${preview.template.name}`}
    >
      <header className="flex shrink-0 items-center gap-4 border-b border-border/60 px-4 py-3 md:px-6">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold">{preview.template.name}</h3>
          <p className="text-sm text-muted-foreground">Branded preview with your store details</p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Close preview">
          <X className="h-5 w-5" />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-6 md:p-8">
        <div className="max-w-full rounded-xl shadow-2xl ring-1 ring-border/40 sm:rounded-2xl">
          <TemplatePreview
            ref={previewRef}
            template={preview.template}
            editorJson={editorJson}
            resolved={preview.resolved}
            size={previewSize}
          />
        </div>
      </div>

      <footer className="flex shrink-0 flex-col gap-3 border-t border-border/60 p-4 md:px-6 md:py-4">
        {caption ? (
          <div className="w-full rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 sm:px-4">
            <p className="text-xs font-medium text-muted-foreground">Caption · sent when you share</p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">{caption}</p>
          </div>
        ) : null}
        <div className="flex w-full flex-wrap gap-3">
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-1">
          {exportOptions.map((option) => (
            <Button
              key={option.format}
              className="min-w-[108px] flex-1 sm:flex-none"
              title={option.hint}
              disabled={isExporting || isSharing}
              onClick={() => void handleDownload(option.format)}
            >
              <Download className="h-4 w-4" />
              {isExporting ? 'Preparing…' : option.label}
            </Button>
          ))}
        </div>
        <Button
          variant="outline"
          className="min-w-[140px] flex-1"
          disabled={isExporting || isSharing}
          onClick={() => void handleShare()}
        >
          <Share2 className="h-4 w-4" />
          {isSharing ? 'Preparing…' : 'Share'}
        </Button>
        <Button variant="outline" className="w-full sm:w-auto sm:min-w-[120px]" onClick={onClose}>
          Close
        </Button>
        </div>
      </footer>
    </motion.div>
    </>
  );
}
