import { useEffect, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { TemplatePreview } from '@/components/editor/TemplatePreview';
import { Button } from '@/components/primitives/Button';
import { usePreviewFitSize } from '@/hooks/usePreviewFitSize';
import { isVideoBackground } from '@/utils/backgroundMedia';
import type { EditorJson, TemplatePreviewData } from '@/types';

type TemplatePreviewDialogProps = {
  preview: TemplatePreviewData;
  onClose: () => void;
  footer?: ReactNode;
  description?: string;
};

export function TemplatePreviewDialog({
  preview,
  onClose,
  footer,
  description = 'Preview with sample retailer branding',
}: TemplatePreviewDialogProps) {
  const editorJson = preview.editorJson as EditorJson;
  const isVideo = isVideoBackground(editorJson, preview.template.backgroundImage);
  const previewSize = usePreviewFitSize(editorJson, {
    chromeHeight: 200,
    padding: 24,
    maxWidth: 720,
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview: ${preview.template.name}`}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-border/60 px-3 py-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold sm:text-lg">{preview.template.name}</h3>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">
            {isVideo ? 'Video preview with sample retailer branding' : description}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Close preview">
          <X className="h-5 w-5" />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-6">
        <div className="max-w-full rounded-xl shadow-2xl ring-1 ring-border/40 sm:rounded-2xl">
          <TemplatePreview
            template={preview.template}
            editorJson={editorJson}
            resolved={preview.resolved}
            size={previewSize}
            showVideoControls={isVideo}
          />
        </div>
      </div>

      {footer && (
        <footer className="flex shrink-0 flex-col gap-2 border-t border-border/60 p-3 sm:flex-row sm:gap-3 sm:p-4">
          {footer}
        </footer>
      )}
    </motion.div>
  );
}
