import type { BackgroundMediaType } from '@/types';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

interface CanvasBackgroundProps {
  url: string;
  mediaType: BackgroundMediaType;
  width: number;
  height: number;
  onVideoDimensions?: (width: number, height: number) => void;
}

export function CanvasBackground({ url, mediaType, width, height, onVideoDimensions }: CanvasBackgroundProps) {
  const resolvedUrl = resolveAssetUrl(url) ?? url;

  if (mediaType === 'video') {
    return (
      <video
        src={resolvedUrl}
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        autoPlay
        loop
        muted
        playsInline
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) {
            onVideoDimensions?.(v.videoWidth, v.videoHeight);
          }
        }}
      />
    );
  }

  if (mediaType === 'gif') {
    return (
      <img
        src={resolvedUrl}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        draggable={false}
      />
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 bg-center bg-no-repeat"
      style={{
        width,
        height,
        backgroundImage: `url(${resolvedUrl})`,
        backgroundSize: 'contain',
      }}
    />
  );
}
