'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { useTables } from '@/lib/hooks/use-tables';
import { useMenus } from '@/lib/hooks/use-menus';
import { useNotifications } from '@/lib/hooks/use-notifications';
import { useLanguage } from '@/lib/hooks/use-language';
import { LanguageToggle } from '@/components/common/language-toggle';
import { SECONDARY_NAV_ITEMS, getNavTitleKey } from '@/lib/nav-config';
import Link from 'next/link';

function timeAgo(date: Date, t: (key: string, params?: Record<string, string | number>) => string): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return t('dashboard.justNow');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t('dashboard.minutesAgo', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('dashboard.hoursAgo', { count: hours });
  return t('dashboard.daysAgo', { count: Math.floor(hours / 24) });
}

const ROLE_KEY: Record<string, 'roleAdmin' | 'roleManager' | 'roleEmployee'> = {
  admin: 'roleAdmin',
  manager: 'roleManager',
  employee: 'roleEmployee',
};

export function Topbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { canManage } = useRestaurant();
  const { restaurant } = useRestaurantSettings();
  const { tables } = useTables();
  const { menus } = useMenus();
  const { notifications, unreadCount, markRead } = useNotifications();
  const { t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const [notificationAnchor, setNotificationAnchor] = useState<React.CSSProperties>({ top: 64, right: 8 });
  const [profileAnchor, setProfileAnchor] = useState<React.CSSProperties>({ top: 64, right: 8 });

  const anchorBelow = (rect: DOMRect): React.CSSProperties => {
    const margin = 8;
    return {
      top: Math.min(rect.bottom + margin, window.innerHeight - margin),
      right: Math.max(window.innerWidth - rect.right, margin),
    };
  };

  useLayoutEffect(() => {
    if (showNotifications && notificationButtonRef.current) {
      setNotificationAnchor(anchorBelow(notificationButtonRef.current.getBoundingClientRect()));
    }
  }, [showNotifications]);

  useLayoutEffect(() => {
    if (showProfileMenu && profileButtonRef.current) {
      setProfileAnchor(anchorBelow(profileButtonRef.current.getBoundingClientRect()));
    }
  }, [showProfileMenu]);

  const titleKey = getNavTitleKey(pathname);
  const title = titleKey ? t(titleKey) : t('nav.appName');
  const visibleSecondaryItems = SECONDARY_NAV_ITEMS.filter((item) => item.roles.includes(user?.role || 'employee'));

  const searchResults = searchQuery.trim()
    ? {
        tables: tables.filter((tb) => tb.label.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5),
        dishes: menus.filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5),
      }
    : null;

  const isOpenNow = (() => {
    const { openTime, closeTime } = restaurant?.settings ?? {};
    if (!openTime || !closeTime) return null;
    const now = new Date();
    const [oh, om] = openTime.split(':').map(Number);
    const [ch, cm] = closeTime.split(':').map(Number);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const openMinutes = oh * 60 + om;
    const closeMinutes = ch * 60 + cm;
    if (closeMinutes <= openMinutes) {
      // Overnight-spanning hours (e.g. 18:00–02:00)
      return nowMinutes >= openMinutes || nowMinutes < closeMinutes;
    }
    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  })();

  const handleNotificationClick = (notificationId: string, orderId: string | null) => {
    markRead(notificationId);
    setShowNotifications(false);
    if (orderId) router.push(`/dashboard/orders/${orderId}`);
  };

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  return (
    <header className="flex justify-between items-center w-full h-16 px-gutter-mobile md:px-gutter-desktop sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
      <div className="flex items-center gap-3 min-w-0">
        <h2 className="font-headline text-headline-md font-bold text-primary whitespace-nowrap truncate">{title}</h2>
        {restaurant?.name && (
          <span className="hidden md:inline text-body-sm text-on-surface-variant">{restaurant.name}</span>
        )}
        {isOpenNow !== null && (
          <span className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label-sm text-label-sm ${isOpenNow ? 'bg-secondary-container text-secondary' : 'bg-error-container text-error'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isOpenNow ? 'bg-secondary animate-pulse' : 'bg-error'}`} />
            {isOpenNow ? t('dashboard.openNow') : t('dashboard.closedNow')}
          </span>
        )}
      </div>
      <div className="hidden md:flex items-center flex-1 min-w-0 max-w-[220px] lg:max-w-xs xl:max-w-md mx-4 lg:mx-6 xl:mx-8 relative">
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
            placeholder={t('dashboard.searchPlaceholder')}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {searchResults && (searchResults.tables.length > 0 || searchResults.dishes.length > 0) && (
          <div className="absolute top-full mt-2 w-full bg-surface-card border border-border-subtle rounded-xl shadow-lg z-[60] overflow-hidden">
            {searchResults.tables.map((tb) => (
              <Link
                key={tb.id}
                href="/dashboard/tables"
                onClick={() => setSearchQuery('')}
                className="block px-4 py-2 hover:bg-surface-container-low text-body-md text-on-surface"
              >
                {t('dashboard.searchTableResult', { label: tb.label })}
              </Link>
            ))}
            {searchResults.dishes.map((m) => (
              <Link
                key={m.id}
                href="/dashboard/menu"
                onClick={() => setSearchQuery('')}
                className="block px-4 py-2 hover:bg-surface-container-low text-body-md text-on-surface"
              >
                {t('dashboard.searchDishResult', { name: m.name })}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4">
        <LanguageToggle />
        {canManage && (
          <div className="relative">
            <button
              ref={notificationButtonRef}
              onClick={() => setShowNotifications((v) => !v)}
              className="tap-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container rounded-full relative"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full"></span>
              )}
            </button>

            {showNotifications && createPortal(
              <>
                <div className="fixed inset-0 z-[55]" onClick={() => setShowNotifications(false)} />
                <div
                  style={notificationAnchor}
                  className="fixed w-80 max-w-[calc(100vw-1rem)] max-h-96 overflow-y-auto bg-surface-card border border-border-subtle rounded-xl shadow-lg z-[60]"
                >
                  <div className="p-3 border-b border-border-subtle flex justify-between items-center">
                    <span className="font-label-md text-label-md">{t('dashboard.notifications')}</span>
                    {unreadCount > 0 && (
                      <span className="font-label-sm text-label-sm text-primary">{t('dashboard.newCount', { count: unreadCount })}</span>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-center py-8 text-text-muted text-label-sm">{t('dashboard.noNotifications')}</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => handleNotificationClick(n.id, n.orderId)}
                        className={`w-full text-left px-4 py-3 border-b border-border-subtle last:border-0 hover:bg-surface-container-low transition-colors ${
                          !n.read ? 'bg-primary-fixed/30' : ''
                        }`}
                      >
                        <p className="text-body-md text-on-surface">{n.message}</p>
                        <p className="text-label-sm text-text-muted mt-1">{timeAgo(n.createdAt, t)}</p>
                      </button>
                    ))
                  )}
                </div>
              </>,
              document.body
            )}
          </div>
        )}
        <div className="relative">
          <button
            ref={profileButtonRef}
            onClick={() => setShowProfileMenu((v) => !v)}
            className="flex items-center gap-3 pl-4 border-l border-border-subtle"
          >
            <div className="text-right hidden sm:block min-w-0">
              <p className="font-label-md text-label-md text-on-surface whitespace-nowrap">{t(`dashboard.${ROLE_KEY[user?.role || 'employee']}`)}</p>
              <p className="font-label-sm text-label-sm text-on-surface-variant truncate max-w-[160px]" title={user?.email}>{user?.email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container font-bold">
              {user?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
            </div>
          </button>

          {showProfileMenu && createPortal(
            <>
              <div className="fixed inset-0 z-[55]" onClick={() => setShowProfileMenu(false)} />
              <div
                style={profileAnchor}
                className="fixed w-56 bg-surface-card border border-border-subtle rounded-xl shadow-lg z-[60] overflow-hidden"
              >
                {visibleSecondaryItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-base px-4 py-3 text-on-surface-variant hover:bg-surface-container-low transition-colors"
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span className="font-label-md text-label-md">{t(item.i18nKey)}</span>
                  </Link>
                ))}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-base px-4 py-3 text-error hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined">logout</span>
                  <span className="font-label-md text-label-md">{t('nav.logout')}</span>
                </button>
              </div>
            </>,
            document.body
          )}
        </div>
      </div>
    </header>
  );
}
