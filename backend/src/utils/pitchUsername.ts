import { isUsernameAvailable } from './username.js';

export function slugifyStoreName(storeName: string): string {
  const slug = storeName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 16);
  return slug.length >= 3 ? slug : 'retailer';
}

export async function generatePitchRetailerUsername(storeName: string): Promise<string> {
  const base = slugifyStoreName(storeName);
  let candidate = base;
  let suffix = 0;

  while (!(await isUsernameAvailable(candidate))) {
    suffix += 1;
    candidate = `${base}${suffix}`;
    if (candidate.length > 32) {
      candidate = `ret${Date.now().toString(36).slice(-6)}${suffix}`;
    }
  }

  return candidate;
}
