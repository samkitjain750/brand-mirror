import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Layers,
  Users,
  BarChart3,
  User,
  Building2,
  Store,
  ScrollText,
  LifeBuoy,
  UserSearch,
  Presentation,
} from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

export const manufacturerNav: NavItem[] = [
  { label: 'Dashboard', href: '/manufacturer/dashboard', icon: LayoutDashboard },
  { label: 'Templates', href: '/manufacturer/templates', icon: Layers },
  { label: 'Retailers', href: '/manufacturer/retailers', icon: Users },
  { label: 'Analytics', href: '/manufacturer/analytics', icon: BarChart3 },
  { label: 'Profile', href: '/manufacturer/settings', icon: User },
];

export const retailerNav: NavItem[] = [
  { label: 'Dashboard', href: '/retailer/dashboard', icon: LayoutDashboard },
  { label: 'Templates', href: '/retailer/templates', icon: Layers },
  { label: 'Store Profile', href: '/retailer/profile', icon: User },
];

export const adminNav: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Manufacturers', href: '/admin/manufacturers', icon: Building2 },
  { label: 'Retailers', href: '/admin/retailers', icon: Store },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Exhibition leads', href: '/admin/leads', icon: UserSearch },
  { label: 'Demo requests', href: '/admin/demo-requests', icon: Presentation },
  { label: 'Audit logs', href: '/admin/audit', icon: ScrollText },
  { label: 'Support', href: '/admin/support', icon: LifeBuoy },
  { label: 'Profile', href: '/admin/settings', icon: User },
];

export function getNavForRole(role: Role): NavItem[] {
  switch (role) {
    case 'MANUFACTURER':
      return manufacturerNav;
    case 'RETAILER':
      return retailerNav;
    case 'SUPER_ADMIN':
    case 'ADMIN':
    case 'SUPPORT':
      return adminNav;
    default:
      return [];
  }
}

export function getPageTitle(pathname: string, role: Role): string {
  const nav = getNavForRole(role);
  const match = nav.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (match) return match.label;
  if (pathname.includes('/editor')) return 'Template Editor';
  if (pathname.startsWith('/admin/manufacturers/')) return 'Manufacturer';
  return 'Dashboard';
}

/** Manufacturer pages that render their own page title in the content area. */
const MANUFACTURER_PAGES_WITH_OWN_HEADER = [
  '/manufacturer/templates',
  '/manufacturer/retailers',
  '/manufacturer/analytics',
  '/manufacturer/settings',
];

const ADMIN_PAGES_WITH_OWN_HEADER = [
  '/admin/manufacturers',
  '/admin/retailers',
  '/admin/analytics',
  '/admin/leads',
  '/admin/demo-requests',
  '/admin/audit',
  '/admin/support',
];

export function manufacturerPageHasOwnHeader(pathname: string): boolean {
  return MANUFACTURER_PAGES_WITH_OWN_HEADER.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
}

export function adminPageHasOwnHeader(pathname: string): boolean {
  return ADMIN_PAGES_WITH_OWN_HEADER.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
}

export type GlobalSearchScope = 'templates' | 'retailers' | 'retailer-templates';

export function getGlobalSearchConfig(
  pathname: string,
  role: Role,
): { scope: GlobalSearchScope; placeholder: string } | null {
  if (role === 'MANUFACTURER') {
    if (pathname === '/manufacturer/templates' || pathname.startsWith('/manufacturer/templates/')) {
      return { scope: 'templates', placeholder: 'Search templates…' };
    }
    if (pathname === '/manufacturer/retailers' || pathname.startsWith('/manufacturer/retailers/')) {
      return { scope: 'retailers', placeholder: 'Search retailers…' };
    }
  }
  return null;
}
