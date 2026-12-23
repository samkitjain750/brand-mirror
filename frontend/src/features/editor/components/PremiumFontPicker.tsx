import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, Star, Loader2 } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import {
  ensureGoogleFontLoaded,
  ensureGoogleFontsPreconnect,
  fontFamilyCss,
  getFontDef,
  isFontLoaded,
  isFontLoading,
  preloadEditorFonts,
  DEFAULT_FONT_FAMILY,
  EDITOR_FONT_FAMILIES,
} from '@/features/editor/utils/fonts';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { FontBadge } from '@/features/editor/utils/fonts';
import { cn } from '@/lib/utils';

const PREVIEW_TEXT = 'The quick brown fox jumps over the lazy dog';
const FAVORITES_KEY = 'mirror.fontPicker.favorites';
const RECENTS_KEY = 'mirror.fontPicker.recents';
const RECENTS_LIMIT = 10;

const MOBILE_QUERY = '(max-width: 640px)';

type PremiumFontPickerProps = {
  value: string;
  onChange: (fontFamily: string) => void;
};

function readLocalStorageArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v) => typeof v === 'string');
  } catch {
    return [];
  }
}

function writeLocalStorageArray(key: string, values: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // ignore
  }
}

function badgeClasses(badge: FontBadge) {
  switch (badge) {
    case 'Sans':
      return 'bg-sky-500/10 text-sky-200 border-sky-500/20';
    case 'Display':
      return 'bg-indigo-500/10 text-indigo-200 border-indigo-500/20';
    case 'Futuristic':
      return 'bg-cyan-500/10 text-cyan-200 border-cyan-500/20';
    case 'Luxury':
      return 'bg-amber-500/10 text-amber-200 border-amber-500/20';
    case 'Branding':
      return 'bg-fuchsia-500/10 text-fuchsia-200 border-fuchsia-500/20';
    case 'Serif':
      return 'bg-rose-500/10 text-rose-200 border-rose-500/20';
    default:
      return 'bg-slate-500/10 text-slate-200 border-slate-500/20';
  }
}

function normalizeForSearch(value: string) {
  return value.trim().toLowerCase();
}

function useVirtualFontList<T>({
  items,
  itemHeightPx,
  overscan = 6,
}: {
  items: T[];
  itemHeightPx: number;
  overscan?: number;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(360);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setHeight(el.clientHeight || 360);
    const ro = new ResizeObserver(() => setHeight(el.clientHeight || 360));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = (e: any) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeightPx) - overscan);
  const endIndex = Math.min(items.length, Math.ceil((scrollTop + height) / itemHeightPx) + overscan);

  const visible = items.slice(startIndex, endIndex);
  const padTop = startIndex * itemHeightPx;
  const padBottom = (items.length - endIndex) * itemHeightPx;

  return { scrollerRef, onScroll, visible, padTop, padBottom, height };
}

function FontRow({
  name,
  selected,
  favorite,
  badge,
  loading,
  onSelect,
  onToggleFavorite,
}: {
  name: string;
  selected: boolean;
  favorite: boolean;
  badge: FontBadge;
  loading: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}) {
  const badgeClass = badgeClasses(badge);

  const baseRow = cn(
    'relative flex min-h-[80px] w-full cursor-pointer rounded-xl transition-all duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
    'border border-[rgba(100,120,255,0.15)] bg-[rgba(14,23,50,0.9)] hover:shadow-[0_0_0_1px_rgba(100,120,255,0.35),0_0_18px_rgba(123,77,255,0.25)]',
    selected ? 'border-transparent' : 'hover:border-[rgba(100,120,255,0.35)]',
  );

  const innerRow = (
    <div
      className={cn(
        'relative min-h-[80px] w-full rounded-xl px-3 py-2.5 transition-all duration-200',
        'bg-[rgba(14,23,50,0.9)]',
        selected ? 'shadow-[0_0_24px_rgba(47,125,255,0.22)]' : 'hover:bg-[rgba(14,23,50,0.98)]',
      )}
    >
      <div className="min-w-0 pr-[4.5rem]">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div
              className={cn('min-w-0 truncate text-sm font-semibold leading-tight', loading && 'opacity-70')}
              style={{ fontFamily: fontFamilyCss(name) }}
            >
              {name}
            </div>
            {loading && (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" aria-hidden />
            )}
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-medium',
              badgeClass,
            )}
          >
            {badge}
          </span>
        </div>
        <p
          className={cn(
            'mt-1.5 line-clamp-2 text-[10px] leading-[1.35] text-muted-foreground/90',
            loading && 'opacity-70',
          )}
          style={{ fontFamily: fontFamilyCss(name) }}
        >
          {PREVIEW_TEXT}
        </p>
      </div>

      <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
        <button
          type="button"
          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-200',
            favorite
              ? 'border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-200'
              : 'border-border/70 bg-background/40 text-muted-foreground hover:border-border/90 hover:bg-background/70',
          )}
        >
          <Star
            className="h-4 w-4"
            fill={favorite ? 'currentColor' : 'transparent'}
            strokeWidth={favorite ? 2 : 1.5}
          />
        </button>

        {selected && (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
            <Check className="h-4 w-4" aria-hidden />
          </div>
        )}
      </div>
    </div>
  );

  if (!selected) {
    return (
      <div className={baseRow} role="button" tabIndex={0} onClick={onSelect} onKeyDown={(e) => e.key === 'Enter' && onSelect()}>
        {innerRow}
      </div>
    );
  }

  return (
    <div
      className={cn('p-[1px] rounded-xl bg-gradient-to-r from-[#2F7DFF] via-[#7B4DFF] to-[#5BE7FF]')}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
    >
      {innerRow}
    </div>
  );
}

