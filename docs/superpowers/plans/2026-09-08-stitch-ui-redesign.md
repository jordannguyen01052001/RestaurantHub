# Stitch-driven UI Redesign & Nav/Header Sync Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the sidebar/bottom-nav/header desync bug and bring the whole dashboard UI in line with the "Warm Culinary Hub" Stitch design system.

**Architecture:** Phase 1 (Tasks 1-5) is a mechanical, low-risk foundation fix: design tokens, a single shared nav config consumed by both Sidebar and BottomNav, and a dynamic Topbar title. Phase 2 (Tasks 6-14) rebuilds each dashboard page's markup against its corresponding Stitch screen, one page per task, each independently shippable and visually verifiable via the dev server.

**Tech Stack:** Next.js App Router, React client components, Tailwind CSS, Firebase (Firestore/Auth), custom `useLanguage`/`useAuth` hooks. No test runner exists in this repo (`package.json` has no `test` script) — verification is `npm run lint`, `npm run build`, and manual dev-server checks against the Stitch screenshot for each page.

**Spec:** `docs/superpowers/specs/2026-09-08-stitch-ui-redesign-design.md`

## Global Constraints

- Stitch project: `projects/8186295730265434671` ("Restaurant App Login Redesign"). Design system asset: `assets/833a5183e7894844a2874544ad63a12d` ("Warm Culinary Hub").
- Do not rename existing Tailwind typography token names (`headline-lg`, `body-md`, `label-md`, etc.) — they have 200+ usages across the codebase. Only add new tokens and update color/radius/spacing values in Task 1. Per-page typography adjustments happen locally in each Phase 2 task, verified visually one page at a time.
- Every dashboard page is a client component (`'use client'`) using `useLanguage()` for i18n and role-gating hooks (`useAuth`, `useRestaurant`). Follow this existing pattern — do not convert to server components.
- `UserRole = 'admin' | 'manager' | 'employee'` (`src/lib/types/user.ts`).
- To fetch a Stitch screen's current HTML/screenshot at execution time (download URLs expire), call the `mcp__stitch__get_screen` tool with the stable `name` given in each task — do not reuse any download URL from this plan or from prior conversation output.
- Vietnamese is the primary/default language (`vi` object in `src/lib/i18n/dictionaries.ts`); every new UI string needs both `vi` and `en` entries, added in the same position in both objects (the `en` object's shape must satisfy `typeof vi`).

---

## Phase 1: Foundation (design tokens + nav/header sync fix)

### Task 1: Update design tokens to match the Warm Culinary Hub system

**Files:**
- Modify: `tailwind.config.js`
- Modify: `src/styles/globals.css`

**Interfaces:**
- Produces: new Tailwind color tokens (`secondary-container`, `on-secondary-container`, `tertiary`, `on-tertiary`, `tertiary-container`, `on-tertiary-container`, `inverse-surface`, `inverse-on-surface`, `inverse-primary`, `outline`, `outline-variant`, `surface-dim`, `surface-tint`, `surface-container-lowest`, `on-error-container`), updated values for existing color tokens, updated `borderRadius` scale, new spacing tokens (`sidebar-width`, `gutter-menu-grid`, `table-card-min-size`), new `fontFamily.headline` (Plus Jakarta Sans). Later tasks (Task 3 onward) consume these.

- [ ] **Step 1: Replace the `colors` block in `tailwind.config.js`**

Replace the existing `colors: { ... }` object (lines 9-41) with:

```js
      colors: {
        primary: '#a73400',
        'primary-container': '#cb4914',
        'primary-fixed': '#ffdbcf',
        'primary-fixed-dim': '#ffb59c',
        'on-primary': '#ffffff',
        'on-primary-container': '#fffbff',
        'on-primary-fixed': '#390c00',
        'inverse-primary': '#ffb59c',
        secondary: '#2b6a46',
        'secondary-container': '#aff2c4',
        'on-secondary': '#ffffff',
        'on-secondary-container': '#31704c',
        tertiary: '#7f5300',
        'tertiary-container': '#a06900',
        'on-tertiary': '#ffffff',
        'on-tertiary-container': '#fffbff',
        background: '#fff8f6',
        'on-background': '#201a18',
        surface: '#fff8f6',
        'surface-bright': '#fff8f6',
        'surface-dim': '#e4d7d4',
        'surface-tint': '#ab3600',
        'surface-card': '#ffffff',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#fef1ed',
        'surface-container': '#f8ebe8',
        'surface-container-high': '#f2e6e2',
        'surface-container-highest': '#ece0dc',
        'on-surface': '#201a18',
        'on-surface-variant': '#594139',
        'inverse-surface': '#362f2d',
        'inverse-on-surface': '#fbeeea',
        outline: '#8d7168',
        'outline-variant': '#e1bfb5',
        'border-subtle': '#e1bfb5',
        'text-main': '#201a18',
        'text-muted': '#594139',
        error: '#ba1a1a',
        'on-error': '#ffffff',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
        'status-pending': '#d9531e',
        'status-preparing': '#d9931e',
        'status-ready': '#2f6e4a',
        'status-paid': '#241e1c',
        'status-overdue': '#ba1a1a',
      },
```

- [ ] **Step 2: Replace `borderRadius` and `spacing` blocks in `tailwind.config.js`**

Replace `borderRadius: { ... }` (previously lines 42-47) with:

```js
      borderRadius: {
        DEFAULT: '0.5rem',
        lg: '1rem',
        xl: '1.5rem',
        full: '9999px',
      },
```

Add these keys to the existing `spacing: { ... }` object (do not remove the existing `base`, `tap-target`, `gutter-mobile`, `gutter-desktop`, `margin-edge`, `stack-*` entries):

```js
        'sidebar-width': '240px',
        'gutter-menu-grid': '1.25rem',
        'table-card-min-size': '140px',
```

- [ ] **Step 3: Add the headline font family in `tailwind.config.js`**

Replace `fontFamily: { sans: ['Inter', 'sans-serif'] }` with:

```js
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        headline: ['Plus Jakarta Sans', 'sans-serif'],
      },
```

Leave the `fontSize` block untouched — per Global Constraints, existing typography tokens are not renamed or resized in this task.

- [ ] **Step 4: Load Plus Jakarta Sans and update the scrollbar thumb color in `src/styles/globals.css`**

Add after the `@tailwind utilities;` line:

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
```

Update the scrollbar thumb rule to use the new outline-variant tone instead of the old hardcoded hex:

```css
::-webkit-scrollbar-thumb { background: #e1bfb5; border-radius: 10px; }
```

- [ ] **Step 5: Verify**

Run: `npm run lint`
Expected: no new errors (JS/CSS syntax only — this task has no component logic to unit test).

Run: `npm run dev`, open `/dashboard` in a browser. Expected: page still renders (no crashed build), background/surface now read as warm ivory instead of cool gray, primary buttons/accents read as terracotta instead of the old rust-orange.

- [ ] **Step 6: Commit**

```bash
git add tailwind.config.js src/styles/globals.css
git commit -m "feat: align design tokens with Warm Culinary Hub Stitch system

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 2: Create the shared nav config and clean up duplicate dictionary keys

**Files:**
- Create: `src/lib/nav-config.ts`
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `NavItem` type, `PRIMARY_NAV_ITEMS: NavItem[]`, `SECONDARY_NAV_ITEMS: NavItem[]`, `getNavTitleKey(pathname: string): string | undefined` — consumed by Task 3 (Sidebar), Task 4 (BottomNav), Task 5 (Topbar).

- [ ] **Step 1: Create `src/lib/nav-config.ts`**

```ts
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
```

- [ ] **Step 2: Remove the duplicate `nav.home`, `nav.stock`, `nav.stats` keys from both dictionaries**

In `src/lib/i18n/dictionaries.ts`, in the `vi` object's `nav` block, delete these three lines:

```
    home: 'Trang chủ',
    stock: 'Kho',
    stats: 'Thống kê',
```

In the `en` object's `nav` block, delete the matching three lines:

```
    home: 'Home',
    stock: 'Stock',
    stats: 'Stats',
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit`
Expected: no errors (confirms `en`'s `nav` object still satisfies `typeof vi`'s `nav` shape after removing the same three keys from both).

Run: `npm run lint`
Expected: no new errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/nav-config.ts src/lib/i18n/dictionaries.ts
git commit -m "feat: add shared nav config, remove duplicate nav dictionary keys

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 3: Rebuild Sidebar from the shared nav config

**Files:**
- Modify: `src/components/layout/sidebar.tsx`

**Interfaces:**
- Consumes: `PRIMARY_NAV_ITEMS`, `SECONDARY_NAV_ITEMS` from `@/lib/nav-config` (Task 2).

- [ ] **Step 1: Replace the hardcoded `NAV_ITEMS` array and render logic**

Replace lines 1-89 of `src/components/layout/sidebar.tsx` with:

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';
import { PRIMARY_NAV_ITEMS, SECONDARY_NAV_ITEMS } from '@/lib/nav-config';

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();
  const role = user?.role || 'employee';
  const visibleItems = PRIMARY_NAV_ITEMS.filter((item) => item.roles.includes(role));
  const visibleSecondaryItems = SECONDARY_NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-sidebar-width hidden md:flex flex-col bg-surface border-r border-border-subtle z-50">
      <div className="flex flex-col h-full py-gutter-desktop">
        <div className="px-gutter-desktop mb-8">
          <h1 className="font-headline text-headline-md font-bold text-primary">RestaurantHub</h1>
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
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span className="font-label-md text-label-md">{t(item.i18nKey)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="px-4 mt-auto border-t border-border-subtle pt-4 space-y-1">
          {visibleSecondaryItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-base px-gutter-desktop py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span className="font-label-md text-label-md">{t(item.i18nKey)}</span>
              </Link>
            );
          })}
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

