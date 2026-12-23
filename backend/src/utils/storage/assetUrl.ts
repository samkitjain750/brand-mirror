import { env } from '../../config/env.js';

const UPLOADS_PREFIX = '/uploads/';

/** Normalize legacy absolute URLs to /uploads/... paths for database storage. */
export function normalizeStoredAssetUrl(value: string): string {
  if (!value) return value;

  const uploadsIndex = value.indexOf(UPLOADS_PREFIX);
  if (uploadsIndex >= 0) {
    return value.slice(uploadsIndex);
  }

  if (value.startsWith('uploads/')) {
    return `/${value}`;
  }

  return value;
}

/** Path saved in the database for files in local storage. */
export function toStoredAssetPath(key: string): string {
  return `${UPLOADS_PREFIX}${key}`;
}

/** Resolve a stored path for clients that need an absolute URL. */
export function resolveAssetUrl(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (stored.startsWith('http://') || stored.startsWith('https://') || stored.startsWith('data:')) {
    return stored;
  }
  const path = normalizeStoredAssetUrl(stored);
  if (!path.startsWith(UPLOADS_PREFIX)) return path;
  const base = env.STORAGE_BASE_URL.replace(/\/$/, '');
  return `${base}${path.slice(UPLOADS_PREFIX.length - 1)}`;
}
