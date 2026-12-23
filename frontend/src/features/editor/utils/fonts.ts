/** Fonts + lazy Google Font loading for template text layers. */
export type FontCategory = {
  label: string;
  fonts: readonly string[];
};

export const FONT_CATEGORIES: readonly FontCategory[] = [
  {
    label: 'Modern SaaS & Tech',
    fonts: [
      'Inter',
      'Sora',
      'Manrope',
      'Outfit',
      'Plus Jakarta Sans',
      'Urbanist',
      'DM Sans',
      'Public Sans',
      'Instrument Sans',
      'Onest',
    ],
  },
  {
    label: 'Premium & Professional',
    fonts: [
      'Space Grotesk',
      'Work Sans',
      'IBM Plex Sans',
      'Source Sans 3',
      'Figtree',
      'Nunito Sans',
      'Noto Sans',
      'Assistant',
      'Hind',
    ],
  },
  {
    label: 'Futuristic',
    fonts: [
      'Exo 2',
      'Orbitron',
      'Rajdhani',
      'Oxanium',
      'Chakra Petch',
      'Audiowide',
      'Michroma',
      'Quantico',
      'Teko',
      'Tomorrow',
    ],
  },
  {
    label: 'Luxury & High-End',
    fonts: [
      'Playfair Display',
      'Cormorant Garamond',
      'DM Serif Display',
      'Prata',
      'Bodoni Moda',
      'Marcellus',
      'Cinzel',
      'Bellefair',
      'Cardo',
      'Libre Baskerville',
    ],
  },
  {
    label: 'Script & Elegant',
    fonts: [
      'Great Vibes',
      'Pinyon Script',
      'Allura',
      'Parisienne',
      'Sacramento',
      'Tangerine',
      'Dancing Script',
      'Alex Brush',
      'Satisfy',
      'Kaushan Script',
    ],
  },
  {
    label: 'Creative & Branding',
    fonts: [
      'Syne',
      'Archivo',
      'Bricolage Grotesque',
      'Rubik',
      'Raleway',
      'Montserrat',
      'Poppins',
      'Lexend',
      'Kanit',
      'Mulish',
    ],
  },
] as const;

export const DEFAULT_FONT_FAMILY = 'Inter';
export const EDITOR_FONT_FAMILIES: string[] = FONT_CATEGORIES.flatMap((c) => [...c.fonts]);

export type FontBadge = 'Sans' | 'Serif' | 'Display' | 'Futuristic' | 'Luxury' | 'Branding' | 'Script';

export type FontDef = {
  name: string;
  badge: FontBadge;
  /** Google Fonts available for this family. */
  isGoogle: boolean;
};

