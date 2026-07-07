# Language Toggle: Auth + Dashboard Chrome Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate the auth forms (Login, Sign Up) and the app's persistent chrome (Sidebar, BottomNav, Topbar) and Dashboard home page into VIE/EN using the `t()` function from `useLanguage()`.

**Architecture:** Add `auth`, `nav`, and `dashboard` namespaces to the shared `dictionaries.ts` (both `vi` and `en`), then wire `t('namespace.key')` calls into each component, replacing their hardcoded string literals. Second of 6 plans implementing the language-toggle spec (first plan, infrastructure, is complete and merged: `docs/superpowers/plans/2026-07-07-i18n-infrastructure.md`).

**Tech Stack:** Next.js (App Router), TypeScript, React. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, manual reasoning.
- Do NOT add `as const` to the `vi` object in `dictionaries.ts` — it breaks the translation mechanism (verified in Plan A: `en`'s differing string values fail to compile against the literal type `as const` would produce). Add new namespaces as plain object properties, matching the existing `common` namespace's style exactly.
- `useLanguage()` is already available (`src/lib/hooks/use-language.tsx`, from Plan A) — import and call it in each component that needs `t()`.
- Currency/number formatting (`toLocaleString()`, `đ` suffix) does not change with language.
- Firebase SDK error messages (e.g. `err.message` from `signInWithEmailAndPassword`) are third-party text and stay in whatever language Firebase returns them in — only this app's OWN fallback strings (e.g. `'Login failed'`) get translated.

---

### Task 1: Add `auth`, `nav`, `dashboard` namespaces to the dictionary

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `dictionaries.vi.auth`/`dictionaries.en.auth`, `.nav`, `.dashboard` — consumed by Tasks 2-4.

- [ ] **Step 1: Add the namespaces**

In `src/lib/i18n/dictionaries.ts`, add these three top-level keys to BOTH the `vi` object and the `en` object (alongside the existing `common` key — do not remove or restructure `common`):

In `vi`, add:

```ts
  auth: {
    emailOrUsername: 'Email hoặc Tên đăng nhập',
    password: 'Mật khẩu',
    loggingIn: 'Đang đăng nhập...',
    login: 'Đăng nhập',
    loginFailed: 'Đăng nhập thất bại',
    noAccount: 'Chưa có tài khoản?',
    signUpLink: 'Đăng ký',
    restaurantName: 'Tên nhà hàng',
    yourName: 'Tên của bạn',
    email: 'Email',
    creatingAccount: 'Đang tạo tài khoản...',
    signUp: 'Đăng ký',
    signUpFailed: 'Đăng ký thất bại',
    haveAccount: 'Đã có tài khoản?',
    logInLink: 'Đăng nhập',
  },
  nav: {
    dashboard: 'Bảng điều khiển',
    orders: 'Đơn hàng',
    menu: 'Thực đơn',
    tables: 'Bàn',
    inventory: 'Kho hàng',
    reports: 'Báo cáo',
    home: 'Trang chủ',
    stock: 'Kho',
    stats: 'Thống kê',
    team: 'Nhân viên',
    settings: 'Cài đặt',
    logout: 'Đăng xuất',
    adminPortal: 'Cổng quản trị',
  },
  dashboard: {
    dailyRevenue: 'Doanh thu hôm nay',
    totalOrdersToday: 'Tổng đơn hôm nay',
    activeTables: 'Bàn đang hoạt động',
    liveOrders: 'Đơn hàng trực tiếp',
    activeCount: '{{count}} đang xử lý',
    noActiveOrders: 'Không có đơn hàng nào',
    takeout: 'Mang về',
    salesTrendToday: 'Xu hướng doanh thu (Hôm nay)',
    roleAdmin: 'Quản trị viên',
    roleManager: 'Quản lý',
    roleEmployee: 'Nhân viên',
    notifications: 'Thông báo',
    newCount: '{{count}} mới',
    noNotifications: 'Chưa có thông báo nào',
    searchPlaceholder: 'Tìm kiếm...',
  },
```

In `en`, add the matching keys with these values:

```ts
  auth: {
    emailOrUsername: 'Email or Username',
    password: 'Password',
    loggingIn: 'Logging in...',
    login: 'Login',
    loginFailed: 'Login failed',
    noAccount: "Don't have an account?",
    signUpLink: 'Sign up',
    restaurantName: 'Restaurant Name',
    yourName: 'Your Name',
    email: 'Email',
    creatingAccount: 'Creating account...',
    signUp: 'Sign Up',
    signUpFailed: 'Sign up failed',
    haveAccount: 'Already have an account?',
    logInLink: 'Log in',
  },
  nav: {
    dashboard: 'Dashboard',
    orders: 'Orders',
    menu: 'Menu',
    tables: 'Tables',
    inventory: 'Inventory',
    reports: 'Reports',
    home: 'Home',
    stock: 'Stock',
    stats: 'Stats',
    team: 'Team',
    settings: 'Settings',
    logout: 'Logout',
    adminPortal: 'Admin Portal',
  },
  dashboard: {
    dailyRevenue: 'Daily Revenue',
    totalOrdersToday: 'Total Orders (Today)',
    activeTables: 'Active Tables',
    liveOrders: 'Live Orders',
    activeCount: '{{count}} Active',
    noActiveOrders: 'No active orders',
    takeout: 'Takeout',
    salesTrendToday: 'Sales Trend (Today)',
    roleAdmin: 'Admin',
    roleManager: 'Manager',
    roleEmployee: 'Employee',
    notifications: 'Notifications',
    newCount: '{{count}} new',
    noNotifications: 'No notifications yet',
    searchPlaceholder: 'Search...',
  },
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors. If there's a mismatch between `vi`'s and `en`'s key shapes, TypeScript will report it on the `en` object's assignment — fix any reported key before proceeding.

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add auth, nav, dashboard i18n namespaces"
```

---

### Task 2: Translate Login and Sign Up forms

**Files:**
- Modify: `src/components/auth/login-form.tsx`
- Modify: `src/components/auth/signup-form.tsx`

**Interfaces:**
- Consumes: `useLanguage()` (Plan A), `dictionaries.*.auth` (Task 1).

- [ ] **Step 1: Rewrite `LoginForm`**

Replace the full contents of `src/components/auth/login-form.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { resolveLoginIdentifier } from '@/lib/username-auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

export function LoginForm() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  // Navigate only once useAuth's context has actually caught up with the new session
  // (its onAuthStateChanged handler + forced token refresh are async and can take a
  // couple hundred ms) — pushing to /dashboard immediately after signIn resolves races
  // ProtectedRoute, which reads the still-stale (pre-login) `user`/`loading` state and
  // bounces straight back to /login before the context updates.
  useEffect(() => {
    if (submitted && user) {
      router.push('/dashboard');
    }
  }, [submitted, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, resolveLoginIdentifier(identifier), password);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.loginFailed'));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.emailOrUsername')}</label>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.password')}</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? t('auth.loggingIn') : t('auth.login')}
      </button>
      <p className="text-center text-body-md text-text-muted">
        {t('auth.noAccount')}{' '}
        <a href="/signup" className="text-primary font-label-md text-label-md hover:underline">{t('auth.signUpLink')}</a>
      </p>
    </form>
  );
}
```

- [ ] **Step 2: Rewrite `SignUpForm`**

Replace the full contents of `src/components/auth/signup-form.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { registerUser } from '@/lib/auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  // Same race fix as LoginForm: wait for useAuth's context to actually reflect the new
  // session before navigating, rather than pushing immediately after registerUser
  // resolves (which would race ProtectedRoute's stale-context check).
  useEffect(() => {
    if (submitted && user) {
      router.push('/dashboard');
    }
  }, [submitted, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerUser(email, password, displayName, restaurantName);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.signUpFailed'));
      setLoading(false);
    }
  };

  const fields: Array<{ label: string; value: string; setter: (v: string) => void; type: string }> = [
    { label: t('auth.restaurantName'), value: restaurantName, setter: setRestaurantName, type: 'text' },
    { label: t('auth.yourName'), value: displayName, setter: setDisplayName, type: 'text' },
    { label: t('auth.email'), value: email, setter: setEmail, type: 'email' },
    { label: t('auth.password'), value: password, setter: setPassword, type: 'password' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      {fields.map((f) => (
        <div key={f.label}>
          <label className="font-label-md text-label-md text-on-surface-variant">{f.label}</label>
          <input
            type={f.type}
            value={f.value}
            onChange={(e) => f.setter(e.target.value)}
            required
            minLength={f.type === 'password' ? 6 : undefined}
            className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
      ))}
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? t('auth.creatingAccount') : t('auth.signUp')}
      </button>
      <p className="text-center text-body-md text-text-muted">
        {t('auth.haveAccount')}{' '}
        <a href="/login" className="text-primary font-label-md text-label-md hover:underline">{t('auth.logInLink')}</a>
      </p>
      <p className="text-center text-xs text-text-muted">
        Bằng việc đăng ký, bạn đồng ý với{' '}
        <a href="/terms" className="text-primary underline">Điều khoản dịch vụ</a>{' '}
        và{' '}
        <a href="/privacy" className="text-primary underline">Chính sách bảo mật</a>.
      </p>
    </form>
  );
}
```

Note: the final paragraph (ToS/Privacy consent line) is deliberately left untranslated/unchanged in this task — those two legal pages don't have English versions yet (that's Plan F), so linking to them with an English sentence while the pages themselves are Vietnamese-only would be inconsistent. Plan F adds the English consent line alongside the English legal pages.

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`. Visit `/login`, toggle to EN, confirm all labels/button text switch to English (except nothing — there's no Vietnamese-only leftover on this page). Visit `/signup`, toggle to EN, confirm the same, and confirm the ToS/Privacy consent line at the bottom stays in Vietnamese regardless of toggle (expected per the note above).

- [ ] **Step 5: Commit**

```bash
git add src/components/auth/login-form.tsx src/components/auth/signup-form.tsx
git commit -m "feat: translate Login and Sign Up forms"
```

---

### Task 3: Translate Sidebar, BottomNav, Topbar

**Files:**
- Modify: `src/components/layout/sidebar.tsx`
- Modify: `src/components/layout/bottom-nav.tsx`
- Modify: `src/components/layout/topbar.tsx`

**Interfaces:**
- Consumes: `useLanguage()` (Plan A), `dictionaries.*.nav`/`.dashboard` (Task 1).

- [ ] **Step 1: Rewrite `Sidebar`**

Replace the full contents of `src/components/layout/sidebar.tsx`:

```tsx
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
```

- [ ] **Step 2: Rewrite `BottomNav`**

Replace the full contents of `src/components/layout/bottom-nav.tsx`:

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';
import { UserRole } from '@/lib/types';

const NAV_ITEMS: Array<{ href: string; key: string; icon: string; roles: UserRole[] }> = [
  { href: '/dashboard', key: 'home', icon: 'dashboard', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/orders', key: 'orders', icon: 'receipt_long', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/tables', key: 'tables', icon: 'table_restaurant', roles: ['employee', 'manager', 'admin'] },
  { href: '/dashboard/menu', key: 'menu', icon: 'restaurant_menu', roles: ['manager', 'admin'] },
  { href: '/dashboard/inventory', key: 'stock', icon: 'inventory_2', roles: ['manager', 'admin'] },
  { href: '/dashboard/reports', key: 'stats', icon: 'assessment', roles: ['manager', 'admin'] },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLanguage();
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
            <span className="font-label-sm text-label-sm">{t(`nav.${item.key}`)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 3: Rewrite `Topbar`**

Replace the full contents of `src/components/layout/topbar.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useNotifications } from '@/lib/hooks/use-notifications';
import { useLanguage } from '@/lib/hooks/use-language';
import { LanguageToggle } from '@/components/common/language-toggle';

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const ROLE_KEY: Record<string, 'roleAdmin' | 'roleManager' | 'roleEmployee'> = {
  admin: 'roleAdmin',
  manager: 'roleManager',
  employee: 'roleEmployee',
};

