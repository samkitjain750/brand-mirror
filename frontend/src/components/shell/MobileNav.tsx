import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ShellNavLinks } from '@/components/shell/ShellNavLinks';
import { useAdminNavBadges } from '@/hooks/useAdminNavBadges';
import { useAuthStore } from '@/store/authStore';
import { useShellStore } from '@/store/shellStore';

export function MobileNav() {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const mobileNavOpen = useShellStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useShellStore((s) => s.setMobileNavOpen);
  const badges = useAdminNavBadges(user?.role);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname, setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileNavOpen, setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileNavOpen]);

  if (!user || !mobileNavOpen) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation menu"
        className="mobile-nav-overlay fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] md:hidden"
        onClick={() => setMobileNavOpen(false)}
      />
      <aside className="mobile-nav-panel fixed inset-y-0 left-0 z-50 flex w-[min(100vw-3rem,18rem)] flex-col border-r border-sidebar-border bg-sidebar shadow-2xl md:hidden">
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border/60 px-4">
          <BrandLogo variant="logoWhite" blendOnDark className="max-h-10 max-w-[10rem]" />
          <button
            type="button"
            aria-label="Close menu"
            className="rounded-lg p-2 text-sidebar-foreground hover:bg-secondary"
            onClick={() => setMobileNavOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          <ShellNavLinks
            role={user.role}
            compact={user.role === 'RETAILER'}
            onNavigate={() => setMobileNavOpen(false)}
            badges={badges}
          />
        </div>
      </aside>
    </>
  );
}
