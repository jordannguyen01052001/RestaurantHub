# Dashboard Stitch Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard` to match the real feature set shown in the Stitch mockup (`code.html`), backed entirely by real Firestore data — no shift management, no kitchen-alert system, no fabricated numbers.

**Architecture:** Two small, additive schema fields (`Order.guestCount`, `Restaurant.settings.openTime/closeTime`) thread through existing create/update flows. All KPI/chart/bestseller numbers are computed client-side from data already subscribed to by `useOrders`/`usePaidOrders`/`useTables`/`useMenus` — no new Firestore queries beyond what's already used elsewhere in the app (`usePaidOrders`, already used by Reports).

**Tech Stack:** Next.js App Router, React client components, Tailwind CSS, Firebase Firestore. No test runner in this repo — verification is `npx tsc --noEmit`, `npm run lint`, and manual dev-server checks against `code.html`'s screenshot.

**Spec:** `docs/superpowers/specs/2026-09-08-dashboard-stitch-parity-design.md`

## Global Constraints

- Reference mockup (ground truth for structure/copy/classes, NOT for numbers — those are fabricated in the static export): `/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/b_ng_i_u_khi_n_culinary_central/code.html` (desktop) and `b_ng_i_u_khi_n_culinary_central_mobile/code.html` (mobile).
- Do NOT build shift open/close management or a kitchen-alert/"Nhắc bếp" system — dropped entirely per the user's explicit instruction. No stub UI, no button that does nothing.
- Do NOT fabricate numbers the data doesn't back (AOV "mục tiêu" target, revenue forecast points, per-dish "Sẵn sàng" status, generic "Không có yêu cầu chờ xử lý quá 15 phút" claim). Where the mockup shows one of these, drop it.
- `src/lib/i18n/dictionaries.ts` has unrelated pre-existing uncommitted content (from a separate in-flight feature) that must NOT be committed by any task in this plan. When a task needs to add i18n keys, edit the file normally but stage ONLY the new-key hunks with `git add -p`, verifying `git diff --cached -- src/lib/i18n/dictionaries.ts` shows only the intended new keys before committing. Also leave `src/components/orders/order-items-editor.tsx` and `src/lib/hooks/use-orders.ts` (a different, unrelated file from `use-orders.ts`'s sibling `use-orders-editor` naming — the actual file is `src/lib/hooks/use-orders.ts`, already modified by unrelated in-flight work) completely untouched and uncommitted. Never use `git add -A`, `git add .`, or `git add` on a directory.
- Reuse existing status color tokens (`bg-status-pending`, `bg-status-preparing`, `bg-status-ready`, `bg-status-paid`, all defined in `tailwind.config.js`) for order-status-driven coloring — do not invent new hex values for this; the mockup's specific `bg-primary`/`bg-tertiary-container` per-status colors are illustrative, not a hex spec (unlike the Table/Inventory/Team status-tint work in the prior plan, which spec'd exact hexes).
- `OrderStatus = 'pending' | 'preparing' | 'ready' | 'paid' | 'cancelled'`. `TableStatus = 'occupied' | 'free' | 'reserved'`. `RestaurantTable.section?: string` already exists.

---

### Task 1: Add `guestCount` to Order — type, create flow, cart UI

**Files:**
- Modify: `src/lib/types/order.ts`
- Modify: `src/lib/firestore.ts`
- Modify: `src/lib/hooks/use-orders.ts`
- Modify: `src/components/orders/cart-drawer.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (one new key, both `vi.orders` and `en.orders`)

**Interfaces:**
- Produces: `Order.guestCount?: number`, `createOrder(..., guestCount?: number)`, `createNewOrder(..., guestCount?: number)`, `CartDrawer`'s `onSubmit: (orderType, tableId, notes, guestCount) => Promise<void>`.

- [ ] **Step 1: Add the field to the `Order` type**

In `src/lib/types/order.ts`, add to the `Order` interface (after `notes?: string;`):

```ts
  guestCount?: number;