Note: this changes the active-item highlight from `bg-primary-container text-on-primary-container` to `bg-primary text-on-primary` (solid terracotta, white text) to match the design system's "Active Navigation Item: Solid `#D9531E` background, pure white icon and text" spec.

- [ ] **Step 2: Verify**

Run: `npm run lint`
Expected: no new errors.

Run: `npm run dev`, open `/dashboard` as an admin user on a desktop viewport. Expected: sidebar shows Dashboard, Orders, Tables, Menu, Inventory, Reports in that order, then Team/Settings/Logout below the divider; the active route has a solid terracotta background.

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/sidebar.tsx
git commit -m "refactor: rebuild Sidebar from the shared nav config

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 4: Rebuild BottomNav from the shared nav config

**Files:**
- Modify: `src/components/layout/bottom-nav.tsx`

**Interfaces:**
- Consumes: `PRIMARY_NAV_ITEMS` from `@/lib/nav-config` (Task 2).

- [ ] **Step 1: Replace the hardcoded `NAV_ITEMS` array and render logic**

Replace the whole file with:

```tsx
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
            <span className="font-label-sm text-label-sm">{t(item.i18nKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
```

This is now driven by the exact same array and i18n keys as Sidebar — the order/label/icon mismatch bug is structurally impossible after this change (there's only one list left).

- [ ] **Step 2: Verify**

Run: `npm run lint`
Expected: no new errors.

Run: `npm run dev`, shrink the browser to a mobile viewport, open `/dashboard`. Expected: bottom nav shows Dashboard, Orders, Tables, Menu, Inventory, Reports — same order and labels as the desktop sidebar's primary section.

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/bottom-nav.tsx
git commit -m "refactor: rebuild BottomNav from the shared nav config

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 5: Dynamic Topbar title + mobile-reachable Team/Settings

**Files:**
- Modify: `src/components/layout/topbar.tsx`
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Consumes: `getNavTitleKey` from `@/lib/nav-config` (Task 2).
- Removes the `title` prop from `Topbar` (it was never passed by any caller — confirmed via `grep -rn "Topbar" src/app/dashboard` returning no results — so removing it is not a breaking change to `dashboard-layout.tsx`, which renders `<Topbar />` with no props).

- [ ] **Step 1: Add a fallback title key to both dictionaries**

In `src/lib/i18n/dictionaries.ts`, in the `vi` object's `nav` block, add:

```
    appName: 'Culinary Central',
```

In the `en` object's `nav` block, add the same key with the same value (it's a brand name, not translated):

