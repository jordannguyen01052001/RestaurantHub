'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { UserRole } from '@/lib/types';

const NAV_ITEMS: Array<{ href: string; label: string; icon: string; roles: UserRole[] }> = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/orders', label: 'Orders', icon: 'receipt_long', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/menu', label: 'Menu', icon: 'restaurant_menu', roles: ['manager', 'admin'] },
  { href: '/dashboard/tables', label: 'Tables', icon: 'table_restaurant', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/inventory', label: 'Inventory', icon: 'inventory_2', roles: ['manager', 'admin'] },
  { href: '/dashboard/reports', label: 'Reports', icon: 'assessment', roles: ['manager', 'admin'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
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
          <p className="font-label-sm text-label-sm text-on-surface-variant">Admin Portal</p>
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
                <span className="font-label-md text-label-md">{item.label}</span>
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
                <span className="font-label-md text-label-md">Team</span>
              </Link>
              <Link
                href="/dashboard/settings"
                className="flex items-center gap-base px-gutter-desktop py-3 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-lg"
              >
                <span className="material-symbols-outlined">settings</span>
                <span className="font-label-md text-label-md">Settings</span>
              </Link>
            </>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-base px-gutter-desktop py-3 text-error hover:bg-surface-container-high transition-colors rounded-lg"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-label-md text-label-md">Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