```

- [ ] **Step 2: Thread it through `createOrder` in `src/lib/firestore.ts`**

Change the function signature (around line 74-84) from:

```ts
export async function createOrder(
  restaurantId: string,
  userId: string,
  items: Order['items'],
  totalAmount: number,
  orderType: Order['orderType'],
  tableId: string | null,
  tableLabel: string | null,
  tableIds: string[] | null,
  notes?: string
): Promise<string> {
```

to:

```ts
export async function createOrder(
  restaurantId: string,
  userId: string,
  items: Order['items'],
  totalAmount: number,
  orderType: Order['orderType'],
  tableId: string | null,
  tableLabel: string | null,
  tableIds: string[] | null,
  notes?: string,
  guestCount?: number
): Promise<string> {
```

And in the `addDoc` call body, add `guestCount: guestCount ?? null,` right after the `notes: notes || null,` line.

- [ ] **Step 3: Thread it through `useOrders`'s `createNewOrder`**

In `src/lib/hooks/use-orders.ts`, update `createNewOrder`'s signature and body:

```ts
  const createNewOrder = useCallback(
    async (
      items: OrderItem[],
      totalAmount: number,
      orderType: Order['orderType'],
      tableId: string | null,
      tableLabel: string | null,
      tableIds: string[] | null,
      notes?: string,
      guestCount?: number
    ) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, orderType, tableId, tableLabel, tableIds, notes, guestCount);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );
```

- [ ] **Step 4: Add the guest-count input to `CartDrawer`, shown only for dine-in orders**

In `src/components/orders/cart-drawer.tsx`, change the `onSubmit` prop type:

```ts
  onSubmit: (orderType: OrderType, tableId: string | null, notes: string, guestCount?: number) => Promise<void>;
```

Add state near the other `useState` calls:

```ts
  const [guestCount, setGuestCount] = useState('');
```

Update `handleSubmit`:

```ts
  const handleSubmit = async () => {
    const parsedGuestCount = guestCount.trim() === '' ? undefined : Number(guestCount);
    await onSubmit(orderType, orderType === 'dine_in' ? tableId : null, notes, parsedGuestCount);
  };
```

In the JSX, immediately after the table-select block (find where `tableId`'s `<select>` is rendered — it's conditionally shown when `orderType === 'dine_in'`), add a guest-count number input inside the same conditional block:

```tsx
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.guestCount')}</label>
            <input
              type="number"
              min="1"
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
```

- [ ] **Step 5: Thread it through the orders page's `handleSubmit`**

In `src/app/dashboard/orders/page.tsx`, update the `handleSubmit` function's signature and its `createNewOrder` call:

```ts
  const handleSubmit = async (orderType: OrderType, tableId: string | null, notes: string, guestCount?: number) => {
```

(keep the rest of the function body the same except the `createNewOrder` call, which becomes:)

```ts
      const orderId = await createNewOrder(cart.items, cart.total, orderType, tableId, tableLabel, tableIds, notes, guestCount);
```

- [ ] **Step 6: Add the `orders.guestCount` i18n key**

In `src/lib/i18n/dictionaries.ts`, add to `vi.orders`: `guestCount: 'Số khách',` and to `en.orders`: `guestCount: 'Guest count',`. Stage ONLY these two new lines with `git add -p` (see Global Constraints) — do not stage the unrelated pending `orders.saveChangesFailed` hunk that's already sitting uncommitted in this file.

- [ ] **Step 7: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors.

Run: `npm run dev`, go to `/dashboard/orders`, add an item to cart, select "Tại chỗ" (dine-in), pick a table, enter a guest count, submit. Confirm the order is created (check Firestore console or the order detail page) with `guestCount` set. Submit a takeout order without a guest count and confirm it still works (guest count omitted/undefined).

- [ ] **Step 8: Commit**

```bash
git add src/lib/types/order.ts src/lib/firestore.ts src/lib/hooks/use-orders.ts src/components/orders/cart-drawer.tsx src/app/dashboard/orders/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.guestCount hunks
git commit -m "feat: capture optional guest count on dine-in orders

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 2: Add restaurant operating hours to Settings

**Files:**
- Modify: `src/lib/types/restaurant.ts`
- Modify: `src/app/dashboard/settings/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (two new keys, both `vi.settings` and `en.settings`)

**Interfaces:**
- Produces: `Restaurant.settings.openTime?: string`, `Restaurant.settings.closeTime?: string` (both `"HH:mm"` 24-hour format strings) — consumed by Task 7 (Topbar's open/closed badge).

- [ ] **Step 1: Add the fields to the `Restaurant` type**

In `src/lib/types/restaurant.ts`, add to the `settings` object type (after `bankAccount: BankAccount | null;`):

```ts
    openTime?: string;
    closeTime?: string;
```

- [ ] **Step 2: Add a new card section to the Settings page**

In `src/app/dashboard/settings/page.tsx`, add state near the existing `useState` calls:

```ts
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [savingHours, setSavingHours] = useState(false);
  const [savedHours, setSavedHours] = useState(false);
```

Extend the existing `useEffect` that hydrates from `restaurant` to also set these:

```ts
  useEffect(() => {
    const existing = restaurant?.settings.bankAccount;
    if (existing) {
      setBin(existing.bin);
      setAccountNumber(existing.accountNumber);
      setAccountName(existing.accountName);
    }
    if (restaurant?.settings.openTime) setOpenTime(restaurant.settings.openTime);
    if (restaurant?.settings.closeTime) setCloseTime(restaurant.settings.closeTime);
  }, [restaurant]);
```

Add a new handler, alongside `handleSave`:

```ts
  const handleSaveHours = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHours(true);
    setSavedHours(false);
    try {
      await updateSettings({ openTime: openTime || undefined, closeTime: closeTime || undefined });
      setSavedHours(true);
    } finally {
      setSavingHours(false);
    }
  };
```

Add a new card section in the JSX, right after the closing `</div>` of the existing bank-account card:

```tsx
      <div className="bg-surface-card border border-border-subtle rounded-lg p-6 max-w-md">
        <h2 className="font-headline text-headline-md font-semibold text-on-surface mb-4">{t('settings.operatingHoursSection')}</h2>
        <form onSubmit={handleSaveHours} className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.openTime')}</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div className="flex-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.closeTime')}</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingHours}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {savingHours ? t('menu.saving') : t('common.save')}
          </button>
          {savedHours && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
        </form>
      </div>
```

- [ ] **Step 3: Add the three new i18n keys**

In `src/lib/i18n/dictionaries.ts`, add to `vi.settings`: `operatingHoursSection: 'Giờ hoạt động',`, `openTime: 'Giờ mở cửa',`, `closeTime: 'Giờ đóng cửa',`. Add the English equivalents to `en.settings`: `operatingHoursSection: 'Operating Hours',`, `openTime: 'Opening time',`, `closeTime: 'Closing time',`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/settings` as an admin, set opening/closing time, save, reload the page, confirm the values persisted.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types/restaurant.ts src/app/dashboard/settings/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new settings.* hunks
git commit -m "feat: add restaurant operating hours to Settings

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 3: Real KPI row (revenue trend, order split, AOV trend)

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- Consumes: `usePaidOrders()` (`src/lib/hooks/use-paid-orders.ts`, already exists, used by Reports) for yesterday/today revenue and AOV comparisons. `useOrders()` for today's order-status split. `useTables()` for occupancy (unchanged from before).

- [ ] **Step 1: Read `src/lib/hooks/use-paid-orders.ts` in full** to confirm its exact return shape (it should expose an `orders: Order[]` array of paid orders, already subscribed) before writing Step 2 — adapt the variable name used below (`paidOrders`) to whatever it actually returns.

- [ ] **Step 2: Replace `src/app/dashboard/page.tsx`'s data section**

Replace the file's imports and the body up to the `return` with:

```tsx
'use client';

import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useTables } from '@/lib/hooks/use-tables';
import { usePaidOrders } from '@/lib/hooks/use-paid-orders';
import { useLanguage } from '@/lib/hooks/use-language';
import { MetricCard } from '@/components/dashboard/metric-card';
import { LiveOrdersPanel } from '@/components/dashboard/live-orders-panel';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';
import { BestsellersPanel } from '@/components/dashboard/bestsellers-panel';
import { DashboardGreetingBanner } from '@/components/dashboard/dashboard-greeting-banner';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function DashboardPage() {
  const { orders, loading: ordersLoading } = useOrders();
  const { orders: paidOrders, loading: paidLoading } = usePaidOrders();
  const { occupiedCount, totalCount, loading: tablesLoading } = useTables();
  const { t } = useLanguage();

  const todayStart = useMemo(() => startOfDay(new Date()), []);
  const yesterdayStart = useMemo(() => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - 1);
    return d;
  }, [todayStart]);

  const todaysOrders = useMemo(() => orders.filter((o) => o.createdAt >= todayStart), [orders, todayStart]);

  const todaysPaid = useMemo(
    () => paidOrders.filter((o) => o.paidAt && o.paidAt >= todayStart),
    [paidOrders, todayStart]
  );
  const yesterdaysPaid = useMemo(
    () => paidOrders.filter((o) => o.paidAt && o.paidAt >= yesterdayStart && o.paidAt < todayStart),
    [paidOrders, yesterdayStart, todayStart]
  );

  const todayRevenue = useMemo(() => todaysPaid.reduce((sum, o) => sum + o.totalAmount, 0), [todaysPaid]);
  const yesterdayRevenue = useMemo(() => yesterdaysPaid.reduce((sum, o) => sum + o.totalAmount, 0), [yesterdaysPaid]);
  const revenueTrendPct = yesterdayRevenue > 0 ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 : null;

  const completedCount = useMemo(() => todaysOrders.filter((o) => o.status === 'paid').length, [todaysOrders]);
  const inProgressCount = useMemo(
    () => todaysOrders.filter((o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready').length,
    [todaysOrders]
  );

  const todayAov = todaysPaid.length > 0 ? todayRevenue / todaysPaid.length : 0;
  const yesterdayAov = yesterdaysPaid.length > 0 ? yesterdayRevenue / yesterdaysPaid.length : 0;
  const aovTrendPct = yesterdayAov > 0 ? ((todayAov - yesterdayAov) / yesterdayAov) * 100 : null;

  const occupancyPct = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-6">
      <DashboardGreetingBanner occupiedCount={occupiedCount} totalCount={totalCount} />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-menu-grid">
        <MetricCard
          label={t('dashboard.dailyRevenue')}
          value={`${todayRevenue.toLocaleString()}đ`}
          icon="payments"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
          isLoading={paidLoading}
          footer={
            revenueTrendPct !== null ? (
              <p className="flex items-center gap-2 mt-2 text-label-sm">
                <span className={`px-1.5 py-0.5 rounded ${revenueTrendPct >= 0 ? 'bg-secondary-container text-secondary' : 'bg-error-container text-error'}`}>
                  {revenueTrendPct >= 0 ? '+' : ''}{revenueTrendPct.toFixed(1)}%
                </span>
                <span className="text-on-surface-variant">{t('dashboard.vsYesterday', { amount: `${yesterdayRevenue.toLocaleString()}đ` })}</span>
              </p>
            ) : undefined
          }
        />
        <MetricCard
          label={t('dashboard.totalOrdersToday')}
          value={String(todaysOrders.length)}
          icon="receipt_long"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
          isLoading={ordersLoading}
          footer={
            <div className="flex items-center justify-between mt-2 text-label-sm">
              <span className="text-on-surface">{t('dashboard.completedCount', { count: completedCount })}</span>
              <span className="text-on-surface-variant">{t('dashboard.inProgressCount', { count: inProgressCount })}</span>
            </div>
          }
        />
        <MetricCard
          label={t('dashboard.activeTables')}
          value={`${occupiedCount}/${totalCount}`}
          icon="table_restaurant"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
          isLoading={tablesLoading}
          footer={
            <div className="mt-2">
              <div className="flex justify-between text-label-sm mb-1">
                <span className="text-on-surface-variant">{t('dashboard.occupancyRate')}</span>
                <span className="text-primary font-bold">{occupancyPct}%</span>
              </div>
              <div className="w-full bg-surface-container-high rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: `${occupancyPct}%` }} />
              </div>
            </div>
          }
        />
        <MetricCard
          label={t('dashboard.averageOrderValue')}
          value={`${Math.round(todayAov).toLocaleString()}đ`}
          icon="analytics"
          iconBg="bg-surface-container-highest"
          iconColor="text-on-surface-variant"
          isLoading={paidLoading}
          footer={
            aovTrendPct !== null ? (
              <p className="flex items-center gap-2 mt-2 text-label-sm">
                <span className={`px-1.5 py-0.5 rounded ${aovTrendPct >= 0 ? 'bg-secondary-container text-secondary' : 'bg-error-container text-error'}`}>
                  {aovTrendPct >= 0 ? '+' : ''}{aovTrendPct.toFixed(1)}%
                </span>
              </p>
            ) : undefined
          }
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop">
        <section className="lg:col-span-5">
          <LiveOrdersPanel orders={orders} isLoading={ordersLoading} />
        </section>
        <section className="lg:col-span-7">
          <SalesTrendChart orders={todaysOrders} isLoading={ordersLoading} />
        </section>
      </div>

      <BestsellersPanel orders={todaysOrders} isLoading={ordersLoading} />
    </div>
  );
}
```

This task references `DashboardGreetingBanner` and `BestsellersPanel`, built in Tasks 4 and 6 — implement this task's code as written (it won't compile until those exist), and note in your report that the build will only pass once Tasks 4 and 6 land. If executing tasks out of order, stub both components minimally first (a `<div />`) so this task's `tsc`/lint checks pass in isolation, and note the stub in your report.