```
    appName: 'Culinary Central',
```

- [ ] **Step 2: Derive the title from the route and add the mobile profile menu**

Replace `src/components/layout/topbar.tsx` lines 1-45 (imports through the function signature and opening of the `header`) with:

```tsx
'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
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
  const { notifications, unreadCount, markRead } = useNotifications();
  const { t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const router = useRouter();

  const titleKey = getNavTitleKey(pathname);
  const title = titleKey ? t(titleKey) : t('nav.appName');
  const visibleSecondaryItems = SECONDARY_NAV_ITEMS.filter((item) => item.roles.includes(user?.role || 'employee'));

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
      <h2 className="font-headline text-headline-md font-bold text-primary">{title}</h2>
```

- [ ] **Step 3: Make the avatar clickable and add the dropdown menu**

Replace the existing avatar block (the `<div className="flex items-center gap-3 pl-4 border-l border-border-subtle">...</div>` near the end of the file) with:

```tsx
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu((v) => !v)}
            className="flex items-center gap-3 pl-4 border-l border-border-subtle"
          >
            <div className="text-right hidden sm:block">
              <p className="font-label-md text-label-md text-on-surface">{t(`dashboard.${ROLE_KEY[user?.role || 'employee']}`)}</p>
              <p className="font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container font-bold">
              {user?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
            </div>
          </button>

          {showProfileMenu && (
            <>
              <div className="fixed inset-0 z-[55]" onClick={() => setShowProfileMenu(false)} />
              <div className="absolute right-0 top-full mt-2 w-56 bg-surface-card border border-border-subtle rounded-xl shadow-lg z-[60] overflow-hidden">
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
            </>
          )}
        </div>
```

