import type { TemplateListItem } from '@/types';

export type TemplateCategoryFilter =
  | 'all'
  | 'festival'
  | 'offers'
  | 'new-arrivals'
  | 'store-promotion';

export type TemplateCategory = Exclude<TemplateCategoryFilter, 'all'>;

export const TEMPLATE_CATEGORY_CHIPS: { id: TemplateCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'festival', label: 'Festival' },
  { id: 'offers', label: 'Offers' },
  { id: 'new-arrivals', label: 'New Arrivals' },
  { id: 'store-promotion', label: 'Store Promotion' },
];

export type MarketplaceTemplate = TemplateListItem & {
  category: TemplateCategory;
};

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h + id.charCodeAt(i) * (i + 1)) % 9973;
  return h;
}

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h + seed.charCodeAt(i) * (i + 1)) % 9973;
  return h;
}

function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** One template per calendar day — stable for all retailers under the same manufacturer catalog. */
export function pickTodaysTemplate(templates: TemplateListItem[]): TemplateListItem | null {
  if (!templates.length) return null;
  const sorted = [...templates].sort((a, b) => a.id.localeCompare(b.id));
  const index = hashSeed(localDateKey()) % sorted.length;
  return sorted[index] ?? null;
}

export function inferTemplateCategory(name: string): TemplateCategory {
  const n = name.toLowerCase();
  if (/diwali|festive|festival|holi|christmas|eid|navratri|pongal|onam/.test(n)) return 'festival';
  if (/sale|offer|clearance|deal|discount|flash|weekend/.test(n)) return 'offers';
  if (/new arrival|collection|brand week|monsoon|summer|arrival/.test(n)) return 'new-arrivals';
  if (/grand opening|store|promotion|promo|opening/.test(n)) return 'store-promotion';
  const buckets: TemplateCategory[] = ['festival', 'offers', 'new-arrivals', 'store-promotion'];
  return buckets[hashId(n) % buckets.length];
}

export function enrichTemplatesForMarketplace(templates: TemplateListItem[]): MarketplaceTemplate[] {
  return templates.map((t) => ({
    ...t,
    category: inferTemplateCategory(t.name),
  }));
}

/** Stable “trending” picks for badges (no download totals exposed to retailers). */
export function pickTrendingTemplateIds(templates: TemplateListItem[], count = 2): Set<string> {
  return new Set(
    [...templates]
      .sort((a, b) => hashId(b.id) - hashId(a.id))
      .slice(0, count)
      .map((t) => t.id),
  );
}

export function filterMarketplaceTemplates(
  templates: MarketplaceTemplate[],
  search: string,
  category: TemplateCategoryFilter,
): MarketplaceTemplate[] {
  const q = search.trim().toLowerCase();
  return templates.filter((t) => {
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      (t.caption?.toLowerCase().includes(q) ?? false);
    const matchesCategory = category === 'all' || t.category === category;
    return matchesSearch && matchesCategory;
  });
}

export function formatTemplateUpdated(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Updated today';
  if (days === 1) return 'Updated yesterday';
  if (days < 14) return `Updated ${days}d ago`;
  return `Updated ${new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`;
}

export function categoryLabel(category: TemplateCategory): string {
  const chip = TEMPLATE_CATEGORY_CHIPS.find((c) => c.id === category);
  return chip?.label ?? category;
}

export type DashboardTemplateBadge = 'festival' | 'new' | 'trending' | 'promotion';

/** True when `createdAt` is within the last N days (default 7). */
export function isTemplateNew(template: TemplateListItem, withinDays = 7): boolean {
  const cutoff = Date.now() - withinDays * 24 * 60 * 60 * 1000;
  return new Date(template.createdAt).getTime() >= cutoff;
}

/**
 * Dashboard badges are derived on the client (not stored on the template API).
 * Priority: New → Trending → Festival or Promotion (from inferred category). Max 2 per card.
 */
export function resolveDashboardBadges(
  template: MarketplaceTemplate,
  options: { isNew: boolean; isTrending: boolean },
): DashboardTemplateBadge[] {
  const badges: DashboardTemplateBadge[] = [];
  if (options.isNew) badges.push('new');
  if (options.isTrending) badges.push('trending');
  if (template.category === 'festival') badges.push('festival');
  else if (template.category === 'store-promotion' || template.category === 'offers') {
    badges.push('promotion');
  }
  return [...new Set(badges)].slice(0, 2);
}

/** Solid pills — readable on any template thumbnail (not theme-muted tints). */
export function dashboardBadgeClass(badge: DashboardTemplateBadge): string {
  switch (badge) {
    case 'festival':
      return 'bg-violet-600 text-white';
    case 'new':
      return 'bg-cyan-600 text-white';
    case 'trending':
      return 'bg-rose-600 text-white';
    case 'promotion':
      return 'bg-amber-400 text-amber-950';
    default:
      return 'bg-zinc-800 text-white';
  }
}

export function dashboardBadgeLabel(badge: DashboardTemplateBadge): string {
  switch (badge) {
    case 'festival':
      return 'Festival';
    case 'new':
      return 'New';
    case 'trending':
      return 'Trending';
    case 'promotion':
      return 'Promotion';
    default:
      return badge;
  }
}

/** Solid pills for template thumbnails (matches dashboard badge contrast). */
export function categoryBadgeClass(category: TemplateCategory): string {
  switch (category) {
    case 'festival':
      return 'bg-violet-600 text-white';
    case 'offers':
      return 'bg-amber-400 text-amber-950';
    case 'new-arrivals':
      return 'bg-cyan-600 text-white';
    case 'store-promotion':
      return 'bg-emerald-600 text-white';
    default:
      return 'bg-zinc-800 text-white';
  }
}
