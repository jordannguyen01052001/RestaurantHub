# Order Type, Reports Overhaul, and Excel Import/Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an explicit Dine-in/Takeout choice to order creation (reflected in Reports), fix the broken "Revenue by Day" chart, add a Day/Week/Month toggle to Reports, add Excel export of transactions for a chosen week/month, and add Excel import for bulk menu-item creation.

**Architecture:** Extend the `Order` type with an `orderType` field threaded through the existing Firestore write path (`createOrder`). Rework `useReports()` to compute rolling day/week/month revenue buckets from already-loaded orders (no new Firestore reads). Add two small client-side utility modules (`excel-export.ts`, `excel-import.ts`) built on the new `xlsx` npm package, wired into the existing Reports and Menu pages.

**Tech Stack:** Next.js (App Router), TypeScript, Firebase Firestore (client SDK), Tailwind CSS, `xlsx` (SheetJS) — new dependency for Excel read/write, runs entirely client-side (no new backend/API route).

## Global Constraints

- No test framework is configured in this repo (no test script, no `*.test.*` files) — verification for every task is `npx tsc --noEmit`, `npm run lint` on touched files, and reading the code/manual reasoning. Do not introduce a test framework.
- Historical `Order` documents in Firestore predate `orderType` — every read path must fall back via `getOrderType()` (Task 1), never assume the field exists.
- All Firestore reads reuse the existing `useOrders()` subscription (already loads full order history) — do not add a new Firestore listener/collection for any of these features.
- New interactive UI text introduced by this plan (toggle labels, buttons, selects) is in Vietnamese, matching the request; do not translate existing English UI copy elsewhere on the same pages.
- `xlsx` is the only new npm dependency this plan introduces — do not add any other charting/Excel/CSV library.

---

### Task 1: Add `orderType` to the data model + a shared fallback helper

**Files:**
- Modify: `src/lib/types/order.ts`
- Create: `src/lib/order-type.ts`

