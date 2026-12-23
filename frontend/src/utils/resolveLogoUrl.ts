/**
 * Resolve stored upload paths for <img src> and CSS url().
 * Dev: keep /uploads on same origin (Vite proxies to the API).
 * Production: prefix with the API host so nginx on the frontend domain is not hit.
 */
const UPLOADS_PREFIX = '/uploads/';

function getApiOrigin(): string | null {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!apiUrl?.startsWith('http')) return null;
  return apiUrl.replace(/\/api\/?$/, '');
}

function toUploadPath(value: string): string | null {
  const uploadsIndex = value.indexOf(UPLOADS_PREFIX);
  if (uploadsIndex >= 0) return value.slice(uploadsIndex);
  if (value.startsWith('uploads/')) return `/${value}`;
  return null;
}

export function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  const trimmed = url.trim();

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  if (trimmed.startsWith('/brand/')) {
    return trimmed;
  }

  const apiOrigin = getApiOrigin();

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const { pathname } = new URL(trimmed);
      if (pathname.startsWith('/brand/')) return pathname;
      const uploadPath = toUploadPath(pathname);
      if (uploadPath) {
        return apiOrigin ? `${apiOrigin}${uploadPath}` : uploadPath;
      }
    } catch {
      /* use original below */
    }
    return trimmed;
  }

  const uploadPath = toUploadPath(trimmed);
  if (uploadPath) {
    return apiOrigin ? `${apiOrigin}${uploadPath}` : uploadPath;
  }

  if (trimmed.startsWith('/')) return trimmed;

  return trimmed;
}

/** @deprecated Prefer resolveAssetUrl — kept for existing imports. */
export const resolveLogoUrl = resolveAssetUrl;