export function PremiumFontPicker({ value, onChange }: PremiumFontPickerProps) {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const allFonts = useMemo(() => EDITOR_FONT_FAMILIES, []);
  // NOTE: keep original order from FONT_CATEGORIES.
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [recent, setRecent] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [, setFontsEpoch] = useState(0);

  // Ensure preconnect as early as possible (dropdown might be opened later).
  useEffect(() => {
    ensureGoogleFontsPreconnect();
  }, []);

  useEffect(() => {
    const favs = readLocalStorageArray(FAVORITES_KEY);
    setFavorites(new Set(favs));
    const rec = readLocalStorageArray(RECENTS_KEY);
    setRecent(rec);
  }, []);

  const selected = value || DEFAULT_FONT_FAMILY;

  const catalog = useMemo(() => {
    const q = normalizeForSearch(query);
    if (!q) return allFonts;
    return allFonts.filter((f) => normalizeForSearch(f).includes(q));
  }, [allFonts, query]);

  const recentFiltered = useMemo(() => {
    const set = new Set(catalog);
    return recent.filter((f) => set.has(f));
  }, [recent, catalog]);

  const favoritesFiltered = useMemo(() => {
    const set = new Set(catalog);
    return [...favorites].filter((f) => set.has(f));
  }, [favorites, catalog]);

  const allFiltered = catalog;

  const favoriteSet = favorites;

  const updateFavorite = (font: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(font)) next.delete(font);
      else next.add(font);
      writeLocalStorageArray(FAVORITES_KEY, [...next]);
      return next;
    });
  };

  const selectFont = async (font: string) => {
    onChange(font);
    setOpen(false);

    setRecent((prev) => {
      const next = [font, ...prev.filter((x) => x !== font)].slice(0, RECENTS_LIMIT);
      writeLocalStorageArray(RECENTS_KEY, next);
      return next;
    });

    // Preload immediately when selecting (so canvas preview is accurate).
    ensureGoogleFontLoaded(font).catch(() => undefined);
  };

  // Virtualized item height must include the vertical gap between rows.
  // FontRow is ~80px tall and the list uses `gap-2` (8px).
  const ITEM_HEIGHT = 88;

  const bumpFontsEpoch = () => setFontsEpoch((n) => n + 1);

  // Preload selected, recent, and first visible fonts when the picker opens.
  useEffect(() => {
    if (!open) return;
    const initial = [
      selected,
      ...recentFiltered.slice(0, 6),
      ...favoritesFiltered.slice(0, 6),
      ...allFiltered.slice(0, 24),
    ];
    void preloadEditorFonts(initial).then(bumpFontsEpoch).catch(() => undefined);
    // fontsEpoch intentionally omitted — only run when picker opens or lists change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selected, recentFiltered, favoritesFiltered, allFiltered]);

  const { scrollerRef, onScroll, visible, padTop, padBottom } = useVirtualFontList({
    items: allFiltered,
    itemHeightPx: ITEM_HEIGHT,
    overscan: 6,
  });

  // Lazy load only visible fonts in the scroll viewport.
  useEffect(() => {
    const familiesToLoad = visible
      .slice(0, 40)
      .filter((f) => getFontDef(f).isGoogle)
      .filter((f) => !isFontLoaded(f));
    if (!familiesToLoad.length) return;

    // Fire and forget: we just want the browser to fetch faces.
    void Promise.all(familiesToLoad.map((f) => ensureGoogleFontLoaded(f).catch(() => undefined)))
      .then(bumpFontsEpoch)
      .catch(() => undefined);
  }, [visible]);

  // Also load fonts that are visible in the "Recently Used" + "Favorites" sections.
  useEffect(() => {
    const familiesToLoad = [...recentFiltered, ...favoritesFiltered]
      .filter((f) => getFontDef(f).isGoogle)
      .filter((f) => !isFontLoaded(f))
      .slice(0, 40);
    if (!familiesToLoad.length) return;
    void Promise.all(familiesToLoad.map((f) => ensureGoogleFontLoaded(f).catch(() => undefined)))
      .then(bumpFontsEpoch)
      .catch(() => undefined);
  }, [recentFiltered, favoritesFiltered]);

  const list = (
    <div
      className={cn(
        'flex h-[min(70vh,36rem)] w-[26rem] flex-col rounded-2xl border border-[rgba(100,120,255,0.15)] bg-[#050B1D] p-3 shadow-[0_0_40px_rgba(47,125,255,0.12)]',
        isMobile && 'w-full max-w-none',
      )}
    >
      <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-[rgba(14,23,50,0.7)] px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search fonts…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="mt-3 overflow-y-auto px-0.5 scrollbar-thin">
        {recentFiltered.length > 0 && (
          <div className="mb-2">
            <div className="px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Recently Used
            </div>
            <div className="mt-2 space-y-2">
              {recentFiltered.map((f) => {
                const def = getFontDef(f);
                const loading = isFontLoading(f) && def.isGoogle && !isFontLoaded(f);
                return (
                  <FontRow
                    key={`recent-${f}`}
                    name={f}
                    selected={f === selected}
                    favorite={favoriteSet.has(f)}
                    badge={def.badge}
                    loading={loading}
                    onSelect={() => selectFont(f)}
                    onToggleFavorite={() => updateFavorite(f)}
                  />
                );
              })}
            </div>
          </div>
        )}

        {favoritesFiltered.length > 0 && (
          <div className="mb-2">
            <div className="px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Favorites
            </div>
            <div className="mt-2 space-y-2">
              {favoritesFiltered.map((f) => {
                const def = getFontDef(f);
                const loading = isFontLoading(f) && def.isGoogle && !isFontLoaded(f);
                return (
                  <FontRow
                    key={`fav-${f}`}
                    name={f}
                    selected={f === selected}
                    favorite={favoriteSet.has(f)}
                    badge={def.badge}
                    loading={loading}
                    onSelect={() => selectFont(f)}
                    onToggleFavorite={() => updateFavorite(f)}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-3">
          <div className="px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            All Fonts
          </div>

          <div className="mt-2 rounded-xl border border-border/60 bg-[rgba(14,23,50,0.55)]">
            <div
              ref={scrollerRef}
              onScroll={onScroll}
              style={{ height: isMobile ? 420 : 320 }}
              className="overflow-y-auto rounded-xl scrollbar-thin"
            >
              {/* Virtual padding */}
              <div style={{ height: padTop }} />
              <div className="flex flex-col gap-2 px-2 pb-2 pt-2">
                {visible.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">No fonts found.</div>
                ) : (
                  visible.map((f) => {
                    const def = getFontDef(f);
                    const loading = isFontLoading(f) && def.isGoogle && !isFontLoaded(f);
                    return (
                      <FontRow
                        key={`all-${f}`}
                        name={f}
                        selected={f === selected}
                        favorite={favoriteSet.has(f)}
                        badge={def.badge}
                        loading={loading}
                        onSelect={() => selectFont(f)}
                        onToggleFavorite={() => updateFavorite(f)}
                      />
                    );
                  })
                )}
              </div>
              <div style={{ height: padBottom }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const triggerButton = (
    <button
      type="button"
      className="flex h-9 w-full items-center justify-between gap-3 rounded-md border border-border/60 bg-background/40 px-3 text-xs text-foreground transition-all duration-200 hover:border-primary/40 hover:shadow-[0_0_24px_rgba(123,77,255,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
    >
      <span className="min-w-0 truncate" style={{ fontFamily: fontFamilyCss(selected) }}>
        {selected}
      </span>
      <span
        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border/60 bg-background/30"
        aria-hidden
      >
        <span className="h-2 w-2 rounded-full bg-primary/70" />
      </span>
    </button>
  );

  if (isMobile) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <div>{triggerButton}</div>
        </DialogTrigger>
        <DialogContent
          className={cn(
            '!left-0 !top-0 !translate-x-0 !translate-y-0 !max-w-none !rounded-none !p-0',
            'h-full w-full bg-[#050B1D] border-0',
          )}
          showCloseButton
        >
          <div className="h-full w-full overflow-hidden px-3 py-2">
            <div className="h-full">{list}</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        {triggerButton}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          className="z-[60] rounded-2xl border-0 bg-transparent p-0"
        >
          {list}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

