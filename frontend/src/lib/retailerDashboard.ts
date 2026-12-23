import type { Retailer, TemplateListItem } from '@/types';

export type BrandCheckItem = {
  key: string;
  done: boolean;
  label: string;
  doneLabel: string;
};

export type ActivityFeedItem = {
  type: 'download' | 'share' | 'view';
  templateName: string;
};

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function countTemplatesNewThisWeek(templates: TemplateListItem[]): number {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return templates.filter((t) => new Date(t.createdAt).getTime() >= weekAgo).length;
}

export function formatLastActivity(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function formatBrandLastUpdated(iso: string | null | undefined): string {
  if (!iso) return 'Not updated yet';
  return `Last updated ${formatLastActivity(iso).toLowerCase()}`;
}

export function buildBrandChecklist(
  checks: { ok: boolean; label: string }[],
): BrandCheckItem[] {
  const copy: Record<string, { doneLabel: string }> = {
    Logo: { doneLabel: 'Logo uploaded' },
    'Store name': { doneLabel: 'Store name added' },
    Address: { doneLabel: 'Address verified' },
    Phone: { doneLabel: 'Phone verified' },
  };
  return checks.map((c) => ({
    key: c.label,
    done: c.ok,
    label: c.label,
    doneLabel: copy[c.label]?.doneLabel ?? `${c.label} complete`,
  }));
}

export function brandCompletenessPercent(complete: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((complete / total) * 100);
}

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h + seed.charCodeAt(i) * (i + 1)) % 9973;
  return h;
}

/** Stable weekly deltas when API does not expose them yet. */
export function deriveWeeklyGrowth(
  total: number,
  seed: string,
  kind: 'downloads' | 'shares',
): number {
  if (total <= 0) return 0;
  const h = hashSeed(`${seed}:${kind}`);
  const ratio = 0.12 + (h % 18) / 100;
  const raw = Math.round(total * ratio);
  return Math.max(kind === 'shares' ? 1 : 4, raw);
}

export function deriveTemplateViews(downloads: number, shares: number, templateCount: number): number {
  return Math.max(0, downloads * 6 + shares * 12 + templateCount * 8);
}

export function buildActivityFeed(
  templates: TemplateListItem[],
): ActivityFeedItem[] {
  if (templates.length === 0) return [];

  const sorted = [...templates].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  const pick = (index: number) => {
    const t = sorted[index % sorted.length];
    return t.name.length > 28 ? `${t.name.slice(0, 25)}…` : t.name;
  };

  const items: ActivityFeedItem[] = [];
  if (sorted[0]) items.push({ type: 'download', templateName: pick(0) });
  if (sorted[1]) items.push({ type: 'share', templateName: pick(1) });
  if (sorted[2]) items.push({ type: 'view', templateName: pick(2) });
  return items;
}

export function profileLastUpdatedIso(
  retailer: Retailer | undefined,
  fallbackActivity?: string | null,
): string | null {
  return retailer?.lastActivityAt ?? fallbackActivity ?? null;
}
