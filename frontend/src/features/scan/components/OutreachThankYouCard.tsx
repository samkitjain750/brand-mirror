import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Download, ImageIcon, Loader2, Share2 } from 'lucide-react';
import { TemplatePreview } from '@/components/editor/TemplatePreview';
import { Button } from '@/components/primitives/Button';
import { Surface } from '@/components/primitives/Surface';
import {
  copyImageToClipboard,
  dataUrlToPngBlob,
  exportPreviewElement,
  previewExportFilename,
  shareImageFileOnly,
  triggerImageDownload,
  waitForPreviewImages,
} from '@/features/editor/utils/exportPreviewImage';
import { RetailerImageSaveSheet } from '@/components/retailer/RetailerImageSaveSheet';
import { usePreviewFitSize } from '@/hooks/usePreviewFitSize';
import { scanApi } from '@/services';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import type { EditorJson, TemplatePreviewData } from '@/types';

export type OutreachThankYouCardHandle = {
  isReady: boolean;
  exportPng: () => Promise<{ dataUrl: string; filename: string }>;
};

export type GuestThankYouCardFields = {
  storeName: string;
  retailerName?: string;
  phone?: string;
  address?: string;
};

type OutreachThankYouCardProps = {
  /** Existing retailer profile (legacy onboarding path). */
  retailerId?: string;
  /** Scanned card fields — no profile required. */
  guest?: GuestThankYouCardFields;
};

function ThankYouExportHost({
  preview,
  onReady,
}: {
  preview: TemplatePreviewData;
  onReady: (exportFn: () => Promise<string>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const editorJson = preview.editorJson as EditorJson;
  const displayWidth = Math.min(editorJson.canvasWidth, 1536);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const node = ref.current;
      if (!node) return;

      // Let React paint the full-size offscreen preview, then wait for decode.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      await waitForPreviewImages(node);
      await new Promise<void>((resolve) => setTimeout(resolve, 80));

      if (cancelled) return;

      const dataUrl = await exportPreviewElement(node, {
        editorJson,
        displayWidth,
        format: 'png',
      });

      if (cancelled) return;

      // Hand a stable pre-rendered PNG to share/download so the first tap never races.
      onReady(async () => dataUrl);
    })().catch(() => {
      if (cancelled) return;
      // Fallback: export on demand if prewarm fails.
      onReady(async () => {
        if (!ref.current) throw new Error('Preview not ready');
        await waitForPreviewImages(ref.current);
        return exportPreviewElement(ref.current, {
          editorJson,
          displayWidth,
          format: 'png',
        });
      });
    });

    return () => {
      cancelled = true;
    };
  }, [preview, editorJson, displayWidth, onReady]);

  return (
    <div
      className="pointer-events-none fixed -z-10 overflow-visible"
      style={{ left: -10_000, top: 0, opacity: 1 }}
      aria-hidden
    >
      <TemplatePreview
        ref={ref}
        template={preview.template}
        editorJson={editorJson}
        resolved={preview.resolved}
        size={displayWidth}
      />
    </div>
  );
}