// Badge categories are for UI only (not CSS).
const FONT_DEFS: readonly FontDef[] = [
  // Sans / Modern SaaS
  { name: 'Inter', badge: 'Sans', isGoogle: false },
  { name: 'Sora', badge: 'Sans', isGoogle: true },
  { name: 'Manrope', badge: 'Sans', isGoogle: true },
  { name: 'Outfit', badge: 'Sans', isGoogle: true },
  { name: 'Plus Jakarta Sans', badge: 'Sans', isGoogle: true },
  { name: 'Urbanist', badge: 'Sans', isGoogle: true },
  { name: 'DM Sans', badge: 'Sans', isGoogle: true },
  { name: 'Public Sans', badge: 'Sans', isGoogle: true },
  { name: 'Instrument Sans', badge: 'Sans', isGoogle: true },
  { name: 'Onest', badge: 'Sans', isGoogle: true },
  // Display / Premium
  { name: 'Space Grotesk', badge: 'Display', isGoogle: true },
  { name: 'Work Sans', badge: 'Sans', isGoogle: true },
  { name: 'IBM Plex Sans', badge: 'Sans', isGoogle: true },
  { name: 'Source Sans 3', badge: 'Sans', isGoogle: true },
  { name: 'Figtree', badge: 'Sans', isGoogle: true },
  { name: 'Nunito Sans', badge: 'Sans', isGoogle: true },
  { name: 'Noto Sans', badge: 'Sans', isGoogle: true },
  { name: 'Assistant', badge: 'Sans', isGoogle: true },
  { name: 'Hind', badge: 'Sans', isGoogle: true },

  // Futuristic
  { name: 'Exo 2', badge: 'Futuristic', isGoogle: true },
  { name: 'Orbitron', badge: 'Futuristic', isGoogle: true },
  { name: 'Rajdhani', badge: 'Futuristic', isGoogle: true },
  { name: 'Oxanium', badge: 'Futuristic', isGoogle: true },
  { name: 'Chakra Petch', badge: 'Futuristic', isGoogle: true },
  { name: 'Audiowide', badge: 'Futuristic', isGoogle: true },
  { name: 'Michroma', badge: 'Futuristic', isGoogle: true },
  { name: 'Quantico', badge: 'Futuristic', isGoogle: true },
  { name: 'Teko', badge: 'Futuristic', isGoogle: true },
  { name: 'Tomorrow', badge: 'Futuristic', isGoogle: true },

  // Luxury
  { name: 'Playfair Display', badge: 'Luxury', isGoogle: true },
  { name: 'Cormorant Garamond', badge: 'Luxury', isGoogle: true },
  { name: 'DM Serif Display', badge: 'Luxury', isGoogle: true },
  { name: 'Prata', badge: 'Luxury', isGoogle: true },
  { name: 'Bodoni Moda', badge: 'Luxury', isGoogle: true },
  { name: 'Marcellus', badge: 'Luxury', isGoogle: true },
  { name: 'Cinzel', badge: 'Luxury', isGoogle: true },
  { name: 'Bellefair', badge: 'Luxury', isGoogle: true },
  { name: 'Cardo', badge: 'Luxury', isGoogle: true },
  { name: 'Libre Baskerville', badge: 'Luxury', isGoogle: true },

  // Script
  { name: 'Great Vibes', badge: 'Script', isGoogle: true },
  { name: 'Pinyon Script', badge: 'Script', isGoogle: true },
  { name: 'Allura', badge: 'Script', isGoogle: true },
  { name: 'Parisienne', badge: 'Script', isGoogle: true },
  { name: 'Sacramento', badge: 'Script', isGoogle: true },
  { name: 'Tangerine', badge: 'Script', isGoogle: true },
  { name: 'Dancing Script', badge: 'Script', isGoogle: true },
  { name: 'Alex Brush', badge: 'Script', isGoogle: true },
  { name: 'Satisfy', badge: 'Script', isGoogle: true },
  { name: 'Kaushan Script', badge: 'Script', isGoogle: true },

  // Branding / Creative
  { name: 'Syne', badge: 'Branding', isGoogle: true },
  { name: 'Archivo', badge: 'Branding', isGoogle: true },
  { name: 'Bricolage Grotesque', badge: 'Branding', isGoogle: true },
  { name: 'Rubik', badge: 'Branding', isGoogle: true },
  { name: 'Raleway', badge: 'Branding', isGoogle: true },
  { name: 'Montserrat', badge: 'Branding', isGoogle: true },
  { name: 'Poppins', badge: 'Branding', isGoogle: true },
  { name: 'Lexend', badge: 'Branding', isGoogle: true },
  { name: 'Kanit', badge: 'Branding', isGoogle: true },
  { name: 'Mulish', badge: 'Branding', isGoogle: true },
];

const FONT_DEF_BY_NAME: Record<string, FontDef> = Object.fromEntries(
  FONT_DEFS.map((f) => [f.name, f]),
) as Record<string, FontDef>;

export function getFontDef(name: string): FontDef {
  return (
    FONT_DEF_BY_NAME[name] ?? {
      name,
      badge: 'Sans',
      isGoogle: true,
    }
  );
}

