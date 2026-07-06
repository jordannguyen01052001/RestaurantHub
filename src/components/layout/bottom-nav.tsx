'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { UserRole } from '@/lib/types';

const NAV_ITEMS: Array<{ href: string; label: string; icon: string; roles: UserRole[] }> = [
  { href: '/dashboard', label: 'Home', icon: 'dashboard', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/orders', label: 'Orders', icon: 'receipt_long', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/tables', label: 'Tables', icon: 'table_restaurant', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/menu', label: 'Menu', icon: 'restaurant_menu', roles: ['manager', 'admin'] },
  { href: '/dashboard/inventory', label: 'Stock', icon: 'inventory_2', roles: ['manager', 'admin'] },
  { href: '/dashboard/reports', label: 'Stats', icon: 'assessment', roles: ['manager', 'admin'] },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const role = user?.role || 'employee';
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-16 bg-surface/90 backdrop-blur-md border-t border-border-subtle px-2 md:hidden">
      {visibleItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center transition-all active:scale-95 ${
              active ? 'text-primary font-bold' : 'text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span className="font-label-sm text-label-sm">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
