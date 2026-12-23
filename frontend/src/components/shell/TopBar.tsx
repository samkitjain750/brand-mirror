import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sun,
  Moon,
  LogOut,
  User,
  ChevronDown,
  Search,
  Menu,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { useShellStore } from '@/store/shellStore';
import { getGlobalSearchConfig } from '@/routes/navigation';
import { authApi } from '@/services';
import { useBrandAssets } from '@/hooks/useBrandAssets';
import { getBrandAssetSrc } from '@/design-system/brandAssets';
import { LogoDisplay } from '@/components/primitives/LogoDisplay';
import { LOGO_PLACEHOLDER_SLOTS } from '@/design-system/logoPlaceholders';
import { isPlatformRole } from '@/types';
import { Button } from '@/components/primitives/Button';
import { SearchInput } from '@/components/primitives/Input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function formatRole(role: string) {
  if (role === 'MANUFACTURER') return 'Manufacturer';
  if (role === 'RETAILER') return 'Retailer';
  if (role === 'SUPER_ADMIN') return 'Super Admin';
  if (role === 'ADMIN') return 'Admin';
  if (role === 'SUPPORT') return 'Support';
  return role;
}

function TopBarActions({
  theme,
  toggleTheme,
  profileLogoUrl,
  orgLogoLabel,
  orgName,
  user,
  navigate,
  setLogoutConfirmOpen,
}: {
  theme: string;
  toggleTheme: () => void;
  profileLogoUrl: string | null | undefined;
  orgLogoLabel: string;
  orgName: string;
  user: ReturnType<typeof useAuthStore.getState>['user'];
  navigate: ReturnType<typeof useNavigate>;
  setLogoutConfirmOpen: (open: boolean) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 sm:gap-1">
      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggleTheme}>
        {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </Button>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-border/60 bg-secondary/50 py-1 pl-1 pr-1.5 transition-colors hover:bg-secondary sm:pr-2"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background/60 px-1">
              <LogoDisplay
                src={profileLogoUrl}
                label={orgLogoLabel}
                alt={orgName}
                layout="intrinsic"
                objectFit="contain"
                className={LOGO_PLACEHOLDER_SLOTS.topBarUserMenu.className}
              />
            </div>
            <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-[200px] rounded-2xl border border-border bg-popover p-1.5 shadow-xl"
          >
            <DropdownMenu.Label className="px-3 py-2 text-xs text-muted-foreground">
              {user?.username}
            </DropdownMenu.Label>
            <DropdownMenu.Item
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm outline-none hover:bg-accent"
              onSelect={() =>
                navigate(
                  user?.role === 'RETAILER'
                    ? '/retailer/profile'
                    : user?.role && isPlatformRole(user.role)
                      ? '/admin/settings'
                      : '/manufacturer/settings',
                )
              }
            >
              <User className="h-4 w-4" /> Profile
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-destructive outline-none hover:bg-destructive/10"
              onSelect={() => setLogoutConfirmOpen(true)}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

export function TopBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, refreshToken } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const globalSearchQuery = useShellStore((s) => s.globalSearchQuery);
  const setGlobalSearchQuery = useShellStore((s) => s.setGlobalSearchQuery);
  const resetGlobalSearch = useShellStore((s) => s.resetGlobalSearch);
  const setMobileNavOpen = useShellStore((s) => s.setMobileNavOpen);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const searchConfig = user ? getGlobalSearchConfig(location.pathname, user.role) : null;

  useEffect(() => {
    resetGlobalSearch();
  }, [location.pathname, resetGlobalSearch]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } finally {
      logout();
      setLogoutConfirmOpen(false);
      setIsLoggingOut(false);
      // Full navigation to the public landing page (e.g. http://localhost:5173/ in dev).
      window.location.replace('/');
    }
  };

  const isPlatformAdmin = user?.role ? isPlatformRole(user.role) : false;
  const orgName =
    user?.manufacturer?.companyName || user?.retailer?.storeName || user?.username || 'Workspace';

  const brandAssets = useBrandAssets();
  const profileInitials = user?.username?.slice(0, 2).toUpperCase() ?? '?';
  const orgLogoLabel = orgName.slice(0, 2).toUpperCase() || profileInitials;
  const profileLogoUrl = isPlatformAdmin
    ? getBrandAssetSrc('logoWithName')
    : user?.role === 'RETAILER'
      ? brandAssets.retailerLogo
      : brandAssets.manufacturerLogo;

  const actionProps = {
    theme,
    toggleTheme,
    profileLogoUrl,
    orgLogoLabel,
    orgName,
    user,
    navigate,
    setLogoutConfirmOpen,
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      {/* Mobile: compact toolbar + optional full-width search row */}
      <div className="flex min-h-14 items-center gap-2 px-3 py-2 md:hidden">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {!searchConfig && (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div
              className="flex h-9 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/25 px-1.5 min-w-9 max-w-[5.5rem]"
              title={orgName}
            >
              <LogoDisplay
                src={profileLogoUrl}
                label={orgLogoLabel}
                alt={orgName}
                layout="intrinsic"
                objectFit="contain"
                className={LOGO_PLACEHOLDER_SLOTS.topBarOrg.className}
              />
            </div>
            <p className="min-w-0 truncate text-sm font-semibold" title={orgName}>
              {orgName}
            </p>
          </div>
        )}

        {searchConfig && <div className="min-w-0 flex-1" />}

        <TopBarActions {...actionProps} />
      </div>

      {searchConfig && (
        <div className="border-t border-border/40 px-3 pb-2.5 pt-0 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <SearchInput
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder={searchConfig.placeholder}
              className="h-10 w-full pl-9 pr-3"
              aria-label={searchConfig.placeholder}
            />
          </div>
        </div>
      )}

      {/* Desktop: single-row layout */}
      <div className="hidden min-h-16 items-center gap-4 px-6 py-2 md:flex">
        <div className="flex min-w-0 max-w-[min(100%,20rem)] items-center gap-2.5 py-0.5 lg:max-w-xs xl:max-w-sm">
          <div
            className="flex h-9 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/25 px-1.5 min-w-9 max-w-[7rem]"
            title={orgName}
          >
            <LogoDisplay
              src={profileLogoUrl}
              label={orgLogoLabel}
              alt={orgName}
              layout="intrinsic"
              objectFit="contain"
              className={LOGO_PLACEHOLDER_SLOTS.topBarOrg.className}
            />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold leading-snug" title={orgName}>
              {orgName}
            </p>
            {user && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">{formatRole(user.role)}</p>
            )}
          </div>
        </div>

        {searchConfig ? (
          <div className="relative mx-auto min-w-0 max-w-xl flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <SearchInput
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder={searchConfig.placeholder}
              className="h-9 w-full pl-9 pr-3"
              aria-label={searchConfig.placeholder}
            />
          </div>
        ) : (
          <div className="min-w-0 flex-1" />
        )}

        <TopBarActions {...actionProps} />
      </div>

      <Dialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <DialogDescription>
              You will be returned to the login screen. Any unsaved work may be lost.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" disabled={isLoggingOut} onClick={() => setLogoutConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={isLoggingOut} onClick={() => void handleLogout()}>
              {isLoggingOut ? 'Signing out...' : 'Sign out'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
