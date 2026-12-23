import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/primitives/Button';
import { saveImageFromUserGesture } from '@/features/editor/utils/exportPreviewImage';
import { toast } from '@/components/ui/use-toast';

export interface RetailerImageSavePayload {
  dataUrl: string;
  blob: Blob;
  filename: string;
  templateName: string;
}

export function RetailerImageSaveSheet({
  payload,
  onClose,
  onSaved,
}: {
  payload: RetailerImageSavePayload;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveTap = async () => {
    setIsSaving(true);
    try {
      const method = await saveImageFromUserGesture(
        payload.blob,
        payload.filename,
        payload.templateName,
      );
      await onSaved?.();
      toast({
        title: method === 'share' ? 'Save your image' : 'Image opened',
        description:
          method === 'share'
            ? 'Choose Save Image or Add to Photos in the share menu.'
            : 'Press and hold the image, then tap Save to Photos.',
      });
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      toast({
        title: 'Could not open save menu',
        description: 'Press and hold the image above, then tap Save Image.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col bg-background"
      role="dialog"
      aria-modal="true"
      aria-label="Save image"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-border/60 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold">Save to your phone</h3>
          <p className="text-sm text-muted-foreground">{payload.templateName}</p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Close">
          <X className="h-5 w-5" />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-auto p-4">
        <img
          src={payload.dataUrl}
          alt={payload.templateName}
          className="h-auto w-full max-w-full object-contain rounded-lg shadow-lg ring-1 ring-border/40"
        />
        <p className="max-w-md text-center text-sm text-muted-foreground">
          On iPhone, tap Save below and choose <strong className="font-medium text-foreground">Save Image</strong> or{' '}
          <strong className="font-medium text-foreground">Add to Photos</strong>. You can also press and hold the image
          above.
        </p>
      </div>

      <footer className="flex shrink-0 flex-col gap-3 border-t border-border/60 p-4">
        <Button className="w-full" disabled={isSaving} onClick={() => void handleSaveTap()}>
          <Download className="h-4 w-4" />
          {isSaving ? 'Opening…' : 'Save to Photos'}
        </Button>
        <Button variant="outline" className="w-full" onClick={onClose}>
          Close
        </Button>
      </footer>
    </motion.div>
  );
}
