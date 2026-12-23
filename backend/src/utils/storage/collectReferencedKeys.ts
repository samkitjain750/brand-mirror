import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/client.js';
import { normalizeStoredAssetUrl } from './assetUrl.js';

const UPLOAD_KEY_PATTERN = /\/uploads\/((?:logos|backgrounds|assets)\/[^"'\s]+)/g;

function keyFromStoredValue(value: string | null | undefined): string | null {
  if (!value || value.startsWith('data:')) return null;
  if (!value.includes('/uploads/') && !value.startsWith('uploads/')) return null;
  const normalized = normalizeStoredAssetUrl(value);
  if (!normalized.startsWith('/uploads/')) return null;
  return normalized.slice('/uploads/'.length);
}

function keysFromJsonText(jsonText: string): string[] {
  const keys: string[] = [];
  for (const match of jsonText.matchAll(UPLOAD_KEY_PATTERN)) {
    if (match[1]) keys.push(match[1]);
  }
  return keys;
}

/** Returns storage keys (e.g. logos/uuid.jpg) still referenced in the database. */
export async function collectReferencedUploadKeys(): Promise<Set<string>> {
  const keys = new Set<string>();

  const manufacturers = await query<RowDataPacket & { logo: string | null }>(
    'SELECT logo FROM manufacturers WHERE logo IS NOT NULL',
  );
  for (const row of manufacturers) {
    const key = keyFromStoredValue(row.logo);
    if (key) keys.add(key);
  }

  const retailers = await query<RowDataPacket & { logo: string | null }>(
    'SELECT logo FROM retailers WHERE logo IS NOT NULL',
  );
  for (const row of retailers) {
    const key = keyFromStoredValue(row.logo);
    if (key) keys.add(key);
  }

  const logos = await query<RowDataPacket & { url: string }>('SELECT url FROM manufacturer_logos');
  for (const row of logos) {
    const key = keyFromStoredValue(row.url);
    if (key) keys.add(key);
  }

  const templates = await query<RowDataPacket & { backgroundImage: string | null; editorJson: unknown }>(
    'SELECT backgroundImage, editorJson FROM templates',
  );
  for (const row of templates) {
    const bgKey = keyFromStoredValue(row.backgroundImage);
    if (bgKey) keys.add(bgKey);
    const jsonText = JSON.stringify(row.editorJson ?? {});
    for (const key of keysFromJsonText(jsonText)) keys.add(key);
  }

  return keys;
}
