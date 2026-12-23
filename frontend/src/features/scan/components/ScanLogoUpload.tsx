import { useEffect, useRef, useState } from 'react';
import { Crop } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/primitives/Button';
import { StoreLogo } from '@/components/retailers/StoreLogo';
import { ImageCropDialog } from '@/components/primitives/ImageCropDialog';
import { ImagePickInputs } from '@/components/primitives/ImagePickInputs';
import { Surface } from '@/components/primitives/Surface';

type ScanLogoUploadProps = {
  storeName: string;
  logoPreviewUrl: string | null;
  onLogoFile: (file: File) => void;
};

export function ScanLogoUpload({ storeName, logoPreviewUrl, onLogoFile }: ScanLogoUploadProps) {
  const cropSourceRef = useRef<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropSourceMimeType, setCropSourceMimeType] = useState<string | undefined>();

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
    cropSourceRef.current = src.startsWith('blob:') ? src : null;
    setCropSourceMimeType(mimeType);
    setCropImageSrc(src);
    setCropOpen(true);
  };

  const handleFilePicked = (file: File) => {
    openCropWithSrc(URL.createObjectURL(file), file.type, true);
  };

  const handleCropComplete = (file: File) => {
    setCropOpen(false);
    onLogoFile(file);
  };

  return (
    <Surface className="space-y-3 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold">Store logo</h3>
        <p className="text-xs text-muted-foreground">
          Take a photo or upload their store logo — it will be saved to their Brand Mirror profile.
        </p>
      </div>

      <div
        className={cn(
          'relative flex min-h-[140px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 transition-colors',
          logoPreviewUrl ? 'border-primary/35 bg-background/50' : 'border-white/20 bg-background/30',
        )}
      >
        {storeName && logoPreviewUrl ? (
          <StoreLogo
            storeName={storeName}
            logo={logoPreviewUrl}
            layout="intrinsic"
            objectFit="contain"
            className="max-h-28 max-w-full"
          />
        ) : (
          <p className="text-center text-xs text-muted-foreground">No logo yet</p>
        )}
      </div>

      <ImagePickInputs onFile={handleFilePicked} cameraLabel="Take photo" galleryLabel="Choose file" />

      {logoPreviewUrl && (
        <Button
          variant="outline"
          size="sm"
          className="min-h-[44px]"
          onClick={() => openCropWithSrc(logoPreviewUrl, undefined, true)}
        >
          <Crop className="h-4 w-4" />
          Crop logo
        </Button>
      )}

      <ImageCropDialog
        open={cropOpen}
        imageSrc={cropImageSrc}
        sourceMimeType={cropSourceMimeType}
        onOpenChange={setCropOpen}
        onComplete={handleCropComplete}
      />
    </Surface>
  );
}
