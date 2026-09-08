# Reports (Báo cáo & Phân tích) Stitch Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard/reports` to match the Stitch "Phân tích & Báo cáo" mockup using only real, data-backed values — make the existing KPI cards genuinely range-aware (today/this-week/this-month, not hardcoded to "today"), add real period-over-period comparison deltas, a peak-hour breakdown, a dine-in-vs-takeaway split, and real revenue % share on the top-5-dishes list — while keeping the existing chart/table/export components structurally unchanged.

**Architecture:** No schema changes. Rewrites `useReports(range)` to source every range-aware KPI from `usePaidOrders()` (the existing `limit(5000)` subscription, already used by the trend chart) instead of mixing it with the live `limit(100)` `useOrders()` subscription, so week/month ranges are complete. Adds 2 new small presentational components following this page's existing hand-built-chart convention (no new charting dependency).

**Tech Stack:** Next.js App Router, React client components, TypeScript, Tailwind CSS, Firebase Firestore.

**Spec:** `docs/superpowers/specs/2026-09-08-reports-stitch-parity-design.md`

## Global Constraints

- No automated test suite in this repo. Verify every task with `npx tsc --noEmit` and `npm run lint`; this session's sandbox cannot reliably reach `localhost:3000` from its browser tooling — rely on careful code-level tracing, and note explicitly in the report if browser verification wasn't possible.
- `src/lib/i18n/dictionaries.ts` may carry unrelated pre-existing uncommitted content from a separate in-flight feature. Before staging this file in any task, run `git status --porcelain` first — if it shows more than the keys that specific task added, stage with `git add -p` and select ONLY that task's own hunks. Never `git add -A`/`git add .`.
- Every new user-facing string goes into `src/lib/i18n/dictionaries.ts` in BOTH the `vi` object and the matching `en` object, using the exact key names given in each task.
- Only use Tailwind color/spacing tokens already defined in `tailwind.config.js` — this plan reuses tokens already proven throughout the Reports page (`bg-primary`, `bg-secondary`, `bg-surface-card`, `border-border-subtle`, `bg-surface-container`, etc.) and the `status-ready`/`error-container` tone tokens `MetricBentoCard` already uses.
- Commit messages end with:
  ```
  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
  ```

---

### Task 1: Range-aware KPIs + period-over-period comparison in `useReports`

**Files:**
- Modify: `src/lib/hooks/use-reports.ts`

**Interfaces:**
- Consumes: `usePaidOrders()` (already exists, `{ orders: Order[] }`, `limit(5000)`, ordered by `paidAt` desc); `useOrders()` (already exists, used only for `activeOrders` now); `getOrderType` (`@/lib/order-type`, already exists); `getWeekStart` (`@/lib/date-range`, already exists).
- Produces: `useReports(range)`'s return object gains `revenueDeltaPct: number | null`, `averageOrderDeltaPct: number | null`, `orderCount: number`, `orderCountDeltaPct: number | null`, `peakHours: Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; count: number; pct: number }>`, `orderTypeSplit: { dineInCount: number; takeoutCount: number; dineInPct: number; takeoutPct: number }`. `topItems` entries gain `pctOfRevenue: number | null`. `totalRevenue`/`averageOrder`/`activeOrders`/`topItems`/`paymentBreakdown`/`recentTransactions` keep their existing names and shapes, but are now computed over the SELECTED range's window (today / this-week-to-date / this-month-to-date), not hardcoded to "today". Later tasks (2-5) consume these new fields; nothing in this task depends on later tasks.

- [ ] **Step 1: Replace the file's per-range aggregation logic**

Read the current file first. Replace the entire file content with:

