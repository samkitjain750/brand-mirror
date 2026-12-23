const STORAGE_KEY = 'mirror.recentVariables';
const MAX_RECENT = 5;

const DEFAULT_RECENT = [
  '{{retailer_name}}',
  '{{retailer_logo}}',
  '{{retailer_address}}',
];

export function getRecentVariableKeys(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_RECENT];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || !parsed.every((k) => typeof k === 'string')) {
      return [...DEFAULT_RECENT];
    }
    return parsed.slice(0, MAX_RECENT);
  } catch {
    return [...DEFAULT_RECENT];
  }
}

export function trackRecentVariable(key: string) {
  const current = getRecentVariableKeys().filter((k) => k !== key);
  const next = [key, ...current].slice(0, MAX_RECENT);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
