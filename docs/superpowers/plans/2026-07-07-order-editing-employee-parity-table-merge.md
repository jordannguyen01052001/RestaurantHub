# Order Editing, Employee Order Parity & Table Merging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let staff edit an unpaid order's items, give the `employee` role full parity with `manager`/`admin` on order actions, and let staff merge multiple tables into one shared order for large parties.

**Architecture:** Pure additive changes to the existing Next.js + Firebase (Firestore) app. No new libraries, no new collections — new optional fields on the existing `Order` and `RestaurantTable` documents, new functions in `src/lib/firestore.ts` following the existing `createX`/`updateX`/`subscribeToX` naming convention, new hook callbacks in the existing `use-orders.ts`/`use-tables.ts` hooks, and new UI built from existing presentational components (`MenuBrowseGrid`, `CategoryTabs`) plus one new route.

**Tech Stack:** Next.js 16 (App Router, client components), React 19, Firebase/Firestore v12 client SDK, TypeScript, Tailwind. No test framework is configured in this repo (no `jest`/`vitest`, no `test` script in `package.json`) — verification in this plan is `npx tsc --noEmit`, `npm run lint`, and manual walkthroughs in the dev server (`npm run dev`), matching how the rest of the codebase is verified today.

## Global Constraints

- Vietnamese is the primary UI language (`vi` dict is source of truth in `src/lib/i18n/dictionaries.ts`); every new user-facing string needs both a `vi` and an `en` entry, added at the same object path in both `const vi` and `const en`.
- Follow the existing `firestore.ts` function-naming convention: `createX`, `updateX`, `subscribeToX`.
- New `Order`/`RestaurantTable` fields must be optional (`field?: Type`) — existing Firestore documents predate these fields and won't have them.
- No new npm dependencies.
- Match the existing dynamic-route pattern: a `page.tsx` with `generateStaticParams` returning a `{ id: 'placeholder' }` shell, plus a separate `'use client'` `*-page-client.tsx` file that does the real work via `useParams()`.

---

### Task 1: Data model — new optional fields

**Files:**
- Modify: `src/lib/types/order.ts:14-31` (the `Order` interface)
- Modify: `src/lib/types/table.ts:3-14` (the `RestaurantTable` interface)
- Modify: `src/lib/types/notification.ts:1` (the `NotificationType` union)

**Interfaces:**
- Produces: `Order.tableIds?: string[] | null`, `RestaurantTable.groupTableIds?: string[] | null`, `NotificationType` including `'order_updated'` — every later task in this plan reads or writes these three.

- [ ] **Step 1: Add `tableIds` to `Order`**

In `src/lib/types/order.ts`, add the field right after `tableLabel`:

