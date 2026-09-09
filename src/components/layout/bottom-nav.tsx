'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';
import { PRIMARY_NAV_ITEMS } from '@/lib/nav-config';

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLanguage();
  const role = user?.role || 'employee';
  const visibleItems = PRIMARY_NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex items-center h-16 bg-surface/90 backdrop-blur-md border-t border-border-subtle px-1 md:hidden">
      {visibleItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
              active ? 'text-primary font-bold' : 'text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
            <span className="font-label-sm text-label-sm w-full text-center truncate leading-tight px-0.5">
              {t(item.i18nKey)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