```ts
'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';
import { usePaidOrders } from './use-paid-orders';
import { Order } from '../types';
import { getOrderType } from '../order-type';
import { getWeekStart, formatDateShort } from '../date-range';

export type ReportRange = 'day' | 'week' | 'month';

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTH_LABELS = [
  'Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6',
  'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12',
];

const HOUR_BUCKETS: Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; startHour: number; endHour: number }> = [
  { key: 'earlyMorning', startHour: 6, endHour: 10 },
  { key: 'lunch', startHour: 10, endHour: 14 },
  { key: 'afternoon', startHour: 14, endHour: 18 },
  { key: 'dinner', startHour: 18, endHour: 23 },
];

function revenueInRange(orders: Order[], start: Date, end: Date): number {
  return orders
    .filter((o) => o.paidAt && o.paidAt >= start && o.paidAt < end)
    .reduce((sum, o) => sum + o.totalAmount, 0);
}

function buildRevenueByDay(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: Array<{ label: string; amount: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);
    days.push({
      label: `${WEEKDAY_LABELS[day.getDay()]} ${formatDateShort(day)}`,
      amount: revenueInRange(paidOrders, day, nextDay),
    });
  }
  return days;
}

function buildRevenueByWeek(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const currentWeekStart = getWeekStart(new Date());
  const weeks: Array<{ label: string; amount: number }> = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(currentWeekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    weeks.push({
      label: formatDateShort(weekStart),
      amount: revenueInRange(paidOrders, weekStart, weekEnd),
    });
  }
  return weeks;
}

function buildRevenueByMonth(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const now = new Date();
  const months: Array<{ label: string; amount: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    months.push({
      label: MONTH_LABELS[monthStart.getMonth()],
      amount: revenueInRange(paidOrders, monthStart, monthEnd),
    });
  }
  return months;
}

function getCurrentWindow(range: ReportRange, now: Date): { start: Date; end: Date } {
  if (range === 'day') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end: now };
  }
  if (range === 'week') {
    return { start: getWeekStart(now), end: now };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  return { start, end: now };
}

// The immediately preceding FULL period (not elapsed-time-matched — see spec
// for why this deliberate simplification is acceptable).
function getPreviousFullWindow(range: ReportRange, now: Date): { start: Date; end: Date } {
  if (range === 'day') {
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - 1);
    return { start, end };
  }
  if (range === 'week') {
    const end = getWeekStart(now);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return { start, end };
  }
  const end = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  return { start, end };
}

function percentDelta(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function useReports(range: ReportRange = 'day') {
  const { orders } = useOrders();
  const { orders: paidHistory } = usePaidOrders();

  return useMemo(() => {
    const now = new Date();
    const currentWindow = getCurrentWindow(range, now);
    const previousWindow = getPreviousFullWindow(range, now);

    const currentPaid = paidHistory.filter(
      (o) => o.paidAt && o.paidAt >= currentWindow.start && o.paidAt <= currentWindow.end
    );
    const previousPaid = paidHistory.filter(
      (o) => o.paidAt && o.paidAt >= previousWindow.start && o.paidAt < previousWindow.end
    );

    const totalRevenue = currentPaid.reduce((sum, o) => sum + o.totalAmount, 0);
    const previousRevenue = previousPaid.reduce((sum, o) => sum + o.totalAmount, 0);

    const averageOrder = currentPaid.length ? totalRevenue / currentPaid.length : 0;
    const previousAverageOrder = previousPaid.length ? previousRevenue / previousPaid.length : 0;

    const orderCount = currentPaid.length;
    const previousOrderCount = previousPaid.length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const activeOrders = orders.filter(
      (o) => o.createdAt >= today && o.status !== 'paid' && o.status !== 'cancelled'
    ).length;

    const topItemsMap: Record<string, { name: string; count: number; revenue: number }> = {};
    currentPaid.forEach((o) =>
      o.items.forEach((item) => {
        if (!topItemsMap[item.dishId]) topItemsMap[item.dishId] = { name: item.dishName, count: 0, revenue: 0 };
        topItemsMap[item.dishId].count += item.quantity;
        topItemsMap[item.dishId].revenue += item.totalPrice;
      })
    );
    const topItems = Object.values(topItemsMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        pctOfRevenue: totalRevenue > 0 ? Math.round((item.revenue / totalRevenue) * 100) : null,
      }));

    const byMethod = { qr_code: 0, cash: 0 };
    currentPaid.forEach((o) => {
      if (o.paymentMethod === 'qr_code') byMethod.qr_code += o.totalAmount;
      if (o.paymentMethod === 'cash') byMethod.cash += o.totalAmount;
    });
    const methodTotal = byMethod.qr_code + byMethod.cash || 1;

    const revenueByPeriod =
      range === 'week' ? buildRevenueByWeek(paidHistory)
      : range === 'month' ? buildRevenueByMonth(paidHistory)
      : buildRevenueByDay(paidHistory);

    const peakHours = HOUR_BUCKETS.map((bucket) => {
      const count = currentPaid.filter((o) => {
        const hour = o.paidAt!.getHours();
        return hour >= bucket.startHour && hour < bucket.endHour;
      }).length;
      return {
        key: bucket.key,
        count,
        pct: currentPaid.length > 0 ? Math.round((count / currentPaid.length) * 100) : 0,
      };
    });

    const dineInOrders = currentPaid.filter((o) => getOrderType(o) === 'dine_in');
    const takeoutOrders = currentPaid.filter((o) => getOrderType(o) === 'takeout');
    const dineInRevenue = dineInOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const takeoutRevenue = takeoutOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const orderTypeSplit = {
      dineInCount: dineInOrders.length,
      takeoutCount: takeoutOrders.length,
      dineInPct: totalRevenue > 0 ? Math.round((dineInRevenue / totalRevenue) * 100) : 0,
      takeoutPct: totalRevenue > 0 ? Math.round((takeoutRevenue / totalRevenue) * 100) : 0,
    };

    return {
      totalRevenue,
      revenueDeltaPct: percentDelta(totalRevenue, previousRevenue),
      averageOrder,
      averageOrderDeltaPct: percentDelta(averageOrder, previousAverageOrder),
      orderCount,
      orderCountDeltaPct: percentDelta(orderCount, previousOrderCount),
      activeOrders,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByPeriod,
      recentTransactions: currentPaid.slice(0, 10),
      peakHours,
      orderTypeSplit,
    };
  }, [orders, paidHistory, range]);
}
```