This makes Team/Settings reachable from the Topbar's avatar menu on every viewport, closing the "unreachable on mobile" gap, without adding to `BottomNav`'s five primary slots.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors.

Run: `npm run dev`. Check on desktop: navigating to `/dashboard/orders` shows "Đơn hàng" (or the English equivalent) as the Topbar title instead of the old static "Culinary Central". Check on a mobile viewport as an admin user: tapping the avatar opens a menu with Team, Settings, and Logout.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/topbar.tsx src/lib/i18n/dictionaries.ts
git commit -m "feat: dynamic Topbar title and mobile-reachable Team/Settings menu

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

## Phase 2: Page-by-page Stitch alignment

Each task below follows the same pattern:
1. Fetch the current screen via `mcp__stitch__get_screen` with the given `name` (resource paths are stable; the `htmlCode.downloadUrl` inside the response is a fresh, short-lived link — read it with WebFetch to see the target markup/classes, and view `screenshot.downloadUrl` to see the rendered design).
2. Adapt the page's existing JSX to match the Stitch screen's layout, spacing, and component patterns from the design system doc, keeping all existing data-fetching hooks, state, and business logic untouched — this is a markup/class pass, not a logic rewrite.
3. Reuse the design tokens from Task 1 (`bg-surface`, `text-primary`, `rounded-lg`, `gutter-menu-grid`, `table-card-min-size`, etc.) rather than introducing new ad-hoc values.
4. No automated tests exist for these pages — verify with `npm run lint`, `npx tsc --noEmit`, and a manual side-by-side comparison against the Stitch screenshot in the dev server, for both the role that can see the page and, where relevant, a role that cannot (confirm `AccessDenied` still renders correctly).

### Task 6: Dashboard page

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/components/dashboard/metric-card.tsx`, `src/components/dashboard/live-orders-panel.tsx`, `src/components/dashboard/sales-trend-chart.tsx` (only if their existing markup conflicts with the Stitch screen's KPI-card/live-orders layout — check each before editing)

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/f094ef02386444b59aae2bb2291617bc` (desktop, "Bảng điều khiển - Culinary Central") and `projects/8186295730265434671/screens/385cec823cee42ee92f89475771ffbd8` (mobile).
- Consumes: design system "Metric KPI Cards" spec (crisp white container, muted title, bottom-left `metric-stat` figure, top-right 40x40px tinted icon badge, bottom progress track).

- [ ] **Step 1: Fetch both Dashboard Stitch screens**

Call `mcp__stitch__get_screen` for each `name` above; read the HTML via its `downloadUrl` and view the screenshot.

- [ ] **Step 2: Update `MetricCard` to match the KPI card spec**