```ts
export interface Order {
  id: string;
  restaurantId: string;
  tableId: string | null;
  tableLabel: string | null;
  tableIds?: string[] | null;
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

- [ ] **Step 2: Add `groupTableIds` to `RestaurantTable`**

In `src/lib/types/table.ts`, add the field after `currentOrderId`:

```ts
export interface RestaurantTable {
  id: string;
  restaurantId: string;
  label: string;              // e.g. "Table #14"
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  groupTableIds?: string[] | null; // ids of every table in this merge group, including itself; null when not merged
  occupiedSince: Date | null; // set when status transitions to 'occupied'; cleared when freed
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

- [ ] **Step 3: Add `order_updated` notification type**

In `src/lib/types/notification.ts`:

```ts
export type NotificationType = 'new_order' | 'order_ready' | 'order_updated';
```

- [ ] **Step 4: Verify the project still typechecks**

Run: `npx tsc --noEmit`
Expected: no errors (these are additive optional fields and a widened union — nothing currently constructs an exhaustive switch over `NotificationType`, so nothing breaks).

- [ ] **Step 5: Commit**

```bash
git add src/lib/types/order.ts src/lib/types/table.ts src/lib/types/notification.ts
git commit -m "feat: add tableIds, groupTableIds, order_updated fields"
```

---

### Task 2: `useCart` accepts seed items

**Files:**
- Modify: `src/lib/hooks/use-cart.ts:6-7`

**Interfaces:**
- Consumes: nothing new.
- Produces: `useCart(initialItems?: OrderItem[])` — Task 5's `OrderItemsEditor` calls this with an existing order's `items` to pre-populate the editor.

- [ ] **Step 1: Add the optional parameter**

In `src/lib/hooks/use-cart.ts`, change:

```ts
export function useCart() {
  const [items, setItems] = useState<OrderItem[]>([]);
```

to:

```ts
export function useCart(initialItems: OrderItem[] = []) {
  const [items, setItems] = useState<OrderItem[]>(initialItems);
```

- [ ] **Step 2: Verify the existing new-order flow is unaffected**

Run: `npx tsc --noEmit` — expect no errors (`useCart()` in `src/app/dashboard/orders/page.tsx:21` still compiles since the parameter is optional and defaults to `[]`, identical to today's behavior).

Then run: `npm run dev`, open `/dashboard/orders`, add a couple of dishes to the cart, open the cart drawer, confirm quantities/remove still work exactly as before (this step doesn't yet wire up seeding — it's a regression check that the default-empty-cart behavior didn't change).

- [ ] **Step 3: Commit**

```bash
git add src/lib/hooks/use-cart.ts
git commit -m "feat: let useCart seed from existing order items"
```

---

### Task 3: `updateOrderItems` — backend + hook

**Files:**
- Modify: `src/lib/firestore.ts:125-146` (add the new function right after `updateOrderStatus`)
- Modify: `src/lib/hooks/use-orders.ts:51-68`

**Interfaces:**
- Consumes: `Order`, `OrderItem` types (existing), `createNotification` (existing, `src/lib/firestore.ts:20`).
- Produces: `updateOrderItems(restaurantId: string, orderId: string, items: Order['items'], totalAmount: number, userId: string): Promise<void>` in `firestore.ts`; `updateItems(orderId: string, items: OrderItem[], totalAmount: number): Promise<void>` in the `useOrders()` hook — Task 6's editor page calls the hook version.

- [ ] **Step 1: Add `updateOrderItems` to `firestore.ts`**

Insert immediately after the closing brace of `updateOrderStatus` (after line 146):

```ts
export async function updateOrderItems(
  restaurantId: string,
  orderId: string,
  items: Order['items'],
  totalAmount: number,
  userId: string
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId), {
    items,
    totalAmount,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  await createNotification(
    restaurantId,
    'order_updated',
    `Order #${orderId.slice(-6).toUpperCase()} updated — ${totalAmount.toLocaleString()}đ`,
    userId,
    orderId
  );
}
```

- [ ] **Step 2: Add `updateItems` to the `useOrders` hook**

In `src/lib/hooks/use-orders.ts`, import `updateOrderItems` and add the callback. Change the import line:

```ts
import { subscribeToOrders, createOrder, updateOrderStatus, updateOrderItems, createTransaction } from '../firestore';
```

Add this callback after `recordPayment` (before the `return` statement):

```ts
  const updateItems = useCallback(
    async (orderId: string, items: OrderItem[], totalAmount: number) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await updateOrderItems(user.restaurantId, orderId, items, totalAmount, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );
```

And update the return statement:

```ts
  return { orders, loading, error, createNewOrder, updateStatus, recordPayment, updateItems };
```

- [ ] **Step 3: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts src/lib/hooks/use-orders.ts
git commit -m "feat: add updateOrderItems backend function and hook"
```

---

### Task 4: i18n keys for order editing

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts` — `orders` object in both `const vi` (around line 65-95) and `const en` (mirrors the same keys further down the file)

**Interfaces:**
- Produces: `orders.editOrder`, `orders.currentItems`, `orders.noItemsYet`, `orders.savingChanges`, `orders.saveChanges` translation keys — consumed by Task 5 and Task 6.

- [ ] **Step 1: Add keys to the Vietnamese `orders` block**

In `const vi`, inside the `orders: { ... }` object (right after `loadingOrder: 'Đang tải đơn hàng...',` at line 94), add:

```ts
    editOrder: 'Chỉnh sửa đơn',
    currentItems: 'Món trong đơn',
    noItemsYet: 'Chưa có món nào',
    savingChanges: 'Đang lưu...',
    saveChanges: 'Lưu thay đổi',
```

- [ ] **Step 2: Add the matching English keys**

Find the `orders: { ... }` object in `const en` (has the same key set, `orderNotFound`/`loadingOrder` at the end) and add, right after `loadingOrder: 'Loading order...',`:

```ts
    editOrder: 'Edit order',
    currentItems: 'Items in order',
    noItemsYet: 'No items yet',
    savingChanges: 'Saving...',
    saveChanges: 'Save changes',
```

- [ ] **Step 3: Verify both dictionaries still satisfy the shared `Dictionary` type**

Run: `npx tsc --noEmit`
Expected: no errors — `Dictionary = typeof vi`, so `en` must have exactly the keys `vi` has; if you added a key to only one, this fails with a type error at `const en: Dictionary = {`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add i18n strings for order item editing"
```

---

### Task 5: `OrderItemsEditor` component

**Files:**
- Create: `src/components/orders/order-items-editor.tsx`

**Interfaces:**
- Consumes: `useCart(initialItems)` (Task 2), `useMenus()` (existing, `src/lib/hooks/use-menus.ts`), `MenuBrowseGrid` (existing, `src/components/orders/menu-browse-grid.tsx`), `CategoryTabs` (existing, `src/components/orders/category-tabs.tsx`), `useLanguage()` (existing), `Order` type.
- Produces: `OrderItemsEditor({ order, onSave, onCancel }: { order: Order; onSave: (items: Order['items'], total: number) => Promise<void>; onCancel: () => void })` — Task 6 renders this once it has a confirmed, non-null `order`.

- [ ] **Step 1: Create the component**

```tsx
'use client';

import { useState, useMemo } from 'react';
import { Order } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useCart } from '@/lib/hooks/use-cart';
import { useLanguage } from '@/lib/hooks/use-language';
import { MenuBrowseGrid } from './menu-browse-grid';
import { CategoryTabs } from './category-tabs';

export function OrderItemsEditor({
  order,
  onSave,
  onCancel,
}: {
  order: Order;
  onSave: (items: Order['items'], total: number) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const { menus, loading: menusLoading } = useMenus();
  const cart = useCart(order.items);
  const [category, setCategory] = useState('All');
  const [saving, setSaving] = useState(false);

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const visibleItems = useMemo(
    () => menus.filter((m) => m.available && (category === 'All' || m.category === category)),
    [menus, category]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(cart.items, cart.total);
    } finally {
      setSaving(false);
    }
  };

  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">{t('orders.loadingMenu')}</div>;
  }

  return (
    <div className="pb-32">
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <button
          onClick={onCancel}
          className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface font-label-md text-label-md mb-4"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          {t('common.back')}
        </button>
        <h1 className="font-headline-lg text-headline-lg mb-4">{t('orders.editOrder')}</h1>
        <CategoryTabs categories={categories} active={category} onChange={setCategory} />
      </div>

      <div className="px-gutter-mobile md:px-gutter-desktop">
        <MenuBrowseGrid items={visibleItems} onAdd={(item) => cart.addItem(item)} />
      </div>

      <div className="p-gutter-mobile md:p-gutter-desktop space-y-stack-default mt-4">
        <h2 className="font-headline-md text-headline-md">{t('orders.currentItems')}</h2>
        {cart.items.length === 0 && <p className="text-text-muted">{t('orders.noItemsYet')}</p>}
        {cart.items.map((item) => (
          <div key={item.dishId} className="flex justify-between items-center border-b border-border-subtle pb-3">
            <div className="flex-1">
              <p className="font-label-md text-label-md">{item.dishName}</p>
              <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => cart.updateQuantity(item.dishId, item.quantity - 1)}
                className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
              >
                −
              </button>
              <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
              <button
                onClick={() => cart.updateQuantity(item.dishId, item.quantity + 1)}
                className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
              >
                +
              </button>
              <button onClick={() => cart.removeItem(item.dishId)} className="text-error ml-2">
                <span className="material-symbols-outlined text-[20px]">delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex items-center justify-between gap-4 z-50">
        <div>
          <p className="text-label-sm text-text-muted">{t('orders.total')}</p>
          <p className="font-headline-md text-headline-md">{cart.total.toLocaleString()}đ</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || cart.items.length === 0}
          className="tap-target flex-1 max-w-xs bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          {saving ? t('orders.savingChanges') : t('orders.saveChanges')}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/orders/order-items-editor.tsx
git commit -m "feat: add OrderItemsEditor component"
```

---

### Task 6: Edit-order route + entry point from order detail

**Files:**
- Create: `src/app/dashboard/orders/[id]/edit/page.tsx`
- Create: `src/app/dashboard/orders/[id]/edit/edit-order-page-client.tsx`
- Modify: `src/components/orders/order-detail.tsx`

**Interfaces:**
- Consumes: `OrderItemsEditor` (Task 5), `useOrders()` (Task 3's `updateItems`), `useParams`/`useRouter` from `next/navigation`.
- Produces: route `/dashboard/orders/[id]/edit`; an "Edit order" link visible on `OrderDetail` whenever `order.status !== 'paid' && order.status !== 'cancelled'`.

- [ ] **Step 1: Create the static-params shell**

`src/app/dashboard/orders/[id]/edit/page.tsx`:

```tsx
import { EditOrderPageClient } from './edit-order-page-client';

// Static export (output: 'export') requires generateStaticParams to return at
// least one entry for a dynamic segment, or the build fails. Real order ids
// are Firestore document ids fetched client-side and are not known at build
// time, so we pre-render a single placeholder shell; the actual id/content is
// resolved at runtime via useParams() + the Firestore client SDK in
// EditOrderPageClient. See README.md "Deployment" for the known tradeoff
// this creates for direct/hard-refresh links to a real order id.
export async function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function EditOrderPage() {
  return <EditOrderPageClient />;
}
```

- [ ] **Step 2: Create the client component**

`src/app/dashboard/orders/[id]/edit/edit-order-page-client.tsx`:

```tsx
'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useOrders } from '@/lib/hooks/use-orders';
import { useLanguage } from '@/lib/hooks/use-language';
import { OrderItemsEditor } from '@/components/orders/order-items-editor';

export function EditOrderPageClient() {
  const params = useParams();
  const orderId = params.id as string;
  const router = useRouter();
  const { t } = useLanguage();
  const { orders, loading, updateItems } = useOrders();
  const order = useMemo(() => orders.find((o) => o.id === orderId), [orders, orderId]);

  if (loading) return <div className="text-center py-12 text-text-muted">{t('orders.loadingOrder')}</div>;
  if (!order) return <div className="text-center py-12 text-error">{t('orders.orderNotFound')}</div>;
  if (order.status === 'paid' || order.status === 'cancelled') {
    router.replace(`/dashboard/orders/${orderId}`);
    return null;
  }

  return (
    <OrderItemsEditor
      order={order}
      onSave={async (items, total) => {
        await updateItems(orderId, items, total);
        router.push(`/dashboard/orders/${orderId}`);
      }}
      onCancel={() => router.push(`/dashboard/orders/${orderId}`)}
    />
  );
}
```

- [ ] **Step 3: Add the "Edit order" entry point and drop the `canManage` gate in `OrderDetail`**

In `src/components/orders/order-detail.tsx`, add the import:

```ts
import Link from 'next/link';
```

Replace the action block (currently `{canManage && order.status !== 'paid' && order.status !== 'cancelled' && ( ... )}` at line 90) with:

```tsx
      {order.status !== 'paid' && order.status !== 'cancelled' && (
        <div className="space-y-3">
          {NEXT_STATUS[order.status] && (
            <button
              onClick={handleAdvance}
              disabled={busy}
              className="tap-target w-full bg-secondary text-on-secondary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {advanceLabel[order.status] || `Mark as ${NEXT_STATUS[order.status]}`}
            </button>
          )}
          {order.status === 'ready' && (
            <button
              onClick={() => setShowPayment(true)}
              className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md"
            >
              {t('orders.recordPayment')}
            </button>
          )}
          <Link
            href={`/dashboard/orders/${order.id}/edit`}
            className="tap-target w-full block text-center border border-border-subtle rounded-lg font-label-md text-label-md py-3"
          >
            {t('orders.editOrder')}
          </Link>
        </div>
      )}
```

Also remove the now-unused `canManage` destructure — change:

```ts
  const { canManage } = useRestaurant();
```

Delete that line entirely, and remove the now-unused import:

```ts
import { useRestaurant } from '@/lib/hooks/use-restaurant';
```

- [ ] **Step 4: Verify it typechecks and lints**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors (this also confirms no leftover unused-import/unused-variable lint errors from removing `useRestaurant`/`canManage`).

- [ ] **Step 5: Manual walkthrough**

Run: `npm run dev`. Sign in as any role (employee, manager, or admin — all should now behave identically here). Open an active (non-paid, non-cancelled) order's detail page. Confirm:
- The "Xác nhận" / "Đánh dấu sẵn sàng" and "Ghi nhận thanh toán" buttons are visible regardless of role.
- A new "Chỉnh sửa đơn" link is visible and navigates to `/dashboard/orders/<id>/edit`.
- On the edit page, add a dish, remove a dish, adjust a quantity, then "Lưu thay đổi" — confirm it redirects back to the order detail page and the items/total reflect the change.
- Open a `paid` order's detail page — confirm neither the edit link nor the status/payment buttons render.

- [ ] **Step 6: Commit**

```bash
git add src/app/dashboard/orders/\[id\]/edit src/components/orders/order-detail.tsx
git commit -m "feat: add order item editing UI and drop canManage gate on order actions"
```

---

### Task 7: Firestore rule — employees can update orders

**Files:**
- Modify: `firestore.rules:36-39`

**Interfaces:**
- Consumes: existing `isEmployee()`/`isManager()` rule helpers (`firestore.rules:10-20`).
- Produces: the actual server-side enforcement that makes Task 6's UI changes functional for `employee`-role accounts (without this, Firestore rejects their writes regardless of what the UI shows).

- [ ] **Step 1: Change the rule**

In `firestore.rules`, change:

```
        allow update: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && resource.data.restaurantId == restaurantId;
      }

      match /menus/{menuId} {
```

to:

```
        allow update: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isEmployee()
          && resource.data.restaurantId == restaurantId;
      }

      match /menus/{menuId} {
```

(This is inside the `match /orders/{orderId}` block — verify by checking the line immediately above still reads `allow create: ... isEmployee() ...` for the same `orders` block, and the line below opens `match /menus/{menuId}` — don't touch the `menus` block's own `isManager()` rule.)

- [ ] **Step 2: Verify no other rule in the file was touched**

Run: `git diff firestore.rules`
Expected: exactly one line changed (`isManager()` → `isEmployee()` inside the `orders` update rule), nothing else.

- [ ] **Step 3: Commit**

```bash
git add firestore.rules
git commit -m "feat: let employees update orders in Firestore rules"
```

Note for whoever deploys this: rules changes need `npm run firebase:rules` (or the user's normal Firestore rules deploy process) to take effect — committing the file alone doesn't push it live.

---

### Task 8: `mergeTables` backend function

**Files:**
- Modify: `src/lib/firestore.ts:1-6` (imports), and add the function after `updateTableStatus` (currently ending at line 334, right before `subscribeToTables` at line 336)

**Interfaces:**
- Consumes: `RestaurantTable`, `Order` types; `writeBatch`, `doc`, `Timestamp` from `firebase/firestore`.
- Produces: `mergeTables(restaurantId: string, tables: RestaurantTable[], userId: string): Promise<void>` — Task 10 calls this with the caller-validated set of selected `RestaurantTable` objects (not ids — the function needs each table's current `label`, `currentOrderId`, and `occupiedSince`, which the caller already has loaded from `useTables()`, avoiding redundant reads).

- [ ] **Step 1: Add `writeBatch` to the Firestore import**

Change the top of `src/lib/firestore.ts`:

```ts
import {
  collection, query, where, getDocs, getDoc, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, Timestamp, orderBy, limit,
} from 'firebase/firestore';
```

to:

```ts
import {
  collection, query, where, getDocs, getDoc, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, Timestamp, orderBy, limit, writeBatch,
} from 'firebase/firestore';
```

- [ ] **Step 2: Add `mergeTables`**

Insert right after `updateTableStatus` (after line 334, before `export function subscribeToTables`):

```ts
// Merges 2+ tables into one group sharing a single order. Caller (useTables.mergeTables)
// has already validated: none of `tables` is already in another group, and at most one
// has an active order — this function trusts that and just applies the writes atomically.
export async function mergeTables(
  restaurantId: string,
  tables: RestaurantTable[],
  userId: string
): Promise<void> {
  const batch = writeBatch(firestore);
  const tableIds = tables.map((t) => t.id);
  const occupiedTable = tables.find((t) => t.currentOrderId) ?? null;
  const groupLabel = tables.map((t) => t.label).join(' + ');
  const now = Timestamp.now();

  if (occupiedTable?.currentOrderId) {
    const orderRef = doc(firestore, 'restaurants', restaurantId, 'orders', occupiedTable.currentOrderId);
    batch.update(orderRef, {
      tableIds,
      tableLabel: groupLabel,
      updatedAt: now,
      updatedBy: userId,
    });
  }

  for (const table of tables) {
    const tableRef = doc(firestore, 'restaurants', restaurantId, 'tables', table.id);
    batch.update(tableRef, {
      groupTableIds: tableIds,
      status: 'occupied',
      currentOrderId: occupiedTable?.currentOrderId ?? null,
      occupiedSince: occupiedTable?.occupiedSince ? Timestamp.fromDate(occupiedTable.occupiedSince) : now,
      updatedAt: now,
    });
  }

  await batch.commit();
}
```

- [ ] **Step 3: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts
git commit -m "feat: add mergeTables backend function"
```

---

### Task 9: i18n keys for table merging

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts` — `tables` object in both `const vi` (around line 128-144) and `const en`

**Interfaces:**
- Produces: `tables.mergeMode`, `tables.mergeConfirm`, `tables.mergeCancel`, `tables.mergedBadge`, `tables.mergeErrorAlreadyGrouped`, `tables.mergeErrorMultipleOrders` — consumed by Task 10 and Task 11.

- [ ] **Step 1: Add keys to the Vietnamese `tables` block**

In `const vi`, inside `tables: { ... }`, right after `freeTable: 'Giải phóng bàn',`, add:

```ts
    mergeMode: 'Gộp bàn',
    mergeConfirm: 'Gộp {{count}} bàn',
    mergeCancel: 'Hủy',
    mergedBadge: 'Gộp: {{labels}}',
    mergeErrorAlreadyGrouped: 'Một trong các bàn đã chọn đang thuộc nhóm gộp khác.',
    mergeErrorMultipleOrders: 'Chỉ được gộp nếu tối đa 1 bàn đang có đơn hàng. Vui lòng thanh toán hoặc xử lý bớt trước khi gộp.',
```

- [ ] **Step 2: Add the matching English keys**

In `const en`, inside `tables: { ... }`, right after `freeTable: 'Free Table',`, add:

```ts
    mergeMode: 'Merge tables',
    mergeConfirm: 'Merge {{count}} tables',
    mergeCancel: 'Cancel',
    mergedBadge: 'Merged: {{labels}}',
    mergeErrorAlreadyGrouped: 'One of the selected tables is already in another merge group.',
    mergeErrorMultipleOrders: 'You can only merge if at most one table has an active order. Please settle or resolve the others first.',
```

- [ ] **Step 3: Verify the dictionaries still match**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add i18n strings for table merging"
```

---

### Task 10: `TableGrid` — selection mode and merge badge

**Files:**
- Modify: `src/components/tables/table-grid.tsx`

**Interfaces:**
- Consumes: `RestaurantTable` type (now with `groupTableIds`).
- Produces: `TableGrid` gains three new props — `selectionMode: boolean`, `selectedIds: string[]`, `onToggleSelect: (tableId: string) => void` — Task 11's `TablesPage` owns and passes this state.

- [ ] **Step 1: Extend the props and render a checkbox + merge badge**

Replace the full file:

```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RestaurantTable } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const WARNING_THRESHOLD_MS = 60 * 60 * 1000;

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'bg-status-ready/10 border-status-ready text-status-ready',
  occupied: 'bg-status-pending/10 border-status-pending text-status-pending',
  reserved: 'bg-secondary/10 border-secondary text-secondary',
};

const OVERDUE_STYLE = 'bg-status-overdue/10 border-status-overdue text-status-overdue';

const STATUS_KEY: Record<RestaurantTable['status'], 'statusFree' | 'statusOccupied' | 'statusReserved'> = {
  free: 'statusFree',
  occupied: 'statusOccupied',
  reserved: 'statusReserved',
};

function formatDuration(elapsedMs: number): string {
  const totalMinutes = Math.floor(elapsedMs / 60000);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function TableGrid({
  tables,
  canManage,
  onSetStatus,
  selectionMode,
  selectedIds,
  onToggleSelect,
}: {
  tables: RestaurantTable[];
  canManage: boolean;
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (tableId: string) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const { t } = useLanguage();

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">{t('tables.noTablesConfigured')}</p>;
  }

  const handleFree = (table: RestaurantTable) => {
    if (!confirm(t('tables.freeConfirm', { label: table.label }))) return;
    onSetStatus(table.id, 'free');
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => {
        const elapsedMs =
          table.status === 'occupied' && table.occupiedSince
            ? Math.max(0, now - table.occupiedSince.getTime())
            : null;
        const isOverdue = elapsedMs !== null && elapsedMs >= WARNING_THRESHOLD_MS;
        const style = isOverdue ? OVERDUE_STYLE : STATUS_STYLES[table.status];
        const isSelected = selectedIds.includes(table.id);
        const groupLabels =
          table.groupTableIds && table.groupTableIds.length > 1
            ? table.groupTableIds
                .filter((id) => id !== table.id)
                .map((id) => tables.find((t) => t.id === id)?.label)
                .filter((label): label is string => Boolean(label))
            : [];

        return (
          <div
            key={table.id}
            onClick={selectionMode ? () => onToggleSelect(table.id) : undefined}
            className={`relative border-2 rounded-xl p-4 text-center ${style} ${
              selectionMode ? 'cursor-pointer' : ''
            } ${isSelected ? 'ring-4 ring-primary' : ''}`}
          >
            {selectionMode && (
              <input
                type="checkbox"
                checked={isSelected}
                readOnly
                className="absolute top-2 left-2 w-5 h-5"
              />
            )}
            <p className="font-headline-md text-headline-md">{table.label}</p>
            <p className="font-label-sm text-label-sm uppercase mt-1">{t(`tables.${STATUS_KEY[table.status]}`)}</p>
            <p className="text-label-sm mt-1">{t('tables.seats', { count: table.capacity })}</p>
            {elapsedMs !== null && <p className="text-label-sm mt-1">{formatDuration(elapsedMs)}</p>}
            {groupLabels.length > 0 && (
              <p className="text-label-sm mt-1 italic">{t('tables.mergedBadge', { labels: groupLabels.join(', ') })}</p>
            )}
            {!selectionMode && table.currentOrderId && (
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
            )}
            {!selectionMode && canManage && table.status !== 'free' && (
              <button
                onClick={() => handleFree(table)}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                {t('tables.freeTable')}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

(`groupLabels` shows the *other* tables in the group — e.g. on Bàn 3's card it lists "Bàn 4"; on Bàn 4's card it lists "Bàn 3". "View order" and "Free table" are hidden while `selectionMode` is on, so tapping a card to select it can't also fire those links/buttons.)

- [ ] **Step 2: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: an error at the current call site in `src/app/dashboard/tables/page.tsx` (`<TableGrid tables={tables} canManage={canManage} onSetStatus={setTableStatus} />` is now missing required props) — this is expected and gets fixed in Task 11. Confirm the error is exactly about the three new missing props on that one call site, nothing else.

- [ ] **Step 3: Commit**

```bash
git add src/components/tables/table-grid.tsx
git commit -m "feat: add multi-select mode and merge badge to TableGrid"
```

---

### Task 11: `TablesPage` — merge mode wiring

**Files:**
- Modify: `src/lib/hooks/use-tables.ts`
- Modify: `src/app/dashboard/tables/page.tsx`

**Interfaces:**
- Consumes: `mergeTables` (Task 8), `TableGrid`'s new props (Task 10), `tables.merge*` i18n keys (Task 9).
- Produces: `useTables()` gains `mergeTables(tables: RestaurantTable[]): Promise<void>` — a thin wrapper resolving `restaurantId`/`userId` and delegating to `firestore.mergeTables`. Validation (already-grouped / multiple-active-orders) is done in `TablesPage` itself, since it's the component with the live `tables` array and `t()` for the error copy.

- [ ] **Step 1: Add `mergeTables` to the `useTables` hook**

In `src/lib/hooks/use-tables.ts`, change the import:

```ts
import { subscribeToTables, createTable, updateTableStatus, mergeTables as mergeTablesFn } from '../firestore';
```

and the auth import already present (`useAuth`) — no change needed there since `user.uid` is already destructured via `user`. Add this callback after `setTableStatus`:

```ts
  const mergeTables = useCallback(
    (selected: RestaurantTable[]) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      return mergeTablesFn(user.restaurantId, selected, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );
```

Update the return statement:

```ts
  return { tables, loading, error, addTable, setTableStatus, mergeTables, occupiedCount, totalCount: tables.length };
```

- [ ] **Step 2: Wire up selection mode, validation, and the merge action bar in `TablesPage`**

Replace `src/app/dashboard/tables/page.tsx` in full:

```tsx
'use client';

import { useState } from 'react';
import { useTables } from '@/lib/hooks/use-tables';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { TableGrid } from '@/components/tables/table-grid';
import { useLanguage } from '@/lib/hooks/use-language';

export default function TablesPage() {
  const { canManage } = useRestaurant();
  const { tables, loading, error, addTable, setTableStatus, mergeTables } = useTables();
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [adding, setAdding] = useState(false);
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label) return;
    setAdding(true);
    try {
      await addTable(label, capacity);
      setLabel('');
    } finally {
      setAdding(false);
    }
  };

  const exitMergeMode = () => {
    setMergeMode(false);
    setSelectedIds([]);
    setMergeError(null);
  };

  const handleToggleSelect = (tableId: string) => {
    setMergeError(null);
    setSelectedIds((prev) => (prev.includes(tableId) ? prev.filter((id) => id !== tableId) : [...prev, tableId]));
  };

  const handleConfirmMerge = async () => {
    const selected = tables.filter((tb) => selectedIds.includes(tb.id));
    if (selected.some((tb) => tb.groupTableIds)) {
      setMergeError(t('tables.mergeErrorAlreadyGrouped'));
      return;
    }
    if (selected.filter((tb) => tb.currentOrderId).length > 1) {
      setMergeError(t('tables.mergeErrorMultipleOrders'));
      return;
    }
    setMerging(true);
    try {
      await mergeTables(selected);
      exitMergeMode();
    } finally {
      setMerging(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-text-muted">{t('tables.loadingTables')}</div>;
  if (error) return <div className="text-center py-12 text-error">{t('tables.failedToLoad', { error })}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="font-headline-lg text-headline-lg">{t('tables.title')}</h1>
        {!mergeMode ? (
          <button
            onClick={() => setMergeMode(true)}
            className="px-4 py-2 rounded-full font-label-md text-label-md bg-surface-container-low text-on-surface-variant"
          >
            {t('tables.mergeMode')}
          </button>
        ) : (
          <button
            onClick={exitMergeMode}
            className="px-4 py-2 rounded-full font-label-md text-label-md bg-surface-container-low text-on-surface-variant"
          >
            {t('tables.mergeCancel')}
          </button>
        )}
      </div>

      {canManage && !mergeMode && (
        <form onSubmit={handleAdd} className="flex gap-2 flex-wrap items-end bg-surface-card p-4 rounded-xl border border-border-subtle">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.tableLabel')}</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t('tables.tableLabelPlaceholder')}
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.capacity')}</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(parseInt(e.target.value) || 1)}
              min={1}
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg w-20"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {t('tables.addTable')}
          </button>
        </form>
      )}

      {mergeError && <p className="text-error text-label-md">{mergeError}</p>}

      <TableGrid
        tables={tables}
        canManage={canManage}
        onSetStatus={setTableStatus}
        selectionMode={mergeMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
      />

      {mergeMode && selectedIds.length >= 2 && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex justify-center z-50">
          <button
            onClick={handleConfirmMerge}
            disabled={merging}
            className="tap-target w-full max-w-md bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {t('tables.mergeConfirm', { count: selectedIds.length })}
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify it typechecks and lints**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors (this also resolves the expected Task 10 Step 2 error about `TableGrid`'s missing props).

- [ ] **Step 4: Manual walkthrough**

Run: `npm run dev`, open `/dashboard/tables`. Confirm:
- "Gộp bàn" toggles selection mode; tapping table cards shows a ring + checked checkbox; a bottom bar with "Gộp N bàn" appears once 2+ are selected.
- Selecting one occupied table (with an active order) and one free table, then confirming: the free table flips to `occupied`, both cards show the "Gộp: ..." badge, and opening either table's order (via `/dashboard/orders/<the shared order id>`, reachable from the table that had the order) shows `tableLabel` as the joined string.
- Selecting two free tables and confirming: both become `occupied` with the merge badge, no order yet.
- Selecting two tables that each already have an active order and confirming shows `tables.mergeErrorMultipleOrders`.
- Re-selecting an already-grouped table into a new merge attempt shows `tables.mergeErrorAlreadyGrouped`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/hooks/use-tables.ts src/app/dashboard/tables/page.tsx
git commit -m "feat: wire up table merge selection UI"
```

---

### Task 12: Placing the first order on a merged, order-less group

**Files:**
- Modify: `src/lib/firestore.ts:74-123` (`createOrder`)
- Modify: `src/lib/hooks/use-orders.ts` (`createNewOrder`)
- Modify: `src/app/dashboard/orders/page.tsx` (`handleSubmit`)
- Modify: `src/components/orders/cart-drawer.tsx` (table `<select>` options)

**Interfaces:**
- Consumes: `RestaurantTable.groupTableIds` (Task 1), `Order.tableIds` (Task 1).
- Produces: `createOrder(...)` gains a `tableIds: string[] | null` parameter and, when set, occupies every table in the group (not just one); `createNewOrder(...)` in the hook forwards it; the `CartDrawer` table dropdown shows one row per merge group instead of one per table.

- [ ] **Step 1: Update `createOrder` to accept and apply `tableIds`**

In `src/lib/firestore.ts`, replace the whole function (lines 74-123):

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
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'orders'), {
    restaurantId,
    tableId,
    tableLabel,
    tableIds,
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

  const idsToOccupy = tableIds ?? (tableId ? [tableId] : []);
  for (const id of idsToOccupy) {
    const tableRef = doc(firestore, 'restaurants', restaurantId, 'tables', id);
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

- [ ] **Step 2: Thread the new parameter through `createNewOrder`**

In `src/lib/hooks/use-orders.ts`, replace the `createNewOrder` callback:

```ts
  const createNewOrder = useCallback(
    async (
      items: OrderItem[],
      totalAmount: number,
      orderType: Order['orderType'],
      tableId: string | null,
      tableLabel: string | null,
      tableIds: string[] | null,
      notes?: string
    ) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, orderType, tableId, tableLabel, tableIds, notes);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );
```

- [ ] **Step 3: Compute `tableIds`/`tableLabel` from the selected table's group in `handleSubmit`**

In `src/app/dashboard/orders/page.tsx`, replace `handleSubmit`:

```ts
  const handleSubmit = async (orderType: OrderType, tableId: string | null, notes: string) => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const tableIds = table?.groupTableIds ?? (tableId ? [tableId] : null);
      const tableLabel = table?.groupTableIds
        ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
        : table?.label || null;
      const orderId = await createNewOrder(cart.items, cart.total, orderType, tableId, tableLabel, tableIds, notes);
      cart.clear();
      setCartOpen(false);
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };
```

- [ ] **Step 4: Dedupe merge-group entries in the `CartDrawer` table dropdown**

In `src/components/orders/cart-drawer.tsx`, replace:

```ts
  const freeTables = tables.filter((table) => table.status === 'free');
```

with:

```ts
  const freeTables = (() => {
    const seenGroups = new Set<string>();
    const options: RestaurantTable[] = [];
    for (const table of tables) {
      if (table.currentOrderId) continue;
      if (table.groupTableIds && table.groupTableIds.length > 1) {
        const groupKey = [...table.groupTableIds].sort().join(',');
        if (seenGroups.has(groupKey)) continue;
        seenGroups.add(groupKey);
      }
      options.push(table);
    }
    return options;
  })();
```

And change how each option's label is rendered — replace:

```tsx
                {freeTables.map((table) => (
                  <option key={table.id} value={table.id}>{table.label}</option>
                ))}
```

with:

```tsx
                {freeTables.map((table) => (
                  <option key={table.id} value={table.id}>
                    {table.groupTableIds && table.groupTableIds.length > 1
                      ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
                      : table.label}
                  </option>
                ))}
```

- [ ] **Step 5: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Manual walkthrough**

Run: `npm run dev`. From the merge-mode walkthrough in Task 11, you should have a merged group of two free (order-less) tables. Go to `/dashboard/orders`, build a cart, open it, switch to "Ăn tại quán" (dine-in) — confirm the table dropdown shows **one** combined entry (e.g. "Bàn 3 + Bàn 4") instead of two separate entries. Place the order. Confirm both tables now show `currentOrderId` pointing at the new order (their cards' "Xem đơn hàng" link both resolve to the same order), and the order detail page shows the joined `tableLabel`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/firestore.ts src/lib/hooks/use-orders.ts src/app/dashboard/orders/page.tsx src/components/orders/cart-drawer.tsx
git commit -m "feat: support placing an order against a merged table group"
```

---

### Task 13: Payment frees the whole merged group

**Files:**
- Modify: `src/lib/firestore.ts:193-232` (`createTransaction`)

**Interfaces:**
- Consumes: `Order.tableIds` (Task 1).
- Produces: paying a merged order's bill frees and ungroups every table it spans — the only place a merge group is dissolved (no manual "un-merge" exists, per spec's stated scope).

- [ ] **Step 1: Update `createTransaction` to free every table in `order.tableIds`**

Replace the table-freeing block inside `createTransaction`:

```ts
  const orderSnap = await getDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId));
  const tableId = orderSnap.data()?.tableId;
  if (tableId) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
      status: 'free',
      currentOrderId: null,
      occupiedSince: null,
      updatedAt: Timestamp.now(),
    });
  }
```

with:

```ts
  const orderSnap = await getDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId));
  const orderData = orderSnap.data();
  const tableIdsToFree: string[] = orderData?.tableIds ?? (orderData?.tableId ? [orderData.tableId] : []);
  for (const id of tableIdsToFree) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', id), {
      status: 'free',
      currentOrderId: null,
      occupiedSince: null,
      groupTableIds: null,
      updatedAt: Timestamp.now(),
    });
  }
```

- [ ] **Step 2: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual walkthrough — full merge-to-payment cycle**

Run: `npm run dev`. Using the merged group + order from Task 12's walkthrough: open the order, advance it to `ready`, record payment. Confirm:
- Both tables in the group flip back to `free`, `currentOrderId: null`.
- Neither table's card shows the merge badge anymore (`groupTableIds` cleared).
- The order's detail page still shows the joined `tableLabel` (historical record — unaffected by freeing the tables) and status `paid`.
- Go to `/dashboard/reports` (as a manager/admin) and confirm the transaction row shows the joined table label, not just one table.

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts
git commit -m "feat: free and ungroup every merged table on payment"
```

---

## Post-plan checklist

- [ ] `npx tsc --noEmit` passes with zero errors on the final state of the branch.
- [ ] `npm run lint` passes with zero errors.
- [ ] `npm run build` succeeds.
- [ ] Full manual regression: create a plain single-table order (no merge involved) end-to-end (create → confirm → ready → pay) to confirm nothing in the non-merged path broke.
- [ ] Remind whoever owns deployment that `firestore.rules` changed and needs `npm run firebase:rules` (or equivalent) to actually take effect in Firebase — a local commit alone does not update live rules.
