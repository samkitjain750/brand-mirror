import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { getNavForRole, type NavItem } from '@/routes/navigation';
import type { Role } from '@/types';

type ShellNavLinksProps = {
  role: Role;
  collapsed?: boolean;
  compact?: boolean;
  onNavigate?: () => void;
  className?: string;
  badges?: Record<string, number>;
  nav?: NavItem[];
};

export function ShellNavLinks({
  role,
  collapsed = false,
  compact = false,
  onNavigate,
  className,
  badges = {},
  nav: navOverride,
}: ShellNavLinksProps) {
  const location = useLocation();
  const nav = navOverride ?? getNavForRole(role);
  const isRetailer = role === 'RETAILER';

  return (
    <nav className={cn('space-y-0.5', className)}>
      {nav.map((item) => {
        const Icon = item.icon;
        const badge = badges[item.href] ?? item.badge;
        const active =
          location.pathname === item.href ||
          (item.href !== '/manufacturer/dashboard' &&
            item.href !== '/retailer/dashboard' &&
            item.href !== '/admin/dashboard' &&
            location.pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            to={item.href}
            title={collapsed ? item.label : undefined}
            onClick={onNavigate}
            className={cn(
              'group relative flex items-center font-medium transition-colors',
              compact || isRetailer
                ? 'h-11 gap-2 rounded-lg px-2.5 text-[16px] leading-none'
                : 'gap-3 rounded-xl px-3 py-2.5 text-sm',
              collapsed && 'justify-center px-2',
              active
                ? 'bg-primary/15 text-primary'
                : 'text-sidebar-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            <Icon className={cn('relative shrink-0', compact || isRetailer ? 'h-4 w-4' : 'h-[18px] w-[18px]')} />
            {!collapsed && <span className="relative truncate">{item.label}</span>}
            {!collapsed && badge != null && badge > 0 && (
              <span className="relative ml-auto rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-primary">
                {badge > 99 ? '99+' : badge}
              </span>
            )}
            {collapsed && badge != null && badge > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" aria-hidden />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