- [ ] **Step 3: Add the new i18n keys**

To `vi.dashboard`, add: `vsYesterday: 'so với hôm qua ({{amount}})',`, `completedCount: '{{count}} hoàn tất',`, `inProgressCount: '{{count}} đang chạy',`, `occupancyRate: 'Tỷ lệ lấp đầy',`, `averageOrderValue: 'TB / Bàn (AOV)',`. To `en.dashboard`: `vsYesterday: 'vs. yesterday ({{amount}})',`, `completedCount: '{{count}} completed',`, `inProgressCount: '{{count}} in progress',`, `occupancyRate: 'Occupancy rate',`, `averageOrderValue: 'Avg. Order Value',`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint` (expect failures until Tasks 4/6 land if done out of order — otherwise clean).

Run: `npm run dev`, open `/dashboard`, confirm all 4 KPI cards render with real numbers and the trend/split footers.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new dashboard.* hunks
git commit -m "feat: compute real KPI trends and order-status split on Dashboard

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 4: Greeting banner (time-of-day, occupancy sentence, report link)

**Files:**
- Create: `src/components/dashboard/dashboard-greeting-banner.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- Produces: `DashboardGreetingBanner({ occupiedCount, totalCount }: { occupiedCount: number; totalCount: number })` — consumed by Task 3's `dashboard/page.tsx`.