- [ ] **Step 2: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: with a zero-revenue previous period, every `*DeltaPct` field is `null` (not `Infinity`/`NaN`); `peakHours`' 4 buckets' `count` values sum to `currentPaid.length`; `orderTypeSplit.dineInCount + orderTypeSplit.takeoutCount === currentPaid.length`; `topItems[i].pctOfRevenue` is `null` when `totalRevenue === 0`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/hooks/use-reports.ts
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: make report KPIs range-aware and add period-over-period comparison

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 2: Wire real period-over-period deltas into the KPI cards

**Files:**
- Modify: `src/app/dashboard/reports/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.reports` and `en.reports`)

**Interfaces:**
- Consumes: `stats.revenueDeltaPct`, `stats.averageOrderDeltaPct` (produced by Task 1).
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Add i18n keys**

`vi.reports`: `totalRevenueWeek: 'Tổng doanh thu (Tuần này)',`, `totalRevenueMonth: 'Tổng doanh thu (Tháng này)',`, `noPriorPeriodData: 'Chưa có dữ liệu kỳ trước',`

`en.reports`: `totalRevenueWeek: 'Total Revenue (This Week)',`, `totalRevenueMonth: 'Total Revenue (This Month)',`, `noPriorPeriodData: 'No prior period data',`

- [ ] **Step 2: Add a delta-formatting helper and range-aware revenue label in `src/app/dashboard/reports/page.tsx`**

Read the current file first. Add this pure function above the `export default function ReportsPage()` line:

```ts
function getDeltaProps(
  deltaPct: number | null,
  neutralLabel: string
): { changeLabel: string; changeTone: 'positive' | 'negative' | 'neutral' } {
  if (deltaPct === null) return { changeLabel: neutralLabel, changeTone: 'neutral' };
  return {
    changeLabel: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`,
    changeTone: deltaPct > 0 ? 'positive' : deltaPct < 0 ? 'negative' : 'neutral',
  };
}
```

Inside the component, alongside the existing `RANGE_TITLES` const, add a range-aware revenue-card label map:

```ts
  const REVENUE_LABELS: Record<ReportRange, string> = {
    day: t('reports.totalRevenueToday'),
    week: t('reports.totalRevenueWeek'),
    month: t('reports.totalRevenueMonth'),
  };
```

Right after that, compute the two delta props:

```ts
  const revenueDelta = getDeltaProps(stats.revenueDeltaPct, t('reports.noPriorPeriodData'));
  const averageOrderDelta = getDeltaProps(stats.averageOrderDeltaPct, t('reports.noPriorPeriodData'));
