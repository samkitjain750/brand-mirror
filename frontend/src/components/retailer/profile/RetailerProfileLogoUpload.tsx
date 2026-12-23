import { useEffect, useRef, useState } from 'react';
import { Crop, Eye, ImagePlus, Loader2, ZoomIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/primitives/Button';
import { LogoDisplay } from '@/components/primitives/LogoDisplay';
import { ImageCropDialog } from '@/components/primitives/ImageCropDialog';
import { ImagePickInputs } from '@/components/primitives/ImagePickInputs';
import { StoreLogo } from '@/components/retailers/StoreLogo';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { profileGlassCard } from './profileStyles';

const CHECKERBOARD =
  'bg-[repeating-conic-gradient(hsl(var(--muted)/0.35)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px]';

export function RetailerProfileLogoUpload({
  storeName,
  logoUrl,
  hasUploadedLogo,
  uploading,
  onFileSelect,
}: {
  storeName: string;
  logoUrl: string | null;
  hasUploadedLogo: boolean;
  uploading: boolean;
  onFileSelect: (file: File) => void;
}) {
  const cropSourceRef = useRef<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropSourceMimeType, setCropSourceMimeType] = useState<string | undefined>();

  const canPreview = Boolean(hasUploadedLogo && logoUrl && storeName);
  const canCrop = Boolean(logoUrl && storeName);

  useEffect(() => {
    return () => {
      if (cropSourceRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(cropSourceRef.current);
      }
    };
  }, []);

  const openCropWithSrc = (src: string, mimeType?: string, revokePrevious = false) => {
    if (revokePrevious && cropSourceRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(cropSourceRef.current);
    }
    if (src.startsWith('blob:')) {
      cropSourceRef.current = src;
    } else {
      cropSourceRef.current = null;
    }
    setCropSourceMimeType(mimeType);
    setCropImageSrc(src);
    setCropOpen(true);
  };

  const handleFilePicked = (file: File) => {
    openCropWithSrc(URL.createObjectURL(file), file.type, true);
  };

  const handleCropExisting = async () => {
    if (!logoUrl) return;
    const mimeType = logoUrl.toLowerCase().includes('.png') ? 'image/png' : undefined;

    if (logoUrl.startsWith('http')) {
      try {
        const res = await fetch(logoUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('fetch failed');
        const blob = await res.blob();
        openCropWithSrc(URL.createObjectURL(blob), blob.type || mimeType, true);
        return;
      } catch {
        // Fall through to direct URL if fetch fails.
      }
    }

    openCropWithSrc(logoUrl, mimeType, true);
  };

  const handleCropComplete = (file: File) => {
    setCropOpen(false);
    onFileSelect(file);
  };

  return (
    <div className={cn(profileGlassCard, 'p-5 md:p-6')}>
      <div
        className={cn(
          'group/logo relative flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 transition-colors',
          'min-h-[168px]',
          hasUploadedLogo
            ? 'border-primary/35 bg-background/50'
            : 'border-white/20 bg-background/30',
        )}
      >
        <div className="flex min-h-[100px] w-full max-w-full items-center justify-center">
          {uploading ? (
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          ) : storeName ? (
            <button
              type="button"
              disabled={!canPreview}
              onClick={() => setPreviewOpen(true)}
              className={cn(
                'rounded-lg transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                canPreview && 'cursor-zoom-in hover:scale-[1.02]',
                !canPreview && 'cursor-default',
              )}
              title={canPreview ? 'Preview full size' : undefined}
            >
              <StoreLogo
                storeName={storeName}
                logo={logoUrl}
                layout="intrinsic"
                objectFit="contain"
                className="max-h-32 max-w-full sm:max-h-36"
              />
            </button>
          ) : (
            <ImagePlus className="h-12 w-12 text-muted-foreground" />
          )}
        </div>

        {canPreview && (
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-lg border border-white/10 bg-background/90 px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground"
          >
            <ZoomIn className="h-3.5 w-3.5" />
            Preview
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-left">
          <p className="text-sm font-medium text-foreground">
            {hasUploadedLogo ? 'Store logo' : 'Upload your store logo'}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            PNG or JPG — wide, tall, or square. Upload or crop to trim edges before saving to
            creatives.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <ImagePickInputs
            onFile={handleFilePicked}
            disabled={uploading}
            cameraLabel="Take photo"
            galleryLabel={hasUploadedLogo ? 'Replace' : 'Choose file'}
          />
          <Button
            variant="outline"
            size="sm"
            className="bg-background/50 min-h-[44px]"
            disabled={!canPreview}
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-background/50 min-h-[44px]"
            disabled={!canCrop || uploading}
            onClick={handleCropExisting}
          >
            <Crop className="h-4 w-4" />
            Crop
          </Button>
        </div>
      </div>

      <ImageCropDialog
        open={cropOpen}
        imageSrc={cropImageSrc}
        sourceMimeType={cropSourceMimeType}
        onOpenChange={setCropOpen}
        onComplete={handleCropComplete}
      />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Store logo preview</DialogTitle>
            <DialogDescription>
              How your logo appears at full size on co-branded creatives (aspect ratio preserved).
            </DialogDescription>
          </DialogHeader>
          <div
            className={cn(
              'flex min-h-[14rem] max-h-[min(75vh,32rem)] w-full items-center justify-center rounded-xl border border-border/60 p-8',
              CHECKERBOARD,
            )}
          >
            {logoUrl && storeName ? (
              <LogoDisplay
                src={logoUrl}
                label={storeName.slice(0, 2).toUpperCase()}
                alt={`${storeName} logo`}
                layout="intrinsic"
                className="max-h-[min(70vh,30rem)] max-w-full"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No logo to preview</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