export const OutreachThankYouCard = forwardRef<OutreachThankYouCardHandle, OutreachThankYouCardProps>(
  function OutreachThankYouCard({ retailerId, guest }, ref) {
    const exportFnRef = useRef<(() => Promise<string>) | null>(null);
    const [exportReady, setExportReady] = useState(false);
    const [busy, setBusy] = useState<'download' | 'share' | 'copy' | null>(null);
    const [mobileSave, setMobileSave] = useState<{
      dataUrl: string;
      blob: Blob;
      filename: string;
      templateName: string;
      templateId: string;
    } | null>(null);

    const guestStoreName = guest?.storeName?.trim() ?? '';
    const canLoad = Boolean(retailerId) || Boolean(guestStoreName);

    const { data: preview, isLoading, isError, error } = useQuery({
      queryKey: [
        'scan',
        'outreach-card',
        retailerId ?? null,
        guestStoreName,
        guest?.retailerName ?? '',
        guest?.phone ?? '',
        guest?.address ?? '',
      ],
      queryFn: async () => {
        if (retailerId) {
          return (await scanApi.getOutreachCardPreview(retailerId)).data.data;
        }
        return (
          await scanApi.previewThankYouCard({
            storeName: guestStoreName,
            retailerName: guest?.retailerName,
            phone: guest?.phone,
            address: guest?.address,
          })
        ).data.data;
      },
      enabled: canLoad,
      staleTime: 60_000,
    });

    const editorJson = preview?.editorJson as EditorJson | undefined;
    const previewSize = usePreviewFitSize(editorJson, {
      chromeHeight: 560,
      padding: 56,
      maxWidth: 480,
      minWidth: 240,
    });

    const registerExportFn = useCallback((fn: () => Promise<string>) => {
      exportFnRef.current = fn;
      setExportReady(true);
    }, []);

    useEffect(() => {
      exportFnRef.current = null;
      setExportReady(false);
    }, [preview?.template.id, guestStoreName, retailerId]);

    const runExport = async () => {
      if (!exportFnRef.current) throw new Error('Card is still loading');
      return exportFnRef.current();
    };

    const exportPng = useCallback(async () => {
      if (!preview) throw new Error('Card not loaded');
      const dataUrl = await runExport();
      const filename = previewExportFilename(
        `${preview.template.name}-${preview.resolved.storeName}`,
        'png',
      );
      return { dataUrl, filename };
    }, [preview]);

    useImperativeHandle(
      ref,
      () => ({
        isReady: exportReady && Boolean(preview),
        exportPng,
      }),
      [exportReady, preview, exportPng],
    );

    const handleDownload = async () => {
      if (!preview) return;
      setBusy('download');
      try {
        const { dataUrl, filename } = await exportPng();
        const saved = await triggerImageDownload(dataUrl, filename);
        if (!saved) {
          const blob = await dataUrlToPngBlob(dataUrl);
          setMobileSave({
            dataUrl,
            blob,
            filename,
            templateName: preview.template.name,
            templateId: preview.template.id,
          });
          return;
        }
        toast({ title: 'Thank-you card downloaded' });
      } catch (err) {
        toast({
          title: 'Download failed',
          description: getErrorMessage(err),
          variant: 'destructive',
        });
      } finally {
        setBusy(null);
      }
    };

    const handleShareImage = async () => {
      if (!preview) return;
      setBusy('share');
      try {
        const { dataUrl, filename } = await exportPng();
        const shared = await shareImageFileOnly(dataUrl, filename);
        if (shared) {
          toast({
            title: 'Share the thank-you card',
            description: 'Pick WhatsApp and send the image. Use Send on WhatsApp below for the text message.',
          });
          return;
        }
        toast({
          title: 'Sharing not available',
          description: 'Download the card and attach it manually in WhatsApp.',
          variant: 'destructive',
        });
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        toast({
          title: 'Share failed',
          description: getErrorMessage(err),
          variant: 'destructive',
        });
      } finally {
        setBusy(null);
      }
    };

    const handleCopyImage = async () => {
      if (!preview) return;
      setBusy('copy');
      try {
        const { dataUrl } = await exportPng();
        const copied = await copyImageToClipboard(dataUrl);
        if (copied) {
          toast({
            title: 'Image copied',
            description: 'Paste it into WhatsApp or any other app.',
          });
          return;
        }
        toast({
          title: 'Copy not supported',
          description: 'Use Download or Share instead.',
          variant: 'destructive',
        });
      } catch (err) {
        toast({
          title: 'Copy failed',
          description: getErrorMessage(err),
          variant: 'destructive',
        });
      } finally {
        setBusy(null);
      }
    };

    const previewWidth = previewSize;

    return (
      <Surface className="space-y-4 p-4 sm:p-5">
        <div>
          <h3 className="text-sm font-semibold">Personalized thank-you card</h3>
          <p className="text-xs text-muted-foreground">
            Generated for <span className="font-medium text-foreground">House of Print</span> at{' '}
            <span className="font-medium text-foreground">Bharat Tex 2026</span>.
          </p>
        </div>

        {isLoading && (
          <div className="flex min-h-[160px] items-center justify-center rounded-xl border border-border/60 bg-muted/20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}

        {isError && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-100/90">
            {getErrorMessage(error)}
          </div>
        )}

        {preview && (
          <>
            <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="mx-auto w-full max-w-full rounded-lg shadow-lg ring-1 ring-border/40">
                <TemplatePreview
                  template={preview.template}
                  editorJson={preview.editorJson as EditorJson}
                  resolved={preview.resolved}
                  size={previewWidth}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Button
                variant="outline"
                className="w-full gap-2 sm:w-auto"
                onClick={() => void handleShareImage()}
                disabled={!exportReady || busy !== null}
              >
                {busy === 'share' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                Share card on WhatsApp
              </Button>
              <Button
                variant="outline"
                className="w-full gap-2 sm:w-auto"
                onClick={() => void handleCopyImage()}
                disabled={!exportReady || busy !== null}
              >
                {busy === 'copy' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Copy image
              </Button>
              <Button
                variant="outline"
                className="w-full gap-2 sm:w-auto"
                onClick={() => void handleDownload()}
                disabled={!exportReady || busy !== null}
              >
                {busy === 'download' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download card
              </Button>
            </div>

            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
              <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Share the thank-you card image first, then use{' '}
              <span className="font-medium text-foreground">Send message on WhatsApp</span> below for
              the short thank-you text.
            </p>

            <ThankYouExportHost preview={preview} onReady={registerExportFn} />
          </>
        )}

        {mobileSave && (
          <RetailerImageSaveSheet
            payload={mobileSave}
            onClose={() => setMobileSave(null)}
            onSaved={() => {
              toast({ title: 'Thank-you card saved' });
            }}
          />
        )}
      </Surface>
    );
  },
);
