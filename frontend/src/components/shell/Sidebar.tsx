import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useShellStore } from '@/store/shellStore';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ShellNavLinks } from '@/components/shell/ShellNavLinks';
import { useAdminNavBadges } from '@/hooks/useAdminNavBadges';
import { getNavForRole } from '@/routes/navigation';

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const { sidebarCollapsed, toggleSidebar } = useShellStore();
  const badges = useAdminNavBadges(user?.role);

  if (!user) return null;

  return (
    <aside
      className={cn(
        'sidebar-shell relative hidden h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex',
        sidebarCollapsed ? 'sidebar-shell--collapsed' : 'sidebar-shell--expanded',
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center border-b border-sidebar-border/60 px-3',
          sidebarCollapsed ? 'h-14 justify-center' : 'h-24 py-2',
        )}
      >
        {sidebarCollapsed ? (
          <BrandLogo variant="logoWithName" slotKey="sidebarCollapsed" blendOnDark />
        ) : (
          <BrandLogo variant="logoWhite" blendOnDark className="w-full" />
        )}
      </div>

      <ShellNavLinks
        role={user.role}
        collapsed={sidebarCollapsed}
        compact={user.role === 'RETAILER'}
        className="flex-1 overflow-y-auto px-3 py-1 scrollbar-thin"
        badges={badges}
        nav={getNavForRole(user.role)}
      />

      <div className="shrink-0 border-t border-sidebar-border p-2">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex w-full items-center justify-center rounded-xl py-1.5 text-sidebar-muted transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ChevronLeft
            className={cn('h-4 w-4 transition-transform duration-200', sidebarCollapsed && 'rotate-180')}
          />
        </button>
      </div>
    </aside>
  );
}
