import { DESIGN_STUDIO_MEDIA_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/hooks/useMediaQuery';

export function useDesignStudioViewport(): boolean {
  return useMediaQuery(DESIGN_STUDIO_MEDIA_QUERY);
}