**Interfaces:**
- Produces: `OrderType = 'dine_in' | 'takeout'` (exported from `src/lib/types/order.ts`, re-exported via `src/lib/types/index.ts`'s existing `export * from './order'`), `Order.orderType: OrderType` (required on new writes, absent on legacy docs), `getOrderType(order: Pick<Order, 'orderType' | 'tableId'>): OrderType`, `getOrderTypeLabel(order: Pick<Order, 'orderType' | 'tableId'>): string` (both from `src/lib/order-type.ts`) — consumed by Tasks 2, 4, 7.

- [ ] **Step 1: Add the type and field**

In `src/lib/types/order.ts`, add the new type and field:

```ts
export interface OrderItem {
  dishId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'paid' | 'cancelled';
export type PaymentMethod = 'qr_code' | 'cash' | null;
export type OrderType = 'dine_in' | 'takeout';

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string | null;
  tableLabel: string | null;
  orderType: OrderType;
  createdBy: string;
  createdAt: Date;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paidAt: Date | null;
  paidBy: string | null;
  notes?: string;
  updatedAt: Date;
  updatedBy?: string;
}
```

(Leave `Transaction` below unchanged.)

- [ ] **Step 2: Create the fallback helper**

Create `src/lib/order-type.ts`:

```ts
import { Order, OrderType } from './types';

export function getOrderType(order: Pick<Order, 'orderType' | 'tableId'>): OrderType {
  return order.orderType ?? (order.tableId ? 'dine_in' : 'takeout');
}

export function getOrderTypeLabel(order: Pick<Order, 'orderType' | 'tableId'>): string {
  return getOrderType(order) === 'dine_in' ? 'Dine-in' : 'Takeout';
}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: errors in files that construct `Order` objects or call `createOrder`/`createNewOrder` without `orderType` yet (e.g. `src/lib/firestore.ts`, `src/lib/hooks/use-orders.ts`, `src/app/dashboard/orders/page.tsx`, `src/components/orders/cart-drawer.tsx`) — these are EXPECTED and fixed in Tasks 2-3. Confirm there are no OTHER errors (e.g. nothing wrong in `order-type.ts` itself).

- [ ] **Step 4: Commit**

```bash
git add src/lib/types/order.ts src/lib/order-type.ts
git commit -m "feat: add orderType field and fallback helper to Order"
```

---

### Task 2: Explicit Dine-in/Takeout toggle in the order-creation UI

**Files:**
- Modify: `src/components/orders/cart-drawer.tsx`
- Modify: `src/app/dashboard/orders/page.tsx:39-50`
- Modify: `src/lib/hooks/use-orders.ts:31-42`
- Modify: `src/lib/firestore.ts:74-117` (`createOrder`)

**Interfaces:**
- Consumes: `OrderType` (Task 1).
- Produces: `CartDrawer`'s `onSubmit: (orderType: OrderType, tableId: string | null, notes: string) => Promise<void>` (replaces the old 2-arg signature) — consumed by `page.tsx`. `useOrders().createNewOrder(items, totalAmount, orderType, tableId, tableLabel, notes?)` (new parameter position: `orderType` inserted after `totalAmount`) — no other task depends on this signature, but keep it exact since it's called from `page.tsx` in this same task.

- [ ] **Step 1: Rewrite `CartDrawer`**

Replace the full contents of `src/components/orders/cart-drawer.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { OrderItem, RestaurantTable, OrderType } from '@/lib/types';

export function CartDrawer({
  items,
  total,
  tables,
  onUpdateQuantity,
  onRemove,
  onClose,
  onSubmit,
  submitting,
}: {
  items: OrderItem[];
  total: number;
  tables: RestaurantTable[];
  onUpdateQuantity: (dishId: string, quantity: number) => void;
  onRemove: (dishId: string) => void;
  onClose: () => void;
  onSubmit: (orderType: OrderType, tableId: string | null, notes: string) => Promise<void>;
  submitting: boolean;
}) {
  const [orderType, setOrderType] = useState<OrderType>('takeout');
  const [tableId, setTableId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const freeTables = tables.filter((t) => t.status === 'free');

  const canSubmit = orderType === 'takeout' || (orderType === 'dine_in' && tableId !== '');

  const handleSubmit = async () => {
    await onSubmit(orderType, orderType === 'dine_in' ? tableId : null, notes);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-[60]">
      <div className="bg-surface-card rounded-t-2xl md:rounded-2xl shadow-2xl w-full md:max-w-lg max-h-[calc(100vh-5rem)] md:max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-card border-b border-border-subtle p-gutter-desktop flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">Your Order</h2>
          <button onClick={onClose} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop space-y-stack-default pb-8">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOrderType('dine_in')}
              className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
                orderType === 'dine_in'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
              }`}
            >
              Ăn tại quán
            </button>
            <button
              type="button"
              onClick={() => setOrderType('takeout')}
              className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
                orderType === 'takeout'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
              }`}
            >
              Mang về
            </button>
          </div>

          {items.map((item) => (
            <div key={item.dishId} className="flex justify-between items-center border-b border-border-subtle pb-3">
              <div className="flex-1">
                <p className="font-label-md text-label-md">{item.dishName}</p>
                <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ each</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity - 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  −
                </button>
                <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity + 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  +
                </button>
                <button onClick={() => onRemove(item.dishId)} className="text-error ml-2">
                  <span className="material-symbols-outlined text-[20px]">delete</span>
                </button>
              </div>
            </div>
          ))}

          {orderType === 'dine_in' && (
            <div>
              <label className="font-label-md text-label-md text-on-surface-variant">Chọn bàn</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="">-- Chọn bàn --</option>
                {freeTables.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-between font-headline-md text-headline-md pt-2">
            <span>Total</span>
            <span>{total.toLocaleString()}đ</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || items.length === 0 || !canSubmit}
            className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {submitting ? 'Placing order...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update `createOrder` in `src/lib/firestore.ts`**

Replace the `createOrder` function signature and body (currently lines 74-117):

```ts
export async function createOrder(
  restaurantId: string,
  userId: string,
  items: Order['items'],
  totalAmount: number,
  orderType: Order['orderType'],
  tableId: string | null,
  tableLabel: string | null,
  notes?: string
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'orders'), {
    restaurantId,
    tableId,
    tableLabel,
    orderType,
    createdBy: userId,
    createdAt: Timestamp.now(),
    items,
    status: 'pending',
    totalAmount,
    paymentMethod: null,
    paidAt: null,
    paidBy: null,
    notes: notes || null,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  if (tableId) {
    const tableRef = doc(firestore, 'restaurants', restaurantId, 'tables', tableId);
    const tableSnap = await getDoc(tableRef);
    const wasAlreadyOccupied = tableSnap.data()?.status === 'occupied';
    await updateDoc(tableRef, {
      status: 'occupied',
      currentOrderId: docRef.id,
      updatedAt: Timestamp.now(),
      ...(wasAlreadyOccupied ? {} : { occupiedSince: Timestamp.now() }),
    });
  }

  await createNotification(
    restaurantId,
    'new_order',
    `New order${tableLabel ? ` for ${tableLabel}` : ' (takeout)'} — ${totalAmount.toLocaleString()}đ`,
    userId,
    docRef.id
  );

  return docRef.id;
}
```

(Only the function signature gains the `orderType` parameter and the doc-write gains `orderType,` — the table-occupancy logic already present is unchanged.)

- [ ] **Step 3: Update `createNewOrder` in `src/lib/hooks/use-orders.ts`**

Replace the `createNewOrder` callback (currently lines 31-42):

```ts
  const createNewOrder = useCallback(
    async (
      items: OrderItem[],
      totalAmount: number,
      orderType: Order['orderType'],
      tableId: string | null,
      tableLabel: string | null,
      notes?: string
    ) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, orderType, tableId, tableLabel, notes);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );
```

- [ ] **Step 4: Update `handleSubmit` in `src/app/dashboard/orders/page.tsx`**

Replace `handleSubmit` (currently lines 39-50):

```tsx
  const handleSubmit = async (orderType: OrderType, tableId: string | null, notes: string) => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const orderId = await createNewOrder(cart.items, cart.total, orderType, tableId, table?.label || null, notes);
      cart.clear();
      setCartOpen(false);
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };
```

This file currently has no import from `@/lib/types`. Add a new import line near the top, alongside the other imports (e.g. right after the `useOrders` import):

```tsx
import { OrderType } from '@/lib/types';
```

- [ ] **Step 5: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors (this resolves the Task 1 expected errors).

- [ ] **Step 6: Manually verify the toggle**

Run: `npm run dev`, open the Orders page, add an item to cart, open the cart drawer. Confirm: "Mang về" is selected by default and no table selector shows; clicking "Ăn tại quán" reveals the table select and disables "Place Order" until a table is chosen; placing a takeout order works with no table.

- [ ] **Step 7: Commit**

```bash
git add src/components/orders/cart-drawer.tsx src/app/dashboard/orders/page.tsx src/lib/hooks/use-orders.ts src/lib/firestore.ts
git commit -m "feat: require explicit dine-in/takeout choice when placing an order"
```

---

### Task 3: Show Order Type in the Transaction table

**Files:**
- Modify: `src/components/reports/transaction-table.tsx`

**Interfaces:**
- Consumes: `getOrderTypeLabel` (Task 1).

- [ ] **Step 1: Add the column**

Replace the full contents of `src/components/reports/transaction-table.tsx`:

```tsx
'use client';

import { Order } from '@/lib/types';
import { getOrderTypeLabel } from '@/lib/order-type';

export function TransactionTable({ orders }: { orders: Order[] }) {
  return (
    <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h3 className="font-headline-md text-headline-md text-on-surface">Transaction History</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">ID</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Table</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Type</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Method</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-desktop py-4 font-label-md text-label-md">#{o.id.slice(-6).toUpperCase()}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.tableLabel || 'Takeout'}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{getOrderTypeLabel(o)}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.paymentMethod === 'qr_code' ? 'QR Code' : 'Cash'}</td>
                <td className="px-gutter-desktop py-4 font-bold text-right">{o.totalAmount.toLocaleString()}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/reports/transaction-table.tsx
git commit -m "feat: show order type column in transaction history"
```

---

### Task 4: Date-range helper utilities

**Files:**
- Create: `src/lib/date-range.ts`

**Interfaces:**
- Produces: `getWeekStart(date: Date): Date`, `getWeekRange(isoWeek: string): { start: Date; end: Date }`, `getMonthRange(isoMonth: string): { start: Date; end: Date }`, `formatDateShort(date: Date): string` — consumed by Tasks 5 and 7.

- [ ] **Step 1: Create the module**

Create `src/lib/date-range.ts`:

```ts
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay() || 7; // Sunday (0) becomes 7, so Mon=1..Sun=7
  d.setDate(d.getDate() - day + 1);
  return d;
}

export function getWeekRange(isoWeek: string): { start: Date; end: Date } {
  const [yearStr, weekStr] = isoWeek.split('-W');
  const year = Number(yearStr);
  const week = Number(weekStr);
  const jan4 = new Date(year, 0, 4);
  const week1Monday = getWeekStart(jan4);
  const start = new Date(week1Monday);
  start.setDate(week1Monday.getDate() + (week - 1) * 7);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export function getMonthRange(isoMonth: string): { start: Date; end: Date } {
  const [yearStr, monthStr] = isoMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  const start = new Date(year, month, 1, 0, 0, 0, 0);
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export function formatDateShort(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}
```

`isoWeek` follows the format produced by an `<input type="week">` element, e.g. `"2026-W27"`. `isoMonth` follows `<input type="month">`'s format, e.g. `"2026-07"`.

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors.

- [ ] **Step 3: Manually sanity-check the week/month math**

This is pure date arithmetic with no external dependencies, so hand-trace it against these two cases and record both in your report:

- `getMonthRange('2026-07')` must produce `start = 2026-07-01T00:00:00.000` and `end = 2026-07-31T23:59:59.999` (July has 31 days, so `new Date(2026, 7, 0)` — month index 7 is August, day 0 rolls back to the last day of July).
- `getWeekRange('2026-W01')` must produce a `start` that is a Monday. Trace it: `jan4 = new Date(2026, 0, 4)` is 2026-01-04, a Sunday; `getWeekStart` computes `day = d.getDay() || 7` → `0 || 7` → `7`, so `d.setDate(4 - 7 + 1)` → `d.setDate(-2)` → rolls back to `2025-12-29` (a Monday). Confirm `start.getDay() === 1` (Monday) in your trace.

If either trace doesn't check out, fix the implementation before moving on — don't just log the discrepancy.

- [ ] **Step 4: Commit**

```bash
git add src/lib/date-range.ts
git commit -m "feat: add week/month date-range helper utilities"
```

---

### Task 5: Fix "Revenue by Day" and add Day/Week/Month aggregation

**Files:**
- Modify: `src/lib/hooks/use-reports.ts`

**Interfaces:**
- Consumes: `getWeekStart`, `formatDateShort` (Task 4).
- Produces: `type ReportRange = 'day' | 'week' | 'month'`, `useReports(range: ReportRange = 'day')` returning `{ ..., revenueByPeriod: Array<{ label: string; amount: number }> }` (renamed from `revenueByDay`) — consumed by Task 6.

- [ ] **Step 1: Rewrite the hook**

Replace the full contents of `src/lib/hooks/use-reports.ts`:

```ts
'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';
import { Order } from '../types';
import { getWeekStart, formatDateShort } from '../date-range';

export type ReportRange = 'day' | 'week' | 'month';

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTH_LABELS = [
  'Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6',
  'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12',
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

export function useReports(range: ReportRange = 'day') {
  const { orders } = useOrders();

  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todays = orders.filter((o) => o.createdAt >= today);
    const paid = todays.filter((o) => o.status === 'paid');
    const allPaid = orders.filter((o) => o.status === 'paid');

    const totalRevenue = paid.reduce((sum, o) => sum + o.totalAmount, 0);
    const averageOrder = paid.length ? totalRevenue / paid.length : 0;

    const topItemsMap: Record<string, { name: string; count: number; revenue: number }> = {};
    todays.forEach((o) =>
      o.items.forEach((item) => {
        if (!topItemsMap[item.dishId]) topItemsMap[item.dishId] = { name: item.dishName, count: 0, revenue: 0 };
        topItemsMap[item.dishId].count += item.quantity;
        topItemsMap[item.dishId].revenue += item.totalPrice;
      })
    );
    const topItems = Object.values(topItemsMap).sort((a, b) => b.count - a.count).slice(0, 5);

    const byMethod = { qr_code: 0, cash: 0 };
    paid.forEach((o) => {
      if (o.paymentMethod === 'qr_code') byMethod.qr_code += o.totalAmount;
      if (o.paymentMethod === 'cash') byMethod.cash += o.totalAmount;
    });
    const methodTotal = byMethod.qr_code + byMethod.cash || 1;

    const revenueByPeriod =
      range === 'week' ? buildRevenueByWeek(allPaid)
      : range === 'month' ? buildRevenueByMonth(allPaid)
      : buildRevenueByDay(allPaid);

    return {
      totalRevenue,
      averageOrder,
      activeOrders: todays.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByPeriod,
      recentTransactions: paid.slice(0, 10),
    };
  }, [orders, range]);
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: an error in `src/app/dashboard/reports/page.tsx` (`stats.revenueByDay` no longer exists; `useReports()` call site doesn't pass `range` yet) — EXPECTED, fixed in Task 6. Confirm there are no OTHER errors, specifically none within `use-reports.ts` itself.

- [ ] **Step 3: Commit**

```bash
git add src/lib/hooks/use-reports.ts
git commit -m "fix: compute Revenue by Day from real calendar dates, add week/month aggregation"
```

---

### Task 6: Day/Week/Month toggle on the Reports page

**Files:**
- Modify: `src/components/reports/revenue-bar-chart.tsx`
- Modify: `src/app/dashboard/reports/page.tsx`

**Interfaces:**
- Consumes: `useReports(range)`, `ReportRange` (Task 5).
- Produces: `RevenueBarChart`'s new required `title: string` prop.

- [ ] **Step 1: Make the chart title a prop**

Replace the full contents of `src/components/reports/revenue-bar-chart.tsx`:

```tsx
'use client';

export function RevenueBarChart({
  data,
  title,
}: {
  data: Array<{ label: string; amount: number }>;
  title: string;
}) {
  const max = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="lg:col-span-2 bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{title}</h3>
      <div className="h-64 flex items-end justify-between gap-2 pt-8">
        {data.map((d) => (
          <div key={d.label} className="flex-1 flex flex-col items-center group">
            <div
              className="w-full bg-primary/30 hover:bg-primary/50 rounded-t-lg transition-all"
              style={{ height: `${(d.amount / max) * 100}%`, minHeight: '2px' }}
            />
            <p className="text-[10px] mt-2 font-bold text-text-muted">{d.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add the range toggle to the Reports page**

In `src/app/dashboard/reports/page.tsx`, apply these changes:

Update the import line:
```tsx
import { useReports, ReportRange } from '@/lib/hooks/use-reports';
```

Add range state right after `const stats = useReports();` is replaced — the full updated component body:

```tsx
'use client';

import { useState } from 'react';
import { useReports, ReportRange } from '@/lib/hooks/use-reports';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { MetricBentoCard } from '@/components/reports/metric-bento-card';
import { RevenueBarChart } from '@/components/reports/revenue-bar-chart';
import { PaymentDonutChart } from '@/components/reports/payment-donut-chart';
import { TransactionTable } from '@/components/reports/transaction-table';
import { AccessDenied } from '@/components/common/access-denied';

const RANGE_TITLES: Record<ReportRange, string> = {
  day: 'Revenue by Day',
  week: 'Revenue by Week',
  month: 'Revenue by Month',
};

const RANGE_TABS: Array<{ value: ReportRange; label: string }> = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

export default function ReportsPage() {
  const { canManage } = useRestaurant();
  const [range, setRange] = useState<ReportRange>('day');
  const stats = useReports(range);

  if (!canManage) return <AccessDenied message="Reports are available to managers and admins only." />;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Analytics & Reporting</h1>
        <p className="text-body-md text-text-muted">Insightful data to drive your kitchen&apos;s efficiency.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-stack-loose">
        <MetricBentoCard
          label="Total Revenue (Today)"
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="positive"
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label="Average Order"
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="neutral"
          barColor="bg-secondary"
          barWidthPct={50}
        />
        <MetricBentoCard
          label="Active Orders"
          value={String(stats.activeOrders)}
          changeLabel="Now"
          changeTone="neutral"
          barColor="bg-tertiary"
          barWidthPct={65}
        />
      </div>

      <div className="flex gap-2">
        {RANGE_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setRange(tab.value)}
            className={`px-4 py-2 rounded-full font-label-md text-label-md ${
              range === tab.value ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <RevenueBarChart data={stats.revenueByPeriod} title={RANGE_TITLES[range]} />
        <PaymentDonutChart qrPct={stats.paymentBreakdown.qrPct} cashPct={stats.paymentBreakdown.cashPct} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h3 className="font-headline-md text-headline-md text-on-surface mb-gutter-desktop">Top Sellers</h3>
          <div className="space-y-gutter-desktop">
            {stats.topItems.length === 0 ? (
              <p className="text-text-muted text-center py-4">No sales yet today</p>
            ) : (
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{item.count} units sold</p>
                  </div>
                  <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                </div>
              ))
            )}
          </div>
        </div>
        <TransactionTable orders={stats.recentTransactions} />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors (this resolves the Task 5 expected error).

- [ ] **Step 4: Manually verify the toggle**

Run: `npm run dev`, open Reports as a manager. Confirm the Ngày/Tuần/Tháng buttons switch both the chart title and the bars' data, and "Ngày" no longer shows all-zero/empty bars if any orders have been paid in the last 7 days.

- [ ] **Step 5: Commit**

```bash
git add src/components/reports/revenue-bar-chart.tsx src/app/dashboard/reports/page.tsx
git commit -m "feat: add Day/Week/Month toggle to the Revenue chart"
```

---

### Task 7: Excel export utility + wiring on the Reports page

**Files:**
- Modify: `package.json` (add `xlsx` dependency)
- Create: `src/lib/excel-export.ts`
- Modify: `src/app/dashboard/reports/page.tsx`

**Interfaces:**
- Consumes: `getWeekRange`, `getMonthRange` (Task 4), `getOrderTypeLabel` (Task 1).
- Produces: `exportOrdersToExcel(orders: Order[], filename: string): void` (from `src/lib/excel-export.ts`) — no other task consumes this, but keep the name exact since Task 9's report-writer may reference it for consistency.

- [ ] **Step 1: Install the dependency**

Run: `npm install xlsx`
Expected: `package.json` and `package-lock.json` gain an `xlsx` entry; command exits 0.

- [ ] **Step 2: Create the export utility**

Create `src/lib/excel-export.ts`:

```ts
import * as XLSX from 'xlsx';
import { Order } from './types';
import { getOrderTypeLabel } from './order-type';

export function exportOrdersToExcel(orders: Order[], filename: string): void {
  const rows = orders.map((o) => ({
    'Ngày': o.paidAt ? o.paidAt.toLocaleDateString('vi-VN') : '',
    'Mã đơn': `#${o.id.slice(-6).toUpperCase()}`,
    'Bàn / Loại đơn': o.tableLabel || getOrderTypeLabel(o),
    'Phương thức': o.paymentMethod === 'qr_code' ? 'QR Code' : 'Cash',
    'Số tiền': o.totalAmount,
  }));

  const total = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  rows.push({
    'Ngày': '',
    'Mã đơn': '',
    'Bàn / Loại đơn': '',
    'Phương thức': 'Tổng cộng',
    'Số tiền': total,
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Revenue');
  XLSX.writeFile(workbook, filename);
}
```

- [ ] **Step 3: Add the export section to the Reports page**

In `src/app/dashboard/reports/page.tsx`, add these imports alongside the existing ones:

```tsx
import { useState } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { getWeekRange, getMonthRange } from '@/lib/date-range';
import { exportOrdersToExcel } from '@/lib/excel-export';
```

(`useState` is already imported from Task 6 — do not duplicate the import line, just add the other three.)

Inside the `ReportsPage` component, after `const stats = useReports(range);`, add:

```tsx
  const { orders } = useOrders();
  const [exportType, setExportType] = useState<'week' | 'month'>('week');
  const [exportValue, setExportValue] = useState('');

  const handleExport = () => {
    if (!exportValue) return;
    const { start, end } = exportType === 'week' ? getWeekRange(exportValue) : getMonthRange(exportValue);
    const filtered = orders.filter((o) => o.status === 'paid' && o.paidAt && o.paidAt >= start && o.paidAt <= end);
    exportOrdersToExcel(filtered, `revenue-${exportValue}.xlsx`);
  };
```

Add this new section in the JSX, directly after the `RANGE_TABS` toggle `<div>` block and before the `<div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">` that renders `RevenueBarChart`:

```tsx
      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle flex flex-wrap items-end gap-4">
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Loại kỳ</label>
          <select
            value={exportType}
            onChange={(e) => {
              setExportType(e.target.value as 'week' | 'month');
              setExportValue('');
            }}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          >
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
          </select>
        </div>
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Chọn kỳ</label>
          <input
            type={exportType}
            value={exportValue}
            onChange={(e) => setExportValue(e.target.value)}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          />
        </div>
        <button
          onClick={handleExport}
          disabled={!exportValue}
          className="px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          Xuất Excel
        </button>
      </div>
```

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors.

- [ ] **Step 5: Manually verify export**

Run: `npm run dev`, open Reports as a manager, pick "Tuần", choose a week that has paid orders (or "Tháng" + a month), click "Xuất Excel". Confirm a `.xlsx` file downloads and opens with the expected columns and a totals row.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/lib/excel-export.ts src/app/dashboard/reports/page.tsx
git commit -m "feat: export transactions for a chosen week or month to Excel"
```

---

### Task 8: Allow `available` to be set on menu-item creation

**Files:**
- Modify: `src/lib/firestore.ts:211-228` (`createMenuItem`)
- Modify: `src/lib/hooks/use-menus.ts:29-35` (`addMenu`)

**Interfaces:**
- Produces: `createMenuItem(restaurantId, name, category, price, description?, image?, available = true)`, `useMenus().addMenu(name, category, price, description?, image?, available = true)` — consumed by Task 10. Both existing call sites (the manual "Add Dish" form) pass 4-5 args today and remain valid since the new parameter is optional with a default.

- [ ] **Step 1: Update `createMenuItem`**

In `src/lib/firestore.ts`, replace `createMenuItem` (currently lines 211-228):

```ts
export async function createMenuItem(
  restaurantId: string,
  name: string,
  category: string,
  price: number,
  description?: string,
  image?: string,
  available: boolean = true
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'menus'), {
    restaurantId,
    name,
    category,
    description: description || null,
    price,
    image: image || null,
    available,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}
```

- [ ] **Step 2: Update `addMenu`**

In `src/lib/hooks/use-menus.ts`, replace the `addMenu` callback (currently lines 29-35):

```ts
  const addMenu = useCallback(
    (name: string, category: string, price: number, description?: string, image?: string, available = true) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createMenuItem(user.restaurantId, name, category, price, description, image, available);
    },
    [user?.restaurantId]
  );
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors (existing calls to `addMenu`/`createMenuItem` with fewer args remain valid due to the default parameter).

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts src/lib/hooks/use-menus.ts
git commit -m "feat: allow available flag to be set when creating a menu item"
```

---

### Task 9: Excel import parsing utility for menu items

**Files:**
- Create: `src/lib/excel-import.ts`

**Interfaces:**
- Produces: `interface MenuImportRow { name: string; category: string; price: number; description?: string; available: boolean }`, `interface MenuImportResult { valid: MenuImportRow[]; errorCount: number }`, `parseMenuImportFile(file: File): Promise<MenuImportResult>` — consumed by Task 10.

- [ ] **Step 1: Create the utility**

Create `src/lib/excel-import.ts`:

```ts
import * as XLSX from 'xlsx';

export interface MenuImportRow {
  name: string;
  category: string;
  price: number;
  description?: string;
  available: boolean;
}

export interface MenuImportResult {
  valid: MenuImportRow[];
  errorCount: number;
}

export async function parseMenuImportFile(file: File): Promise<MenuImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const valid: MenuImportRow[] = [];
  let errorCount = 0;

  for (const raw of rawRows) {
    const normalized: Record<string, unknown> = {};
    for (const key of Object.keys(raw)) {
      normalized[key.trim().toLowerCase()] = raw[key];
    }

    const name = typeof normalized.name === 'string' ? normalized.name.trim() : '';
    const category = typeof normalized.category === 'string' ? normalized.category.trim() : '';
    const price = Number(normalized.price);
    const description = typeof normalized.description === 'string' ? normalized.description.trim() : '';
    const availableRaw = normalized.available;
    const available =
      availableRaw === undefined || availableRaw === ''
        ? true
        : availableRaw === true ||
          availableRaw === 1 ||
          String(availableRaw).trim().toLowerCase() === 'true';

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      errorCount += 1;
      continue;
    }

    valid.push({ name, category, price, description: description || undefined, available });
  }

  return { valid, errorCount };
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/excel-import.ts
git commit -m "feat: add Excel parsing utility for bulk menu-item import"
```

---

### Task 10: Import Excel UI on the Menu page

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`

**Interfaces:**
- Consumes: `parseMenuImportFile`, `MenuImportResult` (Task 9), `addMenu` with `available` param (Task 8).

- [ ] **Step 1: Add the import button and handler**

In `src/app/dashboard/menu/page.tsx`, update the imports at the top:

```tsx
'use client';

import { useState, useMemo, useRef } from 'react';
import { useMenus } from '@/lib/hooks/use-menus';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { MenuTable } from '@/components/menu/menu-table';
import { MenuCardGrid } from '@/components/menu/menu-card-grid';
import { DishForm } from '@/components/menu/dish-form';
import { AccessDenied } from '@/components/common/access-denied';
import { parseMenuImportFile } from '@/lib/excel-import';
```

Inside the `MenuPage` component, after the existing `const [adding, setAdding] = useState(false);` line, add:

```tsx
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
```

After the existing `handleAdd` function, add:

```tsx
  const handleImport = async (file: File) => {
    setImporting(true);
    setImportSummary(null);
    try {
      const { valid, errorCount } = await parseMenuImportFile(file);
      for (const row of valid) {
        await addMenu(row.name, row.category, row.price, row.description, undefined, row.available);
      }
      setImportSummary(`${valid.length} món đã import, ${errorCount} dòng lỗi.`);
    } catch (err) {
      setImportSummary(`Import thất bại: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setImporting(false);
    }
  };
```

- [ ] **Step 2: Add the button and hidden file input to the JSX**

Locate this block (the desktop "Add New Dish" button, inside the `<header>`):

```tsx
        <button
          onClick={() => setShowForm(true)}
          className="hidden md:flex bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg items-center gap-base"
        >
          <span className="material-symbols-outlined">add</span>
          Add New Dish
        </button>
```

Replace it with (adds an Import Excel button and hidden file input alongside it):

```tsx
        <div className="hidden md:flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base disabled:opacity-50"
          >
            <span className="material-symbols-outlined">upload_file</span>
            {importing ? 'Đang import...' : 'Import Excel'}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base"
          >
            <span className="material-symbols-outlined">add</span>
            Add New Dish
          </button>
        </div>
```

Then, directly below the `</header>` closing tag, add the summary message:

```tsx
      {importSummary && (
        <p className="text-body-md text-on-surface-variant bg-surface-container-low rounded-lg px-4 py-3">
          {importSummary}
        </p>
      )}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: zero errors.

- [ ] **Step 4: Manually verify import**

Run: `npm run dev`, sign in as a manager, go to Menu. Create a small `.xlsx` file with header row `name, category, price` and 2-3 data rows (one with a missing `name` to test error counting), click "Import Excel", select the file. Confirm the summary message shows the correct valid/error counts and the new items appear in the menu list.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/menu/page.tsx
git commit -m "feat: bulk-import menu items from an Excel file"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan (pre-existing warnings in untouched files, e.g. `src/lib/hooks/use-team.ts`, are not this plan's concern).
- [ ] Full manual walkthrough: place one dine-in order and one takeout order → confirm both appear correctly typed in Reports' Transaction table → switch Reports between Ngày/Tuần/Tháng → export a week and a month to Excel and open both files → import a small test `.xlsx` on the Menu page and confirm the new dishes appear.

## Known follow-up (found during Task 7 review, out of scope for this plan)

**RESOLVED** by `docs/superpowers/plans/2026-07-06-fix-100-order-cap.md`. `subscribeToOrders` (`src/lib/firestore.ts:148-156`) queries `orderBy('createdAt', 'desc')` with `limit(100)`. This plan's Architecture section assumed `useOrders()` already loads "full order history" — it doesn't. For a restaurant with more than 100 total orders, the Week/Month revenue chart (Task 5/6) and the Excel export (Task 7) will silently omit older paid orders that fall outside the most-recent-100 window, understating revenue with no warning to the user. Not introduced by this plan; flagged as a separate follow-up task (raise/increase the limit, or paginate, or query by `paidAt` range directly) rather than fixed here. Fixed by adding a separate, much-higher-bounded `subscribeToPaidOrders` query (backed by a new Firestore composite index) used only by the revenue chart and Excel export, leaving `subscribeToOrders`/the operational order-taking screens untouched.

## Known follow-up (found during final whole-branch review, out of scope for this plan)

`xlsx@0.18.5` (SheetJS, installed in Task 7 as this plan's one new dependency) has known, npm-unpatched advisories: Prototype Pollution (CVE-2023-30533) and ReDoS (CVE-2024-22363). Fixes ship only via SheetJS's own CDN, not the npm registry. This matters because `parseMenuImportFile` (Task 9, `src/lib/excel-import.ts`) feeds an arbitrary user-uploaded `.xlsx` file straight into `XLSX.read`. The plan mandated `xlsx` as the only new dependency, so this isn't an implementation defect — flagged as a follow-up to either pin the package to SheetJS's patched CDN build or otherwise sandbox/validate untrusted uploads before parsing, rather than fixed in this branch.