export function Topbar({ title = 'Culinary Central' }: {
  title?: string;
}) {
  const { user } = useAuth();
  const { canManage } = useRestaurant();
  const { notifications, unreadCount, markRead } = useNotifications();
  const { t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const router = useRouter();

  const handleNotificationClick = (notificationId: string, orderId: string | null) => {
    markRead(notificationId);
    setShowNotifications(false);
    if (orderId) router.push(`/dashboard/orders/${orderId}`);
  };

  return (
    <header className="flex justify-between items-center w-full h-16 px-gutter-mobile md:px-gutter-desktop sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
      <h2 className="font-headline-md text-headline-md font-bold text-primary">{title}</h2>
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
            placeholder={t('dashboard.searchPlaceholder')}
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <LanguageToggle />
        {canManage && (
          <div className="relative">
            <button
              onClick={() => setShowNotifications((v) => !v)}
              className="tap-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container rounded-full relative"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full"></span>
              )}
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-[55]" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto bg-surface-card border border-border-subtle rounded-xl shadow-lg z-[60]">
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
                        <p className="text-label-sm text-text-muted mt-1">{timeAgo(n.createdAt)}</p>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}
        <div className="flex items-center gap-3 pl-4 border-l border-border-subtle">
          <div className="text-right hidden sm:block">
            <p className="font-label-md text-label-md text-on-surface">{t(`dashboard.${ROLE_KEY[user?.role || 'employee']}`)}</p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary font-bold">
            {user?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
          </div>
        </div>
      </div>
    </header>
  );
}
```

Note: `searchPlaceholder` prop is removed from `Topbar`'s props (it was only ever used with its default value `'Search...'` — grep confirms no caller passes a custom `searchPlaceholder`), replaced with the translated `dashboard.searchPlaceholder` directly. The `title` prop stays (still defaults to `'Culinary Central'`, a brand name — not translated, same treatment as "RestaurantHub" elsewhere). The role label previously used CSS `capitalize` on the raw role string (`user?.role`) — replaced with an explicit `ROLE_KEY` lookup into translated labels, so `capitalize` is no longer needed (removed from that `<p>`'s className).

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Manually verify**

Run `npm run dev`, sign in, toggle EN/VIE. Confirm Sidebar, BottomNav (mobile width), and Topbar (search placeholder, notifications panel, role label) all switch language. Confirm the notification badge count and "time ago" timestamps still display correctly (these aren't translated, by design — `timeAgo` producing "3m ago" in English regardless of toggle is an accepted, out-of-scope simplification; only the label strings around it are translated).

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/sidebar.tsx src/components/layout/bottom-nav.tsx src/components/layout/topbar.tsx
git commit -m "feat: translate Sidebar, BottomNav, Topbar"
```

---

### Task 4: Translate Dashboard home page

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/components/dashboard/live-orders-panel.tsx`
- Modify: `src/components/dashboard/sales-trend-chart.tsx`

**Interfaces:**
- Consumes: `useLanguage()` (Plan A), `dictionaries.*.dashboard` (Task 1).

- [ ] **Step 1: Update `DashboardPage`**

In `src/app/dashboard/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `DashboardPage`, add the hook call alongside the existing ones:

```tsx
  const { t } = useLanguage();
```

Replace the three `MetricCard` `label` props:

```tsx
        <MetricCard
          label={t('dashboard.dailyRevenue')}
          value={`${dailyRevenue.toLocaleString()}đ`}
          icon="payments"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
        />
        <MetricCard
          label={t('dashboard.totalOrdersToday')}
          value={String(todaysOrders.length)}
          icon="receipt_long"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
        />
        <MetricCard
          label={t('dashboard.activeTables')}
          value={`${occupiedCount}/${totalCount}`}
          icon="table_restaurant"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
          footer={
```

(The `footer` prop's contents — the progress bar `<div>` — are unchanged, no text in it.)

- [ ] **Step 2: Update `LiveOrdersPanel`**

In `src/components/dashboard/live-orders-panel.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `LiveOrdersPanel`, add:

```tsx
  const { t } = useLanguage();
```

Replace these three spots:

```tsx
        <h4 className="font-headline-md text-headline-md">{t('dashboard.liveOrders')}</h4>
        <span className="px-2 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm">
          {t('dashboard.activeCount', { count: active.length })}
        </span>
```

```tsx
          <p className="text-center text-text-muted py-8">{t('dashboard.noActiveOrders')}</p>
```

```tsx
                    <h5 className="font-label-md text-label-md">{order.tableLabel || t('dashboard.takeout')}</h5>
```

- [ ] **Step 3: Update `SalesTrendChart`**

In `src/components/dashboard/sales-trend-chart.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `SalesTrendChart`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
      <h4 className="font-headline-md text-headline-md mb-6">{t('dashboard.salesTrendToday')}</h4>
```

The `HOUR_LABELS` array (`'12 AM'`, `'2 AM'`, etc., added in an earlier fix to this file) is left untranslated — these are time-of-day labels using the internationally-recognized AM/PM format already used elsewhere in this app's timestamps, not sentence-level UI copy.

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Manually verify**

Run `npm run dev`, visit `/dashboard`, toggle EN/VIE. Confirm the three metric card labels, "Live Orders" panel header + active count + empty state + "Takeout" fallback, and "Sales Trend (Today)" chart title all switch language.

- [ ] **Step 6: Commit**

```bash
git add src/app/dashboard/page.tsx src/components/dashboard/live-orders-panel.tsx src/components/dashboard/sales-trend-chart.tsx
git commit -m "feat: translate Dashboard home page"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manual walkthrough: toggle to EN on `/login`, `/signup`, then sign in and toggle on `/dashboard` — confirm every string covered by this plan (auth forms, sidebar, bottom nav, topbar, dashboard home) is in English, and toggling back to VIE restores the original Vietnamese/English mix as it was before Plan A (i.e., VIE is a faithful match to the app's pre-existing default text, since this plan's `vi` translations were written from the current hardcoded English source, and the topbar/sidebar labels were previously English-only, now properly Vietnamese for the first time under the VIE setting).
