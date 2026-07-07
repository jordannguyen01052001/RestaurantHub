'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';
import { UserRole } from '@/lib/types';

const NAV_ITEMS: Array<{ href: string; key: string; icon: string; roles: UserRole[] }> = [
  { href: '/dashboard', key: 'dashboard', icon: 'dashboard', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/orders', key: 'orders', icon: 'receipt_long', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/menu', key: 'menu', icon: 'restaurant_menu', roles: ['manager', 'admin'] },
  { href: '/dashboard/tables', key: 'tables', icon: 'table_restaurant', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/inventory', key: 'inventory', icon: 'inventory_2', roles: ['manager', 'admin'] },
  { href: '/dashboard/reports', key: 'reports', icon: 'assessment', roles: ['manager', 'admin'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();
  const role = user?.role || 'employee';
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 hidden md:flex flex-col bg-surface border-r border-border-subtle z-50">
      <div className="flex flex-col h-full py-gutter-desktop">
        <div className="px-gutter-desktop mb-8">
          <h1 className="font-headline-md text-headline-md font-bold text-primary">RestaurantHub</h1>
          <p className="font-label-sm text-label-sm text-on-surface-variant">{t('nav.adminPortal')}</p>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          {visibleItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-base px-gutter-desktop py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span className="font-label-md text-label-md">{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="px-4 mt-auto border-t border-border-subtle pt-4 space-y-1">
          {role === 'admin' && (
            <>
              <Link
                href="/dashboard/team"
                className="flex items-center gap-base px-gutter-desktop py-3 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-lg"
              >
                <span className="material-symbols-outlined">groups</span>
                <span className="font-label-md text-label-md">{t('nav.team')}</span>
              </Link>
              <Link
                href="/dashboard/settings"
                className="flex items-center gap-base px-gutter-desktop py-3 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-lg"
              >
                <span className="material-symbols-outlined">settings</span>
                <span className="font-label-md text-label-md">{t('nav.settings')}</span>
              </Link>
            </>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-base px-gutter-desktop py-3 text-error hover:bg-surface-container-high transition-colors rounded-lg"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-label-md text-label-md">{t('nav.logout')}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
