/**
 * Logo mock placeholder slots — pixel targets match final brand logo assets.
 * UI renders MockLogoBox at these sizes until real logos are wired back in.
 */
export type LogoPlaceholderSlot = {
  id: string;
  location: string;
  /** Target logo dimensions (width × height in px) */
  sizePx: string;
  /** Tailwind size classes applied to the mock box */
  className: string;
  label: string;
};

export const LOGO_PLACEHOLDER_SLOTS = {
  sidebarCollapsed: {
    id: 'sidebar-collapsed',
    location: 'Sidebar (collapsed) — AppShell',
    sizePx: '36×36',
    className: 'h-9 w-9',
    label: 'BM',
  },
  sidebarExpanded: {
    id: 'sidebar-expanded',
    location: 'Sidebar (expanded) — white lockup',
    sizePx: '232×80 (max width × h-20)',
    className: 'h-20 w-[232px] max-w-full',
    label: 'Brand',
  },
  loginHero: {
    id: 'login-hero',
    location: 'Login page — white lockup (/brand/logo-white.webp)',
    sizePx: 'intrinsic up to 448×144',
    className: 'max-h-36 max-w-[min(100%,28rem)] w-auto',
    label: 'Brand',
  },
  forgotPasswordHero: {
    id: 'forgot-password-hero',
    location: 'Forgot password page — white lockup',
    sizePx: 'intrinsic up to 448×144',
    className: 'max-h-36 max-w-[min(100%,28rem)] w-auto',
    label: 'Brand',
  },
  emptyStateIcon: {
    id: 'empty-state-icon',
    location: 'BrandEmptyState — Templates, Retailers, Analytics',
    sizePx: 'intrinsic up to 192×64',
    className: 'h-16 w-auto max-w-[12rem]',
    label: 'BM',
  },
  topBarOrg: {
    id: 'topbar-org',
    location: 'TopBar — org chip (left)',
    sizePx: 'intrinsic up to 112×36',
    className: 'max-h-8 max-w-full',
    label: 'Org',
  },
  topBarUserMenu: {
    id: 'topbar-user-menu',
    location: 'TopBar — account dropdown trigger',
    sizePx: 'intrinsic up to 40×32',
    className: 'max-h-7 max-w-full',
    label: 'Org',
  },
  retailerCard: {
    id: 'retailer-card',
    location: 'Retailers list — store avatar',
    sizePx: '44×44',
    className: 'h-11 w-11',
    label: 'ST',
  },
  retailerDetail: {
    id: 'retailer-detail',
    location: 'Retailer details — header avatar',
    sizePx: '64×64',
    className: 'h-16 w-16',
    label: 'ST',
  },
  settingsEmpty: {
    id: 'settings-empty',
    location: 'Settings → Brand Assets — empty state',
    sizePx: '80×80',
    className: 'h-20 w-20',
    label: 'BR',
  },
  settingsGridCard: {
    id: 'settings-grid-card',
    location: 'Settings → Brand Assets — grid card (flexible aspect, max-h 176px)',
    sizePx: 'intrinsic (landscape / portrait / square)',
    className: 'max-h-44 max-w-full',
    label: 'Logo',
  },
  settingsPreviewDialog: {
    id: 'settings-preview-dialog',
    location: 'Settings — logo preview dialog (flexible aspect)',
    sizePx: 'intrinsic up to ~70vh',
    className: 'max-h-[min(65vh,26rem)] max-w-full',
    label: 'Logo',
  },
  editorLogoPickerCompact: {
    id: 'editor-logo-picker-compact',
    location: 'Image logo properties panel — logo thumbnails',
    sizePx: '40×40 (in h-10 cell)',
    className: 'h-full w-full',
    label: 'LG',
  },
  editorLogoPickerToolbar: {
    id: 'editor-logo-picker-toolbar',
    location: 'Preview style toolbar — brand logo picker',
    sizePx: '56×56 (in h-14 cell)',
    className: 'h-full w-full',
    label: 'LG',
  },
  canvasLogo: {
    id: 'canvas-logo',
    location: 'Template editor canvas & previews — MFG_LOGO / RET_LOGO placeholders',
    sizePx: 'Dynamic (square, % of canvas; default ~15% side)',
    className: 'h-full w-full',
    label: 'Logo',
  },
} as const satisfies Record<string, LogoPlaceholderSlot>;

export type BrandLogoSlotKey = keyof typeof LOGO_PLACEHOLDER_SLOTS;

const BRAND_VARIANT_TO_SLOT: Record<
  import('@/design-system/brandAssets').BrandLogoVariant,
  BrandLogoSlotKey
> = {
  icon: 'sidebarCollapsed',
  logoWhite: 'sidebarExpanded',
  logoWithName: 'loginHero',
  nameOnly: 'loginHero',
};

export function getBrandLogoPlaceholderSlot(
  variant: import('@/design-system/brandAssets').BrandLogoVariant,
): LogoPlaceholderSlot {
  return LOGO_PLACEHOLDER_SLOTS[BRAND_VARIANT_TO_SLOT[variant]];
}