// ---- CSS helpers (fixes fonts with spaces by quoting) ----
function quoteFontFamilyIfNeeded(family: string) {
  const trimmed = family.trim();
  if (!trimmed) return DEFAULT_FONT_FAMILY;
  const alreadyQuoted = /^['"].*['"]$/.test(trimmed);
  if (alreadyQuoted) return trimmed;

  // If it has spaces or non-standard chars, quoting is required.
  const needsQuotes = /\s/.test(trimmed) || /[^A-Za-z0-9_-]/.test(trimmed);
  return needsQuotes ? `"${trimmed.replace(/"/g, '\\"')}"` : trimmed;
}

/** Safe font-family value for React inline styles. */
export function fontFamilyCss(family?: string | null) {
  const name = family?.trim() || DEFAULT_FONT_FAMILY;
  const q = quoteFontFamilyIfNeeded(name);
  const def = getFontDef(name);
  const fallback =
    def.badge === 'Luxury'
      ? 'serif'
      : def.badge === 'Script'
        ? 'cursive'
        : /script|vibes|allura|parisienne|sacramento|tangerine|dancing|pacifico|brush|pinyon|alex|cookie|kaushan|satisfy|lobster/i.test(
              name,
            )
          ? 'cursive'
          : 'sans-serif';
  return `${q}, ${fallback}`;
}

/** Safe family token for canvas `ctx.font` measurement. */
export function fontFamilyForCanvas(family?: string | null) {
  const name = family?.trim() || DEFAULT_FONT_FAMILY;
  return quoteFontFamilyIfNeeded(name);
}

// ---- Lazy Google Fonts loader (only font families requested by UI) ----
const FONT_LINK_ID_PREFIX = 'editor-google-font';
const loadedFamilies = new Set<string>();
const loadingFamilies = new Set<string>();
let didPreconnect = false;

function googleFamilyParam(name: string) {
  return `family=${encodeURIComponent(name).replace(/%20/g, '+')}:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700`;
}

function buildGoogleFontsHref(family: string) {
  return `https://fonts.googleapis.com/css2?${googleFamilyParam(family)}&display=swap`;
}

export function ensureGoogleFontsPreconnect() {
  if (typeof document === 'undefined') return;
  if (didPreconnect) return;
  didPreconnect = true;

  for (const href of ['https://fonts.googleapis.com', 'https://fonts.gstatic.com']) {
    if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
      const preconnect = document.createElement('link');
      preconnect.rel = 'preconnect';
      preconnect.href = href;
      preconnect.crossOrigin = 'anonymous';
      document.head.appendChild(preconnect);
    }
  }
}

const loadPromises = new Map<string, Promise<void>>();

export function preloadEditorFonts(families: string[]) {
  const unique = [...new Set(families.filter(Boolean))];
  return Promise.all(unique.map((name) => ensureGoogleFontLoaded(name)));
}

export function isFontLoaded(name: string) {
  const def = getFontDef(name);
  if (!def.isGoogle) return true; // external fonts are assumed present/fallback.
  return loadedFamilies.has(name);
}

/** Ensure a Google Font family is loaded (injects a link + waits for `document.fonts`). */
export async function ensureGoogleFontLoaded(name: string) {
  const def = getFontDef(name);
  if (!def.isGoogle) return;
  if (typeof document === 'undefined') return;

  if (loadedFamilies.has(name)) return;

  const pending = loadPromises.get(name);
  if (pending) return pending;

  const promise = (async () => {
    loadingFamilies.add(name);
    try {
      ensureGoogleFontsPreconnect();

      const safeId = `${FONT_LINK_ID_PREFIX}-${encodeURIComponent(name)}`;
      const href = buildGoogleFontsHref(name);
      let link = document.getElementById(safeId) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.id = safeId;
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
      }

      const fontQuery = `16px ${quoteFontFamilyIfNeeded(name)}`;
      const fonts = (document as unknown as { fonts?: FontFaceSet }).fonts;
      if (fonts?.load) {
        await Promise.all(
          [
            fonts.load(`400 ${fontQuery}`),
            fonts.load(`600 ${fontQuery}`),
            fonts.load(`700 ${fontQuery}`),
            fonts.load(`italic 400 ${fontQuery}`),
            fonts.load(`italic 700 ${fontQuery}`),
          ].map((p) => p.catch(() => undefined)),
        );
        await fonts.ready;
      } else {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      loadedFamilies.add(name);
    } finally {
      loadingFamilies.delete(name);
      loadPromises.delete(name);
    }
  })();

  loadPromises.set(name, promise);
  return promise;
}

export function isFontLoading(name: string) {
  const def = getFontDef(name);
  if (!def.isGoogle) return false;
  return loadingFamilies.has(name);
}

/** Collect unique font families used by text placeholders in a template. */
export function collectFontFamiliesFromEditorJson(editorJson: {
  placeholders: Array<{ styles?: { fontFamily?: string } | null }>;
}) {
  const families = new Set<string>();
  for (const ph of editorJson.placeholders) {
    const name = ph.styles?.fontFamily?.trim();
    if (name) families.add(name);
  }
  return [...families];
}

/** Load every Google Font referenced by a template before preview or export. */
export async function preloadTemplateFonts(editorJson: {
  placeholders: Array<{ styles?: { fontFamily?: string } | null }>;
}) {
  const families = collectFontFamiliesFromEditorJson(editorJson);
  if (!families.length) return;
  await preloadEditorFonts(families);
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}
