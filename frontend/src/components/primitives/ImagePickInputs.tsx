import { useRef } from 'react';
import { Camera, ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/primitives/Button';

type ImagePickInputsProps = {
  onFile: (file: File) => void;
  disabled?: boolean;
  className?: string;
  cameraLabel?: string;
  galleryLabel?: string;
  size?: 'sm' | 'md';
};

export function ImagePickInputs({
  onFile,
  disabled = false,
  className,
  cameraLabel = 'Take photo',
  galleryLabel = 'Choose from gallery',
  size = 'sm',
}: ImagePickInputsProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = '';
  };

  return (
    <>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        disabled={disabled}
        onChange={handleChange}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={disabled}
        onChange={handleChange}
      />
      <div className={cn('flex flex-wrap gap-2', className)}>
        <Button
          type="button"
          variant="outline"
          size={size}
          disabled={disabled}
          className="min-h-[44px] flex-1 sm:flex-none"
          onClick={() => cameraRef.current?.click()}
        >
          <Camera className="h-4 w-4 shrink-0" />
          {cameraLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size={size}
          disabled={disabled}
          className="min-h-[44px] flex-1 sm:flex-none"
          onClick={() => galleryRef.current?.click()}
        >
          <ImageIcon className="h-4 w-4 shrink-0" />
          {galleryLabel}
        </Button>
      </div>
    </>
  );
}
