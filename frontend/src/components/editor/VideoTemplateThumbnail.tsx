import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';
import { cn } from '@/lib/utils';
import { useInView } from '@/hooks/useInView';

type VideoTemplateThumbnailProps = {
  url: string;
  posterUrl?: string | null;
  fallback: ReactNode;
  className?: string;
};

function withMediaTime(url: string, seconds = 0.1): string {
  if (url.includes('#')) return url;
  return `${url}#t=${seconds}`;
}

export function VideoTemplateThumbnail({
  url,
  posterUrl,
  fallback,
  className,
}: VideoTemplateThumbnailProps) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const [capturedPoster, setCapturedPoster] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const capturedRef = useRef(false);
  const resolvedPoster = resolveAssetUrl(posterUrl ?? undefined) ?? posterUrl ?? null;

  useEffect(() => {
    if (resolvedPoster) return;

    if (!inView) return;

    let cancelled = false;
    capturedRef.current = false;
    setCapturedPoster(null);
    setFailed(false);

    const resolved = resolveAssetUrl(url) ?? url;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';

    const cleanup = () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };

    const fail = () => {
      if (!cancelled) setFailed(true);
    };

    const capture = () => {
      if (cancelled) return;
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) {
          fail();
          return;
        }
        const canvas = document.createElement('canvas');
        const maxSide = 96;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          fail();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        capturedRef.current = true;
        setCapturedPoster(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        fail();
      }
    };

    const onLoaded = () => {
      const target = Math.min(0.5, Math.max(0.05, (video.duration || 1) * 0.05));
      try {
        video.currentTime = target;
      } catch {
        capture();
      }
    };

    video.addEventListener('error', fail);
    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('seeked', capture, { once: true });

    video.src = withMediaTime(resolved);
    video.load();

    const timeout = window.setTimeout(() => {
      if (!cancelled && !capturedRef.current) fail();
    }, 12_000);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      video.removeEventListener('error', fail);
      video.removeEventListener('loadeddata', onLoaded);
      cleanup();
    };
  }, [url, inView, resolvedPoster]);

  const displayPoster = resolvedPoster ?? capturedPoster;

  return (
    <div ref={ref} className={cn('h-full w-full', className)}>
      {failed ? (
        fallback
      ) : !displayPoster ? (
        <div className="h-full w-full animate-pulse bg-muted" aria-hidden />
      ) : (
        <div className="relative h-full w-full">
          <img src={displayPoster} alt="" className="h-full w-full object-cover" loading="lazy" />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/50">
              <Play className="h-2 w-2 fill-white text-white" />
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
