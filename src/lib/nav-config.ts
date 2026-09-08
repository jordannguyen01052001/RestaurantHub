import { UserRole } from '@/lib/types';

export type NavItem = {
  href: string;
  i18nKey: string;
  icon: string;
  roles: UserRole[];
};

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', i18nKey: 'nav.dashboard', icon: 'dashboard', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/orders', i18nKey: 'nav.orders', icon: 'receipt_long', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/tables', i18nKey: 'nav.tables', icon: 'table_restaurant', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/menu', i18nKey: 'nav.menu', icon: 'restaurant_menu', roles: ['manager', 'admin'] },
  { href: '/dashboard/inventory', i18nKey: 'nav.inventory', icon: 'inventory_2', roles: ['manager', 'admin'] },
  { href: '/dashboard/reports', i18nKey: 'nav.reports', icon: 'assessment', roles: ['manager', 'admin'] },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  { href: '/dashboard/team', i18nKey: 'nav.team', icon: 'groups', roles: ['admin'] },
  { href: '/dashboard/settings', i18nKey: 'nav.settings', icon: 'settings', roles: ['admin'] },
];

const ALL_NAV_ITEMS = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export function getNavTitleKey(pathname: string): string | undefined {
  const match = ALL_NAV_ITEMS.find((item) =>
    item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)
  );
  return match?.i18nKey;
}