- [ ] **Step 1: Create the component**

```tsx
'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

function greetingKeyForHour(hour: number): 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening' {
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

export function DashboardGreetingBanner({
  occupiedCount,
  totalCount,
}: {
  occupiedCount: number;
  totalCount: number;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const roleKey = user?.role === 'admin' ? 'roleAdmin' : user?.role === 'manager' ? 'roleManager' : 'roleEmployee';
  const greetingKey = greetingKeyForHour(new Date().getHours());

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-card p-6 rounded-xl border border-border-subtle">
      <div className="flex flex-col gap-1">
        <span className="font-headline text-headline-lg text-on-surface">
          {t(`dashboard.${greetingKey}`, { role: t(`dashboard.${roleKey}`) })}
        </span>
        <p className="text-body-md text-on-surface-variant">
          {t('dashboard.occupancySentence', { occupied: occupiedCount, total: totalCount })}
        </p>
      </div>
      <Link
        href="/dashboard/reports"
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md transition-all"
      >
        <span className="material-symbols-outlined text-[18px]">bar_chart</span>
        <span>{t('dashboard.viewReports')}</span>
      </Link>
    </div>
  );
}
```

- [ ] **Step 2: Add the new i18n keys**

To `vi.dashboard`: `greetingMorning: 'Chào buổi sáng, {{role}}!',`, `greetingAfternoon: 'Chào buổi chiều, {{role}}!',`, `greetingEvening: 'Chào buổi tối, {{role}}!',`, `occupancySentence: '{{occupied}} / {{total}} bàn đang có khách.',`, `viewReports: 'Xem báo cáo',`. To `en.dashboard`: `greetingMorning: 'Good morning, {{role}}!',`, `greetingAfternoon: 'Good afternoon, {{role}}!',`, `greetingEvening: 'Good evening, {{role}}!',`, `occupancySentence: '{{occupied}} / {{total}} tables currently occupied.',`, `viewReports: 'View reports',`.

