import { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Loader2, ScanLine } from 'lucide-react';
import { Button } from '@/components/primitives/Button';
import { ImagePickInputs } from '@/components/primitives/ImagePickInputs';
import { Surface } from '@/components/primitives/Surface';
import { scanApi } from '@/services';
import type { ScannedCardData } from '@/features/scan/types';
import { mergeScannedCard } from '@/features/scan/types';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

type UploadMode = 'single' | 'both';

type CardScannerUploadProps = {
  onExtracted: (data: ScannedCardData) => void;
};

const ACCEPT = { 'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'] };
const MAX_SIZE = 10 * 1024 * 1024;

export function CardScannerUpload({ onExtracted }: CardScannerUploadProps) {
  const [mode, setMode] = useState<UploadMode>('single');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);

  const resetFiles = () => {
    setFrontFile(null);
    setBackFile(null);
    setSingleFile(null);
  };

  const handleModeChange = (next: UploadMode) => {
    setMode(next);
    resetFiles();
  };

  const extractSingle = useCallback(
    async (file: File) => {
      setProcessing(true);
      try {
        const form = new FormData();
        form.append('file', file);
        form.append('mode', 'single');
        const { data } = await scanApi.extract(form);
        onExtracted(mergeScannedCard(data.data));
        toast({ title: 'Card details extracted' });
      } catch (err) {
        toast({
          title: 'Scan failed',
          description: err instanceof Error ? err.message : 'Could not read the card',
          variant: 'destructive',
        });
      } finally {
        setProcessing(false);
      }
    },
    [onExtracted],
  );

  const extractBoth = useCallback(async () => {
    if (!frontFile || !backFile) {
      toast({ title: 'Upload front and back images', variant: 'destructive' });
      return;
    }
    setProcessing(true);
    try {
      const form = new FormData();
      form.append('frontFile', frontFile);
      form.append('backFile', backFile);
      form.append('mode', 'both');
      const { data } = await scanApi.extract(form);
      onExtracted(mergeScannedCard(data.data));
      toast({ title: 'Both sides processed' });
    } catch (err) {
      toast({
        title: 'Scan failed',
        description: err instanceof Error ? err.message : 'Could not read the card',
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  }, [frontFile, backFile, onExtracted]);

  const onDropSingle = useCallback((accepted: File[]) => {
    if (!accepted.length) return;
    setSingleFile(accepted[0]);
  }, []);

  const canScan =
    mode === 'single' ? Boolean(singleFile) : Boolean(frontFile && backFile);

  const handleScan = () => {
    if (mode === 'single' && singleFile) {
      void extractSingle(singleFile);
      return;
    }
    void extractBoth();
  };

  const singleDropzone = useDropzone({
    onDrop: onDropSingle,
    accept: ACCEPT,
    maxSize: MAX_SIZE,
    maxFiles: 1,
    multiple: false,
    disabled: processing,
  });

  return (
    <div className="space-y-4">
      <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-border/60 pb-px">
        {(['single', 'both'] as UploadMode[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => handleModeChange(tab)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors sm:px-4',
              mode === tab
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {tab === 'single' ? 'Single side' : 'Both sides'}
          </button>
        ))}
      </div>

      {mode === 'single' ? (
        <Surface className="p-4 sm:p-6">
          <UploadBox
            label="Card image"
            hint="Take a photo or choose from gallery"
            file={singleFile}
            processing={processing}
            onFile={(next) => {
              if (next) setSingleFile(next);
              else resetFiles();
            }}
            dropzone={singleDropzone}
          />
        </Surface>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Surface className="p-4">
            <SideUploadBox
              side="Front"
              file={frontFile}
              processing={processing}
              onFile={setFrontFile}
            />
          </Surface>
          <Surface className="p-4">
            <SideUploadBox
              side="Back"
              file={backFile}
              processing={processing}
              onFile={setBackFile}
            />
          </Surface>
        </div>
      )}

      {canScan && (
        <Button className="w-full gap-2 sm:w-auto" disabled={processing} onClick={handleScan}>
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Scanning…
            </>
          ) : (
            <>
              <ScanLine className="h-4 w-4" />
              Scan card
            </>
          )}
        </Button>
      )}
    </div>
  );
}

function SideUploadBox({
  side,
  file,
  processing,
  onFile,
}: {
  side: 'Front' | 'Back';
  file: File | null;
  processing: boolean;
  onFile: (file: File | null) => void;
}) {
  return (
    <UploadBox
      label={`${side} side`}
      hint={`Take a photo or choose ${side.toLowerCase()} image`}
      file={file}
      processing={processing}
      onFile={onFile}
    />
  );
}

function UploadBox({
  label,
  hint,
  file,
  processing,
  onFile,
  dropzone,
}: {
  label: string;
  hint: string;
  file: File | null;
  processing: boolean;
  onFile: (file: File | null) => void;
  dropzone?: {
    getRootProps: () => Record<string, unknown>;
    getInputProps: () => Record<string, unknown>;
    isDragActive: boolean;
  };
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-foreground">{label}</p>
      {file && previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-muted/30">
          <img src={previewUrl} alt={label} className="max-h-44 w-full object-contain p-2" />
          <button
            type="button"
            onClick={() => onFile(null)}
            disabled={processing}
            className="absolute right-2 top-2 min-h-[44px] min-w-[44px] rounded-lg bg-background/90 px-3 text-xs font-medium text-muted-foreground shadow-sm hover:text-foreground"
            aria-label={`Remove ${label}`}
          >
            Remove
          </button>
          <p className="truncate border-t border-border/40 px-3 py-2 text-xs text-muted-foreground">
            {file.name} · {(file.size / 1024).toFixed(1)} KB
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ImagePickInputs
            onFile={(picked) => onFile(picked)}
            disabled={processing}
            cameraLabel="Take photo"
            galleryLabel="Choose from gallery"
          />
          {dropzone ? (
            <div
              {...dropzone.getRootProps()}
              className={cn(
                'hidden min-h-[8rem] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors sm:flex',
                dropzone.isDragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-border/70 hover:border-primary/50',
                processing && 'pointer-events-none opacity-60',
              )}
            >
              <input {...dropzone.getInputProps()} />
              <p className="text-sm text-muted-foreground">{hint}</p>
              <p className="mt-1 text-xs text-muted-foreground">Or drag and drop here (desktop)</p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