```

- [ ] **Step 3: Wire them into the KPI card renders**

Change the first two `<MetricBentoCard>` calls (the third, "activeOrders" one, stays exactly as-is — a live in-progress count has no meaningful "previous period" comparison):

```tsx
        <MetricBentoCard
          label={REVENUE_LABELS[range]}
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel={revenueDelta.changeLabel}
          changeTone={revenueDelta.changeTone}
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label={t('reports.averageOrder')}
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel={averageOrderDelta.changeLabel}
          changeTone={averageOrderDelta.changeTone}
          barColor="bg-secondary"
          barWidthPct={50}
        />
```

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: switching the Ngày/Tuần/Tháng tabs changes the revenue card's LABEL (not just its value); a positive delta shows green/positive tone with a `+` sign, negative shows the error tone, and no-prior-data shows the neutral "Chưa có dữ liệu kỳ trước" label instead of a broken percentage.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/reports/page.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 3 new reports.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: show real period-over-period deltas on report KPI cards

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 3: Peak-hour breakdown panel

**Files:**
- Create: `src/components/reports/peak-hours-panel.tsx`
- Modify: `src/app/dashboard/reports/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.reports` and `en.reports`)

**Interfaces:**
- Consumes: `stats.peakHours` (produced by Task 1: `Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; count: number; pct: number }>`).
- Produces: `PeakHoursPanel` component. A later task adds a sibling component to the same grid row this task creates.

- [ ] **Step 1: Add i18n keys**

`vi.reports`: `peakHours: 'Khung giờ cao điểm',`, `hourEarlyMorning: 'Sáng sớm (6h-10h)',`, `hourLunch: 'Trưa (10h-14h)',`, `hourAfternoon: 'Chiều (14h-18h)',`, `hourDinner: 'Tối (18h-23h)',`, `ordersCount: '{{count}} đơn',`

`en.reports`: `peakHours: 'Peak Hours',`, `hourEarlyMorning: 'Early Morning (6-10am)',`, `hourLunch: 'Lunch (10am-2pm)',`, `hourAfternoon: 'Afternoon (2-6pm)',`, `hourDinner: 'Dinner (6-11pm)',`, `ordersCount: '{{count}} orders',`

- [ ] **Step 2: Create `src/components/reports/peak-hours-panel.tsx`**

```tsx
'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function PeakHoursPanel({
  peakHours,
}: {
  peakHours: Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; count: number; pct: number }>;
}) {
  const { t } = useLanguage();
  const HOUR_LABELS: Record<string, string> = {
    earlyMorning: t('reports.hourEarlyMorning'),
    lunch: t('reports.hourLunch'),
    afternoon: t('reports.hourAfternoon'),
    dinner: t('reports.hourDinner'),
  };

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{t('reports.peakHours')}</h3>
      <div className="space-y-stack-default">
        {peakHours.map((bucket) => (
          <div key={bucket.key}>
            <div className="flex justify-between text-body-md text-on-surface mb-1">
              <span>{HOUR_LABELS[bucket.key]}</span>
              <span className="font-bold">{bucket.pct}% ({t('reports.ordersCount', { count: bucket.count })})</span>
            </div>
            <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${bucket.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire it into `src/app/dashboard/reports/page.tsx`**

Add the import:

```ts
import { PeakHoursPanel } from '@/components/reports/peak-hours-panel';
```

Insert a new grid row right after the existing `<div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">` block containing `RevenueBarChart`/`PaymentDonutChart`, and before the topSellers/`TransactionTable` grid block:

```tsx
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-loose">
        <PeakHoursPanel peakHours={stats.peakHours} />
      </div>
```

(A later task adds a sibling panel into this same row.)

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: the 4 buckets' displayed `%` values sum to 100 (or close, due to independent rounding) when there's at least one order in the period; with zero orders in the period, every bucket shows `0%`.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/reports/page.tsx src/components/reports/peak-hours-panel.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 6 new reports.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real peak-hour breakdown panel to reports page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 4: Dine-in vs. takeaway split panel

**Files:**
- Create: `src/components/reports/order-type-split-panel.tsx`
- Modify: `src/app/dashboard/reports/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add a key to both `vi.reports` and `en.reports`)

**Interfaces:**
- Consumes: `stats.orderTypeSplit` (produced by Task 1: `{ dineInCount, takeoutCount, dineInPct, takeoutPct }`); the existing `orders.dineIn`/`orders.takeoutOption` i18n keys (already shipped for the Orders page — reused, not duplicated); `reports.ordersCount` (added by Task 3).
- Produces: `OrderTypeSplitPanel` component, rendered as the sibling Task 3 left room for in its grid row.

- [ ] **Step 1: Add i18n key**

`vi.reports`: `orderTypeSplit: 'Ăn tại quán và Mang về',`

`en.reports`: `orderTypeSplit: 'Dine-in vs. Takeaway',`

- [ ] **Step 2: Create `src/components/reports/order-type-split-panel.tsx`**

```tsx
'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function OrderTypeSplitPanel({
  dineInCount,
  takeoutCount,
  dineInPct,
  takeoutPct,
}: {
  dineInCount: number;
  takeoutCount: number;
  dineInPct: number;
  takeoutPct: number;
}) {
  const { t } = useLanguage();

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{t('reports.orderTypeSplit')}</h3>
      <div className="space-y-stack-default">
        <div>
          <div className="flex justify-between text-body-md text-on-surface mb-1">
            <span>{t('orders.dineIn')}</span>
            <span className="font-bold">{dineInPct}% ({t('reports.ordersCount', { count: dineInCount })})</span>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${dineInPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-body-md text-on-surface mb-1">
            <span>{t('orders.takeoutOption')}</span>
            <span className="font-bold">{takeoutPct}% ({t('reports.ordersCount', { count: takeoutCount })})</span>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-secondary" style={{ width: `${takeoutPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire it into `src/app/dashboard/reports/page.tsx`**

Read the current file first (Task 3 already added the grid row containing `<PeakHoursPanel>`). Add the import:

```ts
import { OrderTypeSplitPanel } from '@/components/reports/order-type-split-panel';
```

Add `<OrderTypeSplitPanel>` as a sibling inside the grid row Task 3 created:

```tsx
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-loose">
        <PeakHoursPanel peakHours={stats.peakHours} />
        <OrderTypeSplitPanel
          dineInCount={stats.orderTypeSplit.dineInCount}
          takeoutCount={stats.orderTypeSplit.takeoutCount}
          dineInPct={stats.orderTypeSplit.dineInPct}
          takeoutPct={stats.orderTypeSplit.takeoutPct}
        />
      </div>
```

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: `dineInPct + takeoutPct` equals `100` (or `0` when there's no revenue in the period, matching Task 1's `totalRevenue > 0` guard); `dineInCount + takeoutCount` equals the period's total paid-order count.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/reports/page.tsx src/components/reports/order-type-split-panel.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 1 new reports.orderTypeSplit hunk (vi + en)
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real dine-in vs takeaway split panel to reports page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 5: Real revenue % share on the top-5-dishes list

**Files:**
- Modify: `src/app/dashboard/reports/page.tsx`

**Interfaces:**
- Consumes: `stats.topItems[].pctOfRevenue` (produced by Task 1: `number | null`).
- Produces: nothing consumed by later tasks — this is the final task in the plan.

- [ ] **Step 1: Render the percentage in the topSellers list**

Read the current file first (Tasks 1-4 already added deltas and the two new panels — preserve all of that). Find the existing topSellers render block:

```tsx
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{t('reports.unitsSold', { count: item.count })}</p>
                  </div>
                  <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                </div>
              ))
```

Change it to:

```tsx
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{t('reports.unitsSold', { count: item.count })}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                    {item.pctOfRevenue !== null && (
                      <p className="text-xs text-text-muted">{item.pctOfRevenue}%</p>
                    )}
                  </div>
                </div>
              ))
```

- [ ] **Step 2: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: when `totalRevenue === 0` for the period, no `%` text renders under any dish's revenue figure (matches Task 1's `null` guard, avoiding a fabricated "0%" or `NaN%`); the sum of all visible dishes' percentages is ≤100 (expected to be less than 100 when more than 5 distinct dishes were sold in the period, since only the top 5 are shown).

- [ ] **Step 3: Commit**

```bash
git add src/app/dashboard/reports/page.tsx
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: show real revenue percentage share on top-5-dishes list

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```