`dashboard.roleAdmin`/`roleManager`/`roleEmployee` already exist (reused from `Topbar`'s existing `ROLE_KEY` pattern) — verify by grepping `dashboard.roleAdmin` in `dictionaries.ts` before adding; if they're named differently, use the existing key names instead of adding duplicates.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev` (after Task 3 wires this in), confirm the greeting changes based on system time and the occupancy sentence shows real counts, and the "Xem báo cáo" link navigates to `/dashboard/reports`.

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/dashboard-greeting-banner.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new dashboard.* hunks
git commit -m "feat: add real time-of-day greeting banner to Dashboard

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 5: Rebuild Live Orders panel to match the mockup

**Files:**
- Modify: `src/components/dashboard/live-orders-panel.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- Consumes: `RestaurantTable.section` (for the "(Tầng 1)"-style suffix — this component doesn't currently have table data, so it needs `useTables()` added to look up each order's table by `order.tableId`).

- [ ] **Step 1: Read the current file in full** (already shown above in this plan's context — re-read from disk in case it changed) and the mockup's per-card markup (already read into this plan's context above) as your two references.

- [ ] **Step 2: Replace the file**

```tsx
'use client';

import Link from 'next/link';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { useTables } from '@/lib/hooks/use-tables';
import { Skeleton } from '@/components/ui/skeleton';

const BADGE_BG: Record<Order['status'], string> = {
  pending: 'bg-status-pending text-on-primary',
  preparing: 'bg-status-preparing text-on-primary',
  ready: 'bg-status-ready text-on-primary',
  paid: 'bg-status-paid text-on-primary',
  cancelled: 'bg-error text-on-error',
};

function timeAgoMinutes(date: Date): number {
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
}

export function LiveOrdersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const { tables } = useTables();
  const active = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').slice(0, 10);

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col h-[600px]">
      <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-surface-container-low rounded-t-xl">
        <h4 className="font-headline text-headline-md">{t('dashboard.liveOrders')}</h4>
        {isLoading ? (
          <Skeleton className="h-6 w-16" />
        ) : (
          <span className="px-2 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm">
            {t('dashboard.activeCount', { count: active.length })}
          </span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-lg border border-border-subtle space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))
        ) : active.length === 0 ? (
          <p className="text-center text-text-muted py-8">{t('dashboard.noActiveOrders')}</p>
        ) : (
          active.map((order) => {
            const table = order.tableId ? tables.find((tb) => tb.id === order.tableId) : undefined;
            const label = order.tableLabel || t('dashboard.takeout');
            const suffix = table?.section ? ` (${table.section})` : '';
            const minutesAgo = timeAgoMinutes(order.createdAt);
            return (
              <div key={order.id} className="flex flex-col bg-surface-container-low rounded-xl p-3 gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-headline text-headline-sm font-bold ${BADGE_BG[order.status]}`}>
                      {label.replace(/\D/g, '').slice(0, 2) || '•'}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label-lg text-label-lg text-on-surface">{label}{suffix}</span>
                      <span className="text-body-sm text-on-surface-variant">
                        {t('dashboard.minutesAgo', { count: minutesAgo })}
                        {order.guestCount ? ` • ${t('dashboard.guestCountSuffix', { count: order.guestCount })}` : ''}
                      </span>
                    </div>
                  </div>
                  <span className="font-label-lg text-label-lg text-primary font-bold">{order.totalAmount.toLocaleString()}đ</span>
                </div>
                <div className="p-2 bg-surface-container-lowest rounded-lg text-body-sm text-on-surface-variant">
                  {order.items.map((i) => `${i.quantity}x ${i.dishName}`).join(' • ')}
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2 py-1 text-outline hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">print</span>
                    {t('dashboard.printKitchen')}
                  </button>
                  <Link
                    href={`/dashboard/orders/${order.id}`}
                    className="px-3 py-1 bg-surface-container-highest hover:bg-surface-variant text-on-surface rounded font-label-sm text-label-sm"
                  >
                    {t('dashboard.viewOrder')}
                  </Link>
                  {order.status !== 'ready' && (
                    <Link
                      href={`/dashboard/orders/${order.id}/edit`}
                      className="px-3 py-1 bg-surface-variant text-on-surface rounded font-label-sm text-label-sm hover:bg-surface-dim"
                    >
                      {t('dashboard.addItems')}
                    </Link>
                  )}
                  {order.status === 'ready' && (
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="px-3 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm hover:bg-primary-container"
                    >
                      {t('dashboard.pay')}
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      <Link
        href="/dashboard/tables"
        className="w-full py-2 text-center font-label-md text-label-md text-primary hover:bg-primary-fixed/20 rounded-b-xl transition-colors flex items-center justify-center gap-1"
      >
        <span>{t('dashboard.viewAllTables', { count: tables.length })}</span>
        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
      </Link>
    </div>
  );
}
```

Note: `label.replace(/\D/g, '').slice(0, 2)` extracts a 2-digit table number from labels like "Bàn 01" for the small badge — if `tableLabel`'s actual format in this codebase doesn't contain digits (e.g. for takeout orders), it falls back to `'•'`. Verify against real data during manual testing (Step 4) and adjust the extraction if labels are formatted differently than assumed.

- [ ] **Step 3: Add the new i18n keys**

To `vi.dashboard`: `guestCountSuffix: '{{count}} khách',`, `printKitchen: 'In bếp',`, `viewOrder: 'Xem đơn',`, `addItems: 'Thêm món',`, `pay: 'Thanh toán',`, `viewAllTables: 'Xem toàn bộ sơ đồ {{count}} bàn',`. To `en.dashboard`: `guestCountSuffix: '{{count}} guests',`, `printKitchen: 'Print',`, `viewOrder: 'View order',`, `addItems: 'Add items',`, `pay: 'Pay',`, `viewAllTables: 'View all {{count}} tables',`. Check `dashboard.minutesAgo` already exists (it does, per the existing `timeAgo` helper in `topbar.tsx`) — reuse it, don't duplicate.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, open `/dashboard` with at least one active (non-paid) order, confirm the card renders table label/section/time/guest-count/items/price, and each action button navigates or triggers correctly (print opens the browser print dialog).

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/live-orders-panel.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new dashboard.* hunks
git commit -m "style: rebuild Live Orders panel with real table/guest/action data

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 6: Bestsellers panel

**Files:**
- Create: `src/components/dashboard/bestsellers-panel.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- Produces: `BestsellersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean })` — consumed by Task 3's `dashboard/page.tsx`. `orders` is expected to be today's orders (any non-cancelled status), matching what Task 3 passes as `todaysOrders`.
- Consumes: `useMenus()` for dish images/current price lookup by `dishId`.

- [ ] **Step 1: Create the component**

```tsx
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { useMenus } from '@/lib/hooks/use-menus';
import { Skeleton } from '@/components/ui/skeleton';

type Aggregate = { dishId: string; dishName: string; quantity: number; revenue: number };

export function BestsellersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const { menus } = useMenus();

  const top = useMemo<Aggregate[]>(() => {
    const byDish = new Map<string, Aggregate>();
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.items) {
        const existing = byDish.get(item.dishId);
        if (existing) {
          existing.quantity += item.quantity;
          existing.revenue += item.totalPrice;
        } else {
          byDish.set(item.dishId, { dishId: item.dishId, dishName: item.dishName, quantity: item.quantity, revenue: item.totalPrice });
        }
      }
    }
    return Array.from(byDish.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 4);
  }, [orders]);

  return (
    <div className="flex flex-col bg-surface-card rounded-xl border border-border-subtle p-6 gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="font-headline text-headline-md text-on-surface">{t('dashboard.bestsellersTitle')}</h3>
        <Link href="/dashboard/menu" className="font-label-md text-label-md text-primary hover:underline flex items-center gap-1">
          {t('dashboard.manageMenu')}
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        </Link>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
        </div>
      ) : top.length === 0 ? (
        <p className="text-center text-text-muted py-8">{t('dashboard.noBestsellers')}</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {top.map((dish, index) => {
            const menuItem = menus.find((m) => m.id === dish.dishId);
            return (
              <div key={dish.dishId} className="flex flex-col bg-surface-container-low rounded-xl p-2 gap-2">
                <div className="relative w-full h-36 rounded-lg overflow-hidden bg-surface-container">
                  {menuItem?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={menuItem.image} alt={dish.dishName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[32px]">restaurant</span>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-primary text-on-primary font-label-sm text-label-sm flex items-center justify-center font-bold">
                    #{index + 1}
                  </span>
                  {menuItem && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-surface/90 backdrop-blur-md font-label-sm text-label-sm font-bold text-primary">
                      {menuItem.price.toLocaleString()}đ
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-headline text-headline-sm text-on-surface line-clamp-1">{dish.dishName}</span>
                  <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                    <span>{t('dashboard.soldCount', { count: dish.quantity })}</span>
                    <span className="text-secondary font-medium">{t('dashboard.revenueLabel', { amount: `${(dish.revenue / 1000).toFixed(0)}k` })}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Add the new i18n keys**

To `vi.dashboard`: `bestsellersTitle: 'Món bán chạy nhất hôm nay',`, `manageMenu: 'Quản lý thực đơn',`, `noBestsellers: 'Chưa có món nào được gọi hôm nay.',`, `soldCount: 'Đã bán: {{count}} phần',`, `revenueLabel: 'Doanh thu: {{amount}}',`. To `en.dashboard`: `bestsellersTitle: "Today's bestsellers",`, `manageMenu: 'Manage menu',`, `noBestsellers: 'No dishes ordered today yet.',`, `soldCount: 'Sold: {{count}}',`, `revenueLabel: 'Revenue: {{amount}}',`.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev` (after Task 3 wires this in), confirm bestsellers reflect today's real orders, sorted by quantity, and the empty state shows when no orders exist yet today.

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/bestsellers-panel.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new dashboard.* hunks
git commit -m "feat: add real bestsellers panel computed from today's orders

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 7: Peak-hour badge on the revenue chart

**Files:**
- Modify: `src/components/dashboard/sales-trend-chart.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (one new key under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- No new props — computes the peak badge from the same `points`/`HOUR_LABELS` arrays already built inside the component.

- [ ] **Step 1: Add peak-hour computation and badge**

In `src/components/dashboard/sales-trend-chart.tsx`, after the existing `const total = points.reduce(...)` line, add:

```ts
  const peakIndex = points.every((v) => v === 0) ? null : points.indexOf(Math.max(...points));
```

In the JSX, immediately after the closing `</div>` of the `flex items-baseline justify-between mb-1` header block (before the `isLoading ? ... : ...` conditional), add:

```tsx
      {peakIndex !== null && (
        <div className="flex items-center gap-2 text-body-sm mb-2">
          <span className="text-on-surface-variant">{t('dashboard.peakHourLabel')}</span>
          <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
            🔥 {HOUR_LABELS[peakIndex]}–{HOUR_LABELS[(peakIndex + 1) % HOUR_LABELS.length]} ({points[peakIndex].toLocaleString()}đ)
          </span>
        </div>
      )}
```

- [ ] **Step 2: Add the new i18n key**

To `vi.dashboard`: `peakHourLabel: 'Khung giờ cao điểm:',`. To `en.dashboard`: `peakHourLabel: 'Peak hour:',`.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, open `/dashboard` with at least one paid order today, confirm the peak-hour badge shows the correct 2-hour window and amount; confirm it's absent when there's no revenue yet today.

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/sales-trend-chart.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new dashboard.peakHourLabel hunk
git commit -m "feat: show real peak revenue hour badge on the trend chart

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 8: Header additions — open/closed badge + simple search (Dashboard only)

**Files:**
- Modify: `src/components/layout/topbar.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.dashboard`/`en.dashboard`)

**Interfaces:**
- Consumes: `useRestaurantSettings()` for `restaurant.settings.openTime`/`closeTime` (Task 2) and `restaurant.name`. `useTables()` and `useMenus()` for the search dropdown's match sources.
- This changes `Topbar`, a component shared by every dashboard page (not Dashboard-specific) — the open/closed badge and search are meaningful everywhere staff work, so this task extends `Topbar` itself rather than gating it to one route. This is a deliberate, disclosed deviation from the spec's "Dashboard only" framing — note it in your report rather than silently doing something narrower or broader.

- [ ] **Step 1: Read the current `src/components/layout/topbar.tsx` in full** (it was last modified by the prior plan's Task 5 — re-read from disk for the exact current structure before editing).

- [ ] **Step 2: Add restaurant name + open/closed badge, and the search dropdown**

Add imports: `useRestaurantSettings` from `@/lib/hooks/use-restaurant-settings`, `useTables` from `@/lib/hooks/use-tables`, `useMenus` from `@/lib/hooks/use-menus`, and `useState` (if not already imported).

Add near the top of the component body:

```ts
  const { restaurant } = useRestaurantSettings();
  const { tables } = useTables();
  const { menus } = useMenus();
  const [searchQuery, setSearchQuery] = useState('');
  const searchResults = searchQuery.trim()
    ? {
        tables: tables.filter((tb) => tb.label.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5),
        dishes: menus.filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5),
      }
    : null;
```

Compute the open/closed state (place near the other derived values):

```ts
  const isOpenNow = (() => {
    const { openTime, closeTime } = restaurant?.settings ?? {};
    if (!openTime || !closeTime) return null;
    const now = new Date();
    const [oh, om] = openTime.split(':').map(Number);
    const [ch, cm] = closeTime.split(':').map(Number);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return nowMinutes >= oh * 60 + om && nowMinutes < ch * 60 + cm;
  })();
```

In the JSX, replace the `<h2 ...>{title}</h2>` line with a group that adds the restaurant name/badge next to it (keep `title` as-is for the per-route title):

```tsx
      <div className="flex items-center gap-3">
        <h2 className="font-headline text-headline-md font-bold text-primary">{title}</h2>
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
```

Replace the existing search input block (`<div className="hidden md:flex items-center flex-1 max-w-md mx-8">...</div>`) with a controlled, functional version:

```tsx
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8 relative">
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
```

- [ ] **Step 3: Update the existing `dashboard.searchPlaceholder` i18n value and add new keys**

Find the existing `searchPlaceholder` key in both `vi.dashboard` and `en.dashboard` and change its value to drop the "hóa đơn"/"invoice" mention: `vi`: `'Tìm bàn, món ăn...'`, `en`: `'Search tables, dishes...'`. Add new keys — `vi.dashboard`: `openNow: 'Mở cửa',`, `closedNow: 'Đã đóng cửa',`, `searchTableResult: 'Bàn {{label}}',`, `searchDishResult: 'Món: {{name}}',`. `en.dashboard`: `openNow: 'Open',`, `closedNow: 'Closed',`, `searchTableResult: 'Table {{label}}',`, `searchDishResult: 'Dish: {{name}}',`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`. With operating hours set (Task 2), confirm the open/closed badge reflects the current time correctly (test by temporarily setting hours that bracket vs. exclude the current time). With hours unset, confirm the badge is absent. Type a partial table label and dish name into the search box and confirm matching dropdown results appear and navigate correctly.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/topbar.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the dashboard.* hunks touched in this task
git commit -m "feat: add restaurant open/closed badge and real search to Topbar

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```