Read `src/components/dashboard/metric-card.tsx` in full first. Update its className structure so each card is: white background (`bg-surface-card`), a muted title (`text-on-surface-variant text-label-md`), the metric figure in `metric-stat` styling (`font-headline text-[32px] font-extrabold leading-[38px]` with `style={{ fontVariantNumeric: 'tabular-nums' }}`), and a top-right icon badge (`w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center`). Keep the component's existing props/signature — only change the returned JSX's classNames and structure.

- [ ] **Step 3: Update `DashboardPage`'s layout wrapper**

In `src/app/dashboard/page.tsx`, wrap the page content in `<div className="p-gutter-mobile md:p-gutter-desktop space-y-6">` (matching the Stitch screen's outer margins) if it isn't already, and arrange the metric cards in a `grid grid-cols-2 lg:grid-cols-4 gap-gutter-menu-grid` matching the screen.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`
Run: `npm run dev`, open `/dashboard`, compare side-by-side with the Stitch screenshot on both desktop and mobile widths.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx src/components/dashboard/metric-card.tsx
git commit -m "style: align Dashboard page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 7: Orders / POS page

**Files:**
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/components/orders/menu-browse-grid.tsx`, `src/components/orders/cart-summary-bar.tsx`, `src/components/orders/category-tabs.tsx` (check each against the screen before editing)

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/bad78db5cf644a0286c679df27574fa2` (desktop, "Đơn hàng & POS") and `projects/8186295730265434671/screens/de0b59270c2e49f180e935d5f8d5856f` (mobile).
- Consumes: design system "POS Item Card" spec (16:10 image, top-right price badge with `rgba(255,255,255,0.92)` backdrop blur, 2-line title, 2-line subtitle, full-width 44px "+ Thêm" button) and "Search & Filter Bar" spec (pill search input, horizontal scrollable category chip rail).

- [ ] **Step 1: Fetch both Orders/POS Stitch screens** (same pattern as Task 6 Step 1).

- [ ] **Step 2: Update `MenuBrowseGrid`'s item card markup** to match the POS Item Card spec — image aspect ratio `aspect-[16/10]`, price badge `absolute top-2 right-2 bg-white/92 backdrop-blur px-2 py-1 rounded-full text-label-sm font-bold`, action button `w-full h-11 rounded-xl bg-primary text-on-primary flex items-center justify-center gap-1`.

- [ ] **Step 3: Update `CategoryTabs`** to render as a horizontally scrollable pill rail (`flex gap-2 overflow-x-auto no-scrollbar`), active chip `bg-on-surface text-surface`, inactive `bg-surface-card border border-border-subtle`.

- [ ] **Step 4: Verify** — same commands and manual comparison as Task 6 Step 4, plus confirm the cart drawer/summary bar still opens and totals correctly (business logic must be untouched).

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/orders/page.tsx src/components/orders/menu-browse-grid.tsx src/components/orders/category-tabs.tsx
git commit -m "style: align Orders/POS page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 8: Menu management page

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`
- Modify: `src/components/menu/menu-card-grid.tsx`

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/7c443579915a4fa4bfeb344a47d2db33` (desktop, "Quản lý thực đơn") and `projects/8186295730265434671/screens/aa276a00b09947dcb21de53a741597d4` (mobile).
- Consumes: design system "Menu Item Cards" typography (title `headline-sm` clamped to 2 lines, description `body-sm` in `#726B67`-equivalent → use `text-on-surface-variant`) and "Menu Card Grid" layout (`grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-gutter-menu-grid`).

- [ ] **Step 1: Fetch both Menu Stitch screens.**
- [ ] **Step 2: Update `MenuCardGrid`'s grid container** to use `grid [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))] gap-gutter-menu-grid` and each card's title/description text classes per the spec above.
- [ ] **Step 3: Verify** — same pattern; additionally confirm `MenuTable` (the table view toggle, if present) still switches correctly and `DishForm` modal still opens/saves.
- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/menu/page.tsx src/components/menu/menu-card-grid.tsx
git commit -m "style: align Menu management page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 9: Tables / floorplan page

**Files:**
- Modify: `src/app/dashboard/tables/page.tsx`
- Modify: `src/components/tables/table-grid.tsx`

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/f28e955e17c04f9a89b94d08256221b8` (desktop, "Sơ đồ bàn") and `projects/8186295730265434671/screens/31c499552b06455daf439103f2b24e66` (mobile).
- Consumes: design system "Table Floorplan Cards" spec exactly — this is the most detailed component spec and must be followed precisely:
  - Available (`TRỐNG`): `border-2 border-[#3DB877] bg-[#F2FAF4] text-[#2F6E4A]`
  - Occupied (`ĐANG SỬ DỤNG`): `border-2 border-[#D9931E] bg-[#FFF9EE] text-[#B07412]`, shows a duration timer and a "Xem đơn hàng" shortcut link
  - Reserved (`ĐẶT TRƯỚC`): `border-2 border-dashed border-[#A89F91]` on an ivory background
  - Minimum cell size `table-card-min-size` (140px), numeric identifier in `headline-lg`

- [ ] **Step 1: Fetch both Tables Stitch screens.**
- [ ] **Step 2: Read `src/components/tables/table-grid.tsx` in full**, then update each table-status branch's className to the exact values above, using arbitrary-value Tailwind classes (`bg-[#F2FAF4]` etc.) since these are semantic-state colors specific to this component, not general design tokens.
- [ ] **Step 3: Verify** — confirm all three states render correctly by checking tables in each status (available/occupied/reserved) if test data allows, or by temporarily forcing each status while checking visually, then reverting. Confirm merge-table selection (from the recent multi-select feature) still works — this page has unrelated in-flight table-merge logic; do not touch it beyond className changes.
- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/tables/page.tsx src/components/tables/table-grid.tsx
git commit -m "style: align Tables/floorplan page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 10: Reports page

**Files:**
- Modify: `src/app/dashboard/reports/page.tsx`
- Modify: `src/components/reports/metric-bento-card.tsx`

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/4a807e6a3e6e4609ae9ce87d22d42fc9` (desktop, "Phân tích & Báo cáo") and `projects/8186295730265434671/screens/b8a3c71ecbad40908a4d9d93b8bc229c` (mobile).
- Consumes: same "Metric KPI Cards" spec as Task 6.

- [ ] **Step 1: Fetch both Reports Stitch screens.**
- [ ] **Step 2: Update `MetricBentoCard`** to the KPI card spec (same treatment as Task 6's `MetricCard` — check whether it's worth extracting a shared base component; only do so if both cards end up with near-identical markup, per YAGNI don't force it otherwise).
- [ ] **Step 3: Verify** — confirm `RevenueBarChart`, `PaymentDonutChart`, and `TransactionTable` still render with real data and the Excel export button still works.
- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/reports/page.tsx src/components/reports/metric-bento-card.tsx
git commit -m "style: align Reports page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 11: Inventory page (no Stitch screen — build from design system spec)

**Files:**
- Modify: `src/app/dashboard/inventory/page.tsx`

**Interfaces:**
- Consumes: no Stitch screen exists yet for this page (generation timed out during scoping — see spec's "Existing Stitch coverage"). Before starting this task, retry once: call `mcp__stitch__generate_screen_from_text` with `projectId: "8186295730265434671"`, `designSystem: "assets/833a5183e7894844a2874544ad63a12d"`, `deviceType: "DESKTOP"`, and the prompt already used during scoping (a table of ingredients with low-stock badges + KPI header). If it succeeds this time, follow the same fetch-and-adapt pattern as Tasks 6-10. If it times out again, proceed with Step 1 below using the design system spec directly — don't retry more than once.
- Consumes design system "Status Tints" (Available/Occupied/Pending color triples) reused here for stock-level badges (In stock / Low stock / Out of stock), and "Metric KPI Cards" for the summary header.

- [ ] **Step 1: Read `src/app/dashboard/inventory/page.tsx` in full**, then rebuild its layout: a KPI row at the top (total items, low-stock count) using the same card treatment as Task 6, a search+category filter bar matching the "Search & Filter Bar" spec, and a table/grid of ingredients with a status badge per row using: In stock → `bg-[#EDF7EE] text-[#2F6E4A] border border-[#2F6E4A]`, Low stock → `bg-[#FEF7EA] text-[#D9931E] border border-[#D9931E]`, Out of stock → `bg-[#FDF1EB] text-[#D9531E] border border-[#D9531E]`.
- [ ] **Step 2: Verify** — `npx tsc --noEmit && npm run lint`, then manually check `/dashboard/inventory` as a manager/admin and confirm `AccessDenied` still shows for an employee role.
- [ ] **Step 3: Commit**

```bash
git add src/app/dashboard/inventory/page.tsx
git commit -m "style: align Inventory page with Warm Culinary Hub design system

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 12: Settings page (no Stitch screen — build from design system spec)

**Files:**
- Modify: `src/app/dashboard/settings/page.tsx`

**Interfaces:**
- Same retry policy as Task 11: attempt `mcp__stitch__generate_screen_from_text` once with the Settings prompt from scoping before falling back to the design-system-only approach.

- [ ] **Step 1: Read `src/app/dashboard/settings/page.tsx` in full**, then group its existing form fields into `bg-surface-card border border-border-subtle rounded-lg p-6` sections, each with a `headline-sm` section title and a primary "Lưu thay đổi" button per section, matching the design system's card-grouped settings pattern described in the spec.
- [ ] **Step 2: Verify** — confirm `updateSettings` still persists changes (test by changing a field, saving, and reloading the page to see it stick) and `AccessDenied` still shows for non-`canEdit` roles.
- [ ] **Step 3: Commit**

```bash
git add src/app/dashboard/settings/page.tsx
git commit -m "style: align Settings page with Warm Culinary Hub design system

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 13: Team page (no Stitch screen — build from design system spec)

**Files:**
- Modify: `src/app/dashboard/team/page.tsx`
- Modify: `src/components/team/team-table-row.tsx`

**Interfaces:**
- Same retry policy as Task 11: attempt `mcp__stitch__generate_screen_from_text` once with the Team prompt from scoping before falling back.

- [ ] **Step 1: Read both files in full**, then update `team-table-row.tsx`'s role badge to use `bg-primary-container text-on-primary-container` for Admin, `bg-secondary-container text-on-secondary-container` for Manager, `bg-surface-container-high text-on-surface-variant` for Employee, and the account-status indicator to reuse the same Available/Pending tint pattern from Task 11 (Active → green tint, Not activated → ochre tint).
- [ ] **Step 2: Verify** — confirm invite/activate/deactivate actions still work and `AccessDenied` still shows for non-admin roles.
- [ ] **Step 3: Commit**

```bash
git add src/app/dashboard/team/page.tsx src/components/team/team-table-row.tsx
git commit -m "style: align Team page with Warm Culinary Hub design system

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 14: Reconcile the in-flight Login page with the Stitch login screen

**Files:**
- Modify: `src/app/login/page.tsx` (already partially updated, uncommitted)
- Modify: `src/components/auth/login-form.tsx` (already partially updated, uncommitted)
- Modify: `src/components/auth/login-hero.tsx` (already created, uncommitted)

**Interfaces:**
- Consumes: Stitch screens `projects/8186295730265434671/screens/895d5c69c4d846c1a5503d2ac112ef87` (desktop, "RestaurantHub - Trang Đăng nhập Quản lý Nhà hàng") and `projects/8186295730265434671/screens/b71b1f3ab30445b3954d8dcfed3e153f` (mobile, "RestaurantHub - Đăng nhập").

- [ ] **Step 1: Fetch both Login Stitch screens.**
- [ ] **Step 2: Diff the current uncommitted `src/app/login/page.tsx`, `login-form.tsx`, and `login-hero.tsx` against the fetched Stitch HTML.** This work already targets the same screen (hero panel, welcome copy, language toggle, support footer, cloud badge are all already present) — do not rewrite from scratch. List any structural gaps (spacing, missing elements, color mismatches against the Task 1 token updates) and fix only those.
- [ ] **Step 3: Verify** — `npx tsc --noEmit && npm run lint`, then manually test the full login flow (submit valid credentials, submit invalid credentials and confirm the error state matches the design system's error styling, toggle password visibility, toggle language) on both desktop and mobile viewports.
- [ ] **Step 4: Commit**

```bash
git add src/app/login/page.tsx src/components/auth/login-form.tsx src/components/auth/login-hero.tsx
git commit -m "style: finish reconciling Login page with Stitch Warm Culinary Hub screen

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```
