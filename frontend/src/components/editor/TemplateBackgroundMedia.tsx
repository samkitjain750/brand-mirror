import { useEffect, useRef, type CSSProperties } from 'react';
import type { BackgroundMediaType } from '@/types';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { cn } from '@/lib/utils';

function withMediaTime(url: string, seconds = 0.1): string {
  if (url.includes('#')) return url;
  return `${url}#t=${seconds}`;
}

type TemplateBackgroundMediaProps = {
  url: string;
  mediaType: BackgroundMediaType;
  className?: string;
  style?: CSSProperties;
  /** When true, video loops and autoplays. */
  interactive?: boolean;
  /** Show native video controls (preview modals). */
  showControls?: boolean;
  /** Seek to first frame for static thumbnails. */
  posterFrame?: boolean;
  onError?: () => void;
};

export function TemplateBackgroundMedia({
  url,
  mediaType,
  className,
  style,
  interactive = false,
  showControls = false,
  posterFrame = false,
  onError,
}: TemplateBackgroundMediaProps) {
  const resolved = resolveAssetUrl(url) ?? url;
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || mediaType !== 'video') return;

    if (posterFrame) {
      const seek = () => {
        try {
          video.currentTime = Math.min(0.5, Math.max(0.05, (video.duration || 1) * 0.05));
        } catch {
          /* ignore */
        }
      };
      video.addEventListener('loadeddata', seek);
      return () => video.removeEventListener('loadeddata', seek);
    }

    if (!interactive) return;

    const play = () => {
      void video.play().catch(() => {
        /* Autoplay may be blocked until user gesture */
      });
    };
    video.addEventListener('canplay', play);
    play();
    return () => video.removeEventListener('canplay', play);
  }, [mediaType, resolved, interactive, posterFrame]);

  if (mediaType === 'video') {
    const videoSrc = posterFrame ? withMediaTime(resolved) : resolved;
    return (
      <video
        ref={videoRef}
        src={videoSrc}
        className={cn('object-contain', className)}
        style={style}
        autoPlay={interactive}
        loop={interactive}
        muted
        playsInline
        crossOrigin={resolved.startsWith('http') ? 'anonymous' : undefined}
        preload={interactive || posterFrame ? 'auto' : 'metadata'}
        controls={showControls}
        onError={onError}
      />
    );
  }

  if (mediaType === 'gif') {
    return (
      <img
        src={resolved}
        alt=""
        className={cn('object-contain', className)}
        style={style}
        draggable={false}
        onError={onError}
      />
    );
  }

  return (
    <img
      src={resolved}
      alt=""
      crossOrigin={resolved.startsWith('http') ? 'anonymous' : undefined}
      className={cn('object-contain', className)}
      style={style}
      draggable={false}
      onError={onError}
    />
  );
}
