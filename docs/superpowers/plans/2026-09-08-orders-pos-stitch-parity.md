# Orders/POS Stitch Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard/orders` (new-order cart flow) to match the real feature set shown in the Stitch mockup — per-item notes, real category counts, a real bestseller badge, a real VAT breakdown — with no fake numbers and no KDS/promo/sequential-order-number features (explicitly dropped).

**Architecture:** Two small additive schema fields (`Restaurant.settings.vatRatePercent`, `Order.subtotal`/`Order.taxAmount`) thread through the existing cart→submit→createOrder chain. `useCart` changes its item-merge key from `dishId` to `dishId + notes` so two additions of the same dish with different kitchen notes stay as distinct lines. All other changes are markup/aggregation additions reusing patterns already established by the Dashboard plan (bestseller aggregation, card-grouped Settings sections).

**Tech Stack:** Next.js App Router, React client components, Tailwind CSS, Firebase Firestore. No test runner in this repo — verification is `npx tsc --noEmit`, `npm run lint`, and manual dev-server checks against `code.html`'s screenshot.

**Spec:** `docs/superpowers/specs/2026-09-08-orders-pos-stitch-parity-design.md`

## Global Constraints

- Reference mockup (ground truth for structure/copy/classes, NOT for numbers/vanilla-JS cart logic — this app's cart is already real via `useCart`): `/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/n_h_ng_pos_culinary_central/code.html` (desktop) and `n_h_ng_pos_culinary_central_mobile/code.html` (mobile).
- Do NOT build "Gửi Bếp (KDS)", a friendly sequential order number ("#ORD-2891"), curated dish tags ("Bếp khuyên dùng"/"Yêu thích"/"Dành cho N người"), or the "Khuyến mãi giờ vàng" promo engine — dropped entirely per the spec. No stubs.
- **`totalAmount` semantics change when VAT is configured**: confirmed with the user — `Order.totalAmount` becomes the post-tax grand total (what the customer actually pays), matching what Dashboard/Reports already sum as "revenue". `Order.subtotal`/`Order.taxAmount` are additive informational fields, both optional, present only when VAT is configured at order-creation time.
- `src/lib/i18n/dictionaries.ts` has unrelated pre-existing uncommitted content (a separate in-flight feature: `orders.saveChangesFailed`, plus `src/components/orders/order-items-editor.tsx` and `src/lib/hooks/use-orders.ts` themselves having other unrelated pending edits) that must NOT be committed by any task in this plan. When a task needs to add i18n keys or edit `use-orders.ts`, stage ONLY the intended hunks with `git add -p`, verifying `git diff --cached` shows only the intended change before committing. Never use `git add -A`, `git add .`, or `git add` on a directory.
- Reuse the Dashboard plan's bestseller aggregation pattern (`src/components/dashboard/bestsellers-panel.tsx`'s `Map`-based reduce, sort-by-quantity-desc) for this page's "Bán chạy" badge — do not invent a different popularity metric. Do not refactor `bestsellers-panel.tsx` itself (already shipped and reviewed) — write a fresh, small aggregation for this page's narrower need (a `Set` of top dish IDs, not full aggregate objects).
- `OrderItem = { dishId, dishName, quantity, unitPrice, totalPrice, notes? }`. `useCart` currently merges added items by `dishId` alone.

---

### Task 1: Add VAT rate setting

**Files:**
- Modify: `src/lib/types/restaurant.ts`
- Modify: `src/lib/firestore.ts` (fix `updateRestaurantSettings` to handle `undefined` values via `deleteField()`)
- Modify: `src/app/dashboard/settings/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.settings`/`en.settings`)

**Interfaces:**
- Produces: `Restaurant.settings.vatRatePercent?: number` — consumed by Task 7 (`CartPanel`'s VAT breakdown). Fixes `updateRestaurantSettings` to safely accept `undefined` values for any settings field.

- [ ] **Step 1: Add the field to the `Restaurant` type**

In `src/lib/types/restaurant.ts`, add to the `settings` object type (after `closeTime?: string;`):

```ts
    vatRatePercent?: number;
```

- [ ] **Step 2: Add a new card section to the Settings page**

Read `src/app/dashboard/settings/page.tsx` in full first (it now has two card sections: bank account and operating hours, added by prior plans). Add state:

```ts
  const [vatRatePercent, setVatRatePercent] = useState('');
  const [savingVat, setSavingVat] = useState(false);
  const [savedVat, setSavedVat] = useState(false);
```

Extend the existing hydration `useEffect` to also set this from `restaurant`:

```ts
    if (restaurant?.settings.vatRatePercent !== undefined) setVatRatePercent(String(restaurant.settings.vatRatePercent));
```

Add a new handler:

```ts
  const handleSaveVat = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = vatRatePercent.trim() === '' ? undefined : Number(vatRatePercent);
    if (parsed !== undefined && (Number.isNaN(parsed) || parsed < 0 || parsed > 100)) return;
    setSavingVat(true);
    setSavedVat(false);
    try {
      await updateSettings({ vatRatePercent: parsed });
      setSavedVat(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingVat(false);
    }
  };
```

Add a new card section in the JSX, after the operating-hours card's closing `</div>`:

```tsx
      <div className="bg-surface-card border border-border-subtle rounded-lg p-6 max-w-md">
        <h2 className="font-headline text-headline-md font-semibold text-on-surface mb-4">{t('settings.vatSection')}</h2>
        <form onSubmit={handleSaveVat} className="space-y-4">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.vatRatePercent')}</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={vatRatePercent}
              onChange={(e) => setVatRatePercent(e.target.value)}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg"
            />
            <p className="text-body-sm text-on-surface-variant mt-1">{t('settings.vatRateHint')}</p>
          </div>
          <button
            type="submit"
            disabled={savingVat}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {savingVat ? t('menu.saving') : t('common.save')}
          </button>
          {savedVat && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
        </form>
      </div>
```

Note: unlike operating hours (which must be both-set-or-neither), clearing VAT to "not configured" is a legitimate single-field action, so this form must not simply refuse to save when empty. `updateRestaurantSettings` in `src/lib/firestore.ts` currently does `for (const [key, value] of Object.entries(updates)) { settingsUpdate[`settings.${key}`] = value; }` — since `Object.entries({ vatRatePercent: undefined })` still yields `[['vatRatePercent', undefined]]`, passing `undefined` here hits the exact same "Unsupported field value: undefined" crash the Dashboard plan's final review fixed for operating hours. Fix it at the source instead of working around it per-form: in `updateRestaurantSettings`, import `deleteField` from `firebase/firestore` and change the loop to write `deleteField()` when `value === undefined` instead of `value` directly:

```ts
import { deleteField } from 'firebase/firestore';
// ...
export async function updateRestaurantSettings(
  restaurantId: string,
  updates: Partial<Restaurant['settings']>
): Promise<void> {
  const settingsUpdate: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updates)) {
    settingsUpdate[`settings.${key}`] = value === undefined ? deleteField() : value;
  }
  await updateDoc(doc(firestore, 'restaurants', restaurantId), {
    ...settingsUpdate,
    updatedAt: Timestamp.now(),
  });
}
```

This is a generic fix (benefits every current and future optional-settings-field form, not just VAT) with no behavior change for callers that never pass `undefined`. Make this change to `src/lib/firestore.ts` as part of this task.

- [ ] **Step 3: Add the new i18n keys**

To `vi.settings`: `vatSection: 'Thuế VAT',`, `vatRatePercent: 'Thuế suất VAT (%)',`, `vatRateHint: 'Để trống nếu không áp dụng thuế VAT.',`. To `en.settings`: `vatSection: 'VAT',`, `vatRatePercent: 'VAT rate (%)',`, `vatRateHint: 'Leave empty to not apply VAT.',`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/settings`, set a VAT rate, save, reload, confirm it persisted. Clear it, save, reload, confirm it's gone (not stuck at the last value, and no console error from the save).

- [ ] **Step 5: Commit**

```bash
git add src/lib/types/restaurant.ts src/lib/firestore.ts src/app/dashboard/settings/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new settings.vat* hunks
git commit -m "feat: add VAT rate setting

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 2: Add `subtotal`/`taxAmount` to Order and thread through create flow

**Files:**
- Modify: `src/lib/types/order.ts`
- Modify: `src/lib/firestore.ts`
- Modify: `src/lib/hooks/use-orders.ts`

**Interfaces:**
- Produces: `Order.subtotal?: number`, `Order.taxAmount?: number`, `createOrder(..., subtotal?: number, taxAmount?: number)`, `createNewOrder(..., subtotal?: number, taxAmount?: number)` — consumed by Task 7 (`CartPanel`/orders page submit wiring).

- [ ] **Step 1: Add the fields to the `Order` type**

In `src/lib/types/order.ts`, add to the `Order` interface (after `guestCount?: number;`):

```ts
  subtotal?: number;
  taxAmount?: number;
```

- [ ] **Step 2: Thread through `createOrder` in `src/lib/firestore.ts`**

Change the signature (it currently ends `notes?: string, guestCount?: number`) to add two more optional params at the end:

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
  guestCount?: number,
  subtotal?: number,
  taxAmount?: number
): Promise<string> {
```

In the `addDoc` call body, add after the `guestCount: guestCount ?? null,` line:

```ts
    subtotal: subtotal ?? null,
    taxAmount: taxAmount ?? null,
```

- [ ] **Step 3: Thread through `useOrders`'s `createNewOrder`**

In `src/lib/hooks/use-orders.ts`, this file has UNRELATED pre-existing uncommitted content in it (from a separate in-flight feature) — read it carefully first and only touch the `createNewOrder` function. Update its signature and body:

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
      guestCount?: number,
      subtotal?: number,
      taxAmount?: number
    ) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, orderType, tableId, tableLabel, tableIds, notes, guestCount, subtotal, taxAmount);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );
```

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

- [ ] **Step 5: Commit**

```bash
git add src/lib/types/order.ts src/lib/firestore.ts
git add -p src/lib/hooks/use-orders.ts   # stage only the createNewOrder hunk
git commit -m "feat: add optional subtotal/taxAmount fields to Order

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 3: Responsive cart layout — persistent desktop panel + mobile expand-in-place drawer

**Files:**
- Create: `src/components/orders/cart-panel.tsx`
- Create: `src/components/orders/mobile-cart-drawer.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (one new key under `vi.orders`/`en.orders`)
- Delete: `src/components/orders/cart-drawer.tsx`
- Delete: `src/components/orders/cart-summary-bar.tsx`

**Interfaces:**
- Produces: `CartPanel` — a controlled component (no internal order-config state, so both the desktop and mobile render sites share one source of truth even though both stay mounted simultaneously, one hidden via CSS `hidden`/`lg:hidden`, not unmounted).
- Produces: `MobileCartDrawer` — a collapsible bottom-sheet wrapper (mockup's "Sticky Floating Order Summary & Drawer Sheet") that renders its `children` (a `CartPanel`) only when expanded, and is hidden entirely on `lg:` and above.

Per the mockup: **desktop** (`n_h_ng_pos_culinary_central/code.html`) shows the cart as a persistent ~410px-wide right-side panel, always visible, no open/close interaction. **Mobile** (`..._mobile/code.html`) shows a sticky bottom sheet that's collapsed by default (header row: table, item count, total) and expands in place when tapped (not a full-screen modal) to reveal the item list/notes/checkout buttons. Both variants read/write the SAME cart-configuration state (order type, table, guest count, notes) — this is why `CartPanel` must be controlled from the parent page rather than owning its own `useState`, otherwise resizing the window between breakpoints (or a user glancing at one, editing, then the other) would show stale, diverged state.

- [ ] **Step 1: Lift cart-config state into `dashboard/orders/page.tsx`**

Read the current file in full (shown in this plan's context above). Remove the `cartOpen`/`setCartOpen` state entirely (no longer needed — there's no modal to open/close). Add:

```ts
  const [orderType, setOrderType] = useState<OrderType>('takeout');
  const [tableId, setTableId] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
```

- [ ] **Step 2: Create `CartPanel` as a controlled component**

```tsx
'use client';

import { OrderItem, RestaurantTable, OrderType } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function CartPanel({
  items,
  total,
  tables,
  orderType,
  onOrderTypeChange,
  tableId,
  onTableIdChange,
  guestCount,
  onGuestCountChange,
  notes,
  onNotesChange,
  onUpdateQuantity,
  onRemove,
  onSubmit,
  submitting,
}: {
  items: OrderItem[];
  total: number;
  tables: RestaurantTable[];
  orderType: OrderType;
  onOrderTypeChange: (type: OrderType) => void;
  tableId: string;
  onTableIdChange: (id: string) => void;
  guestCount: string;
  onGuestCountChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  onUpdateQuantity: (dishId: string, quantity: number, notes?: string) => void;
  onRemove: (dishId: string, notes?: string) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const { t } = useLanguage();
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
  const selectedTable = tableId ? tables.find((t) => t.id === tableId) : undefined;
  const canSubmit = orderType === 'takeout' || (orderType === 'dine_in' && tableId !== '');

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h2 className="font-headline text-headline-md">{t('orders.yourOrder')}</h2>
      </div>

      <div className="p-gutter-desktop space-y-stack-default">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOrderTypeChange('dine_in')}
            className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
              orderType === 'dine_in'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
            }`}
          >
            {t('orders.dineIn')}
          </button>
          <button
            type="button"
            onClick={() => onOrderTypeChange('takeout')}
            className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
              orderType === 'takeout'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
            }`}
          >
            {t('orders.takeoutOption')}
          </button>
        </div>

        {orderType === 'dine_in' && (
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.chooseTable')}</label>
            <select
              value={tableId}
              onChange={(e) => onTableIdChange(e.target.value)}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option value="">{t('orders.selectTablePlaceholder')}</option>
              {freeTables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.groupTableIds && table.groupTableIds.length > 1
                    ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
                    : table.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {orderType === 'dine_in' && selectedTable && (
          <div className="flex items-center gap-2 px-3 py-2 bg-surface-container-low rounded-lg text-body-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary">table_restaurant</span>
            <span className="font-medium text-on-surface">{selectedTable.label}</span>
            {selectedTable.section && <span>({selectedTable.section})</span>}
          </div>
        )}

        {orderType === 'dine_in' && (
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.guestCount')}</label>
            <input
              type="number"
              min="1"
              value={guestCount}
              onChange={(e) => onGuestCountChange(e.target.value)}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-outline">
            <span className="material-symbols-outlined text-[48px] mb-2">shopping_bag</span>
            <span className="font-body-md text-body-md">{t('orders.emptyCart')}</span>
          </div>
        ) : (
          items.map((item) => (
            <div key={`${item.dishId}-${item.notes || ''}`} className="flex flex-col gap-1.5 border-b border-border-subtle pb-3">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="font-label-md text-label-md">{item.dishName}</p>
                  <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUpdateQuantity(item.dishId, item.quantity - 1, item.notes)}
                    className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
                  <button
                    onClick={() => onUpdateQuantity(item.dishId, item.quantity + 1, item.notes)}
                    className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                  >
                    +
                  </button>
                  <button onClick={() => onRemove(item.dishId, item.notes)} className="text-error ml-2">
                    <span className="material-symbols-outlined text-[20px]">delete</span>
                  </button>
                </div>
              </div>
              {item.notes && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-highest text-on-surface-variant text-body-sm w-fit">
                  <span className="material-symbols-outlined text-[14px]">edit_note</span>
                  <span className="truncate max-w-[200px]">{item.notes}</span>
                </div>
              )}
            </div>
          ))
        )}

        <div>
          <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.notes')}</label>
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            rows={2}
            className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="flex justify-between font-headline-md text-headline-md pt-2">
          <span>{t('orders.total')}</span>
          <span>{total.toLocaleString()}đ</span>
        </div>

        <button
          onClick={onSubmit}
          disabled={submitting || items.length === 0 || !canSubmit}
          className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {submitting ? t('orders.placingOrder') : t('orders.placeOrder')}
        </button>
      </div>
    </div>
  );
}
```

Note: this already includes the per-item note tag, the real table/section context line, and drops the "Tạo lúc"/order-number display — this content was originally planned as a later restyle of the old modal, but now belongs directly in this new component from the start, since there's no separate "restyle the drawer" step anymore. Add `orders.emptyCart` to the i18n additions in Step 5 below.

- [ ] **Step 3: Create `MobileCartDrawer`**

```tsx
'use client';

import { useState } from 'react';
import { useLanguage } from '@/lib/hooks/use-language';

export function MobileCartDrawer({
  itemCount,
  total,
  children,
}: {
  itemCount: number;
  total: number;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  if (itemCount === 0) return null;

  return (
    <div className="lg:hidden fixed bottom-16 inset-x-0 z-40 px-gutter-mobile pb-2">
      <div className="bg-surface-card rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-gutter-mobile py-3 flex items-center justify-between border-b border-border-subtle shrink-0"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">shopping_bag</span>
            <span className="font-label-lg text-label-lg font-bold">{t('orders.itemsSelected', { count: itemCount })}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline-md text-headline-md text-primary font-bold">{total.toLocaleString()}đ</span>
            <span className="material-symbols-outlined">{expanded ? 'expand_more' : 'expand_less'}</span>
          </div>
        </button>
        {expanded && <div className="overflow-y-auto">{children}</div>}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Wire both into `dashboard/orders/page.tsx`**

Remove the imports for `CartSummaryBar` and `CartDrawer`; add imports for `CartPanel` and `MobileCartDrawer`. Update `handleSubmit` to drop the `setCartOpen(false)` line (no longer applicable) and to read `orderType`/`tableId`/`guestCount`/`orderNotes` from the lifted state (Step 1) instead of function parameters — it becomes a zero-argument callback now, since `CartPanel.onSubmit` is `() => void`:

```ts
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const tableIds = table?.groupTableIds ?? (tableId ? [tableId] : null);
      const tableLabel = table?.groupTableIds
        ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
        : table?.label || null;
      const parsedGuestCount = guestCount.trim() === '' ? undefined : Number(guestCount);
      const orderId = await createNewOrder(cart.items, cart.total, orderType, orderType === 'dine_in' ? tableId : null, tableLabel, tableIds, orderNotes, parsedGuestCount);
      cart.clear();
      setOrderType('takeout');
      setTableId('');
      setGuestCount('');
      setOrderNotes('');
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };
```

(Task 7 will extend this further to also pass `subtotal`/`taxAmount` — this step's version is the pre-VAT baseline, matching what Task 2 already added to `createNewOrder`'s signature as trailing optional params that are simply omitted here for now.)

Replace the `view === 'browse'` grid block and the old `<CartSummaryBar .../>` / `{cartOpen && <CartDrawer .../>}` block with:

```tsx
      {view === 'browse' && (
        <div className="px-gutter-mobile md:px-gutter-desktop flex flex-col lg:flex-row gap-gutter-desktop">
          <div className="flex-1 min-w-0">
            <MenuBrowseGrid
              items={visibleItems}
              onAdd={(item) => cart.addItem(item)}
              emptyMessage={normalizedSearch !== '' ? t('orders.noDishesMatchSearch') : undefined}
            />
          </div>
          <aside className="hidden lg:block lg:w-[400px] shrink-0">
            <div className="sticky top-20">
              <CartPanel
                items={cart.items}
                total={cart.total}
                tables={tables}
                orderType={orderType}
                onOrderTypeChange={setOrderType}
                tableId={tableId}
                onTableIdChange={setTableId}
                guestCount={guestCount}
                onGuestCountChange={setGuestCount}
                notes={orderNotes}
                onNotesChange={setOrderNotes}
                onUpdateQuantity={cart.updateQuantity}
                onRemove={cart.removeItem}
                onSubmit={handleSubmit}
                submitting={submitting}
              />
            </div>
          </aside>
        </div>
      )}
```

(The `onAdd` prop here stays `(item) => cart.addItem(item)` for THIS task — Task 4 changes it to pass notes through, don't pre-empt that here.)

And, as a sibling of the above (still inside the component's return, after the `view === 'active'` block):

```tsx
      {view === 'browse' && (
        <MobileCartDrawer itemCount={cart.itemCount} total={cart.total}>
          <CartPanel
            items={cart.items}
            total={cart.total}
            tables={tables}
            orderType={orderType}
            onOrderTypeChange={setOrderType}
            tableId={tableId}
            onTableIdChange={setTableId}
            guestCount={guestCount}
            onGuestCountChange={setGuestCount}
            notes={orderNotes}
            onNotesChange={setOrderNotes}
            onUpdateQuantity={cart.updateQuantity}
            onRemove={cart.removeItem}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        </MobileCartDrawer>
      )}
```

- [ ] **Step 5: Add the new i18n key**

To `vi.orders`: `emptyCart: 'Chưa có món ăn nào trong giỏ',`. To `en.orders`: `emptyCart: 'No items in your cart yet',`.

- [ ] **Step 6: Delete the now-unused old components**

`src/components/orders/cart-drawer.tsx` and `src/components/orders/cart-summary-bar.tsx` have no remaining callers after Step 4 — delete both files rather than leaving dead code.

- [ ] **Step 7: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/orders` on a desktop-width viewport: confirm the cart panel is persistently visible on the right (no button needed to open it), add an item, confirm it appears in the panel immediately. Shrink to a mobile-width viewport: confirm the cart panel is NOT shown as a persistent sidebar; instead, once an item is added, a bottom sheet appears showing item count + total, and tapping it expands in place (no full-screen takeover) to show the same item list/config/submit button. Confirm switching order type or entering a guest count on one viewport width, then resizing to the other, shows the SAME state (proving the lift-state-up fix works — this was the bug this task's design specifically avoids).

- [ ] **Step 8: Commit**

```bash
git add src/components/orders/cart-panel.tsx src/components/orders/mobile-cart-drawer.tsx src/app/dashboard/orders/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.emptyCart hunk
git rm src/components/orders/cart-drawer.tsx src/components/orders/cart-summary-bar.tsx
git commit -m "feat: rebuild Orders/POS cart as a persistent desktop panel and mobile expand-in-place drawer

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 4: Per-item notes at add-to-cart, keyed cart merging

**Files:**
- Modify: `src/lib/hooks/use-cart.ts`
- Modify: `src/components/orders/menu-browse-grid.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.orders`/`en.orders`)

**Interfaces:**
- Changes `useCart.addItem`'s merge key from `dishId` to `dishId + notes`, and adds a `notes` param: `addItem(dish: MenuItem, quantity?: number, notes?: string)`.

- [ ] **Step 1: Update `useCart`**

Replace `src/lib/hooks/use-cart.ts`'s `addItem` with:

```ts
  const addItem = useCallback((dish: MenuItem, quantity = 1, notes?: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.dishId === dish.id && (i.notes || '') === (notes || ''));
      if (existing) {
        return prev.map((i) =>
          i === existing
            ? { ...i, quantity: i.quantity + quantity, totalPrice: (i.quantity + quantity) * i.unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          dishName: dish.name,
          quantity,
          unitPrice: dish.price,
          totalPrice: dish.price * quantity,
          notes: notes || undefined,
        },
      ];
    });
  }, []);
```

`removeItem`/`updateQuantity` currently key by `dishId` alone — since two cart lines can now share a `dishId` with different `notes`, these would affect BOTH lines incorrectly. Update both to also take the item's `notes` and match on both fields, same pattern as `addItem` above:

```ts
  const removeItem = useCallback((dishId: string, notes?: string) => {
    setItems((prev) => prev.filter((i) => !(i.dishId === dishId && (i.notes || '') === (notes || ''))));
  }, []);

  const updateQuantity = useCallback((dishId: string, quantity: number, notes?: string) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => !(i.dishId === dishId && (i.notes || '') === (notes || '')));
      return prev.map((i) =>
        i.dishId === dishId && (i.notes || '') === (notes || '') ? { ...i, quantity, totalPrice: quantity * i.unitPrice } : i
      );
    });
  }, []);
```

`CartPanel` (built in Task 3, already merged) already declares `onUpdateQuantity: (dishId: string, quantity: number, notes?: string) => void` and `onRemove: (dishId: string, notes?: string) => void`, and already calls them with `item.notes` as the third argument in its `items.map(...)` block — so no changes are needed in `cart-panel.tsx` for this step; `useCart`'s new signatures already match what `CartPanel` expects. Just confirm this by reading `src/components/orders/cart-panel.tsx`'s current content — don't re-edit it here.

- [ ] **Step 2: Add a lightweight note-capture UI to `MenuBrowseGrid`**

Read the current file in full (shown in this plan's context above). Add local state for which dish is being annotated:

```tsx
  const [notePromptFor, setNotePromptFor] = useState<MenuItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
```

(add `import { useState } from 'react';` to the top). Change the "Thêm" button's `onClick` from `() => onAdd(dish)` to `() => { setNotePromptFor(dish); setNoteDraft(''); }`.

At the end of the component's returned JSX (as a sibling of the grid `<div>`, inside a fragment), add a small inline modal:

```tsx
      {notePromptFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70]" onClick={() => setNotePromptFor(null)}>
          <div className="bg-surface-card rounded-xl p-gutter-desktop w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-headline text-headline-sm text-on-surface mb-2">{notePromptFor.name}</h3>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.itemNoteLabel')}</label>
            <input
              autoFocus
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={t('orders.itemNotePlaceholder')}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg mb-4"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onAdd(notePromptFor, noteDraft.trim() || undefined);
                  setNotePromptFor(null);
                }
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNotePromptFor(null)}
                className="flex-1 py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => { onAdd(notePromptFor, noteDraft.trim() || undefined); setNotePromptFor(null); }}
                className="flex-1 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
              >
                {t('orders.add')}
              </button>
            </div>
          </div>
        </div>
      )}
```

Wrap the component's existing return value in a `<>...</>` fragment so both the grid and this modal render as siblings. Change the `onAdd` prop type from `(item: MenuItem) => void` to `(item: MenuItem, notes?: string) => void`.

- [ ] **Step 3: Update the call site in `dashboard/orders/page.tsx`**

Change `onAdd={(item) => cart.addItem(item)}` to `onAdd={(item, notes) => cart.addItem(item, 1, notes)}`.

- [ ] **Step 4: Add the new i18n keys**

To `vi.orders`: `itemNoteLabel: 'Ghi chú cho món (không bắt buộc)',`, `itemNotePlaceholder: 'VD: Ít cay, không hành',`. To `en.orders`: `itemNoteLabel: 'Note for this item (optional)',`, `itemNotePlaceholder: 'e.g. Less spicy, no onion',`. Verify `common.cancel` already exists (grep `cancel:` in the `common` blocks) before adding — it should already exist given how widely used it is; if it does, don't duplicate.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/orders`, click "Thêm" on a dish, type a note, confirm it's added to the cart with the note. Add the same dish again with a different note, confirm it appears as a SECOND cart line (not merged). Add the same dish with the SAME note again, confirm it merges (quantity increments) into the existing line, not a third line.

- [ ] **Step 6: Commit**

```bash
git add src/lib/hooks/use-cart.ts src/components/orders/menu-browse-grid.tsx src/app/dashboard/orders/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.itemNote* hunks (and common.cancel only if it didn't already exist)
git commit -m "feat: capture optional per-item notes and key cart merging by dish+notes

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 5: Real category counts on filter chips

**Files:**
- Modify: `src/components/orders/category-tabs.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`

**Interfaces:**
- Changes `CategoryTabs`'s `categories: string[]` prop to `categories: Array<{ name: string; count: number }>` (or an equivalent minimal shape — implementer's call, but the rendered label must be `"{name} ({count})"`).

- [ ] **Step 1: Update `CategoryTabs`**

Read the current file (shown in this plan's context above). Change the prop type and rendering:

```tsx
'use client';

export function CategoryTabs({
  categories,
  active,
  onChange,
  allLabel,
  allCount,
}: {
  categories: Array<{ name: string; count: number }>;
  active: string;
  onChange: (category: string) => void;
  allLabel: string;
  allCount: number;
}) {
  const items = [{ name: 'All', label: `${allLabel} (${allCount})` }, ...categories.map((c) => ({ name: c.name, label: `${c.name} (${c.count})` }))];
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar py-2">
      {items.map((item) => (
        <button
          key={item.name}
          onClick={() => onChange(item.name)}
          className={`whitespace-nowrap px-6 py-2 rounded-full font-label-md text-label-md transition-all active:scale-95 ${
            active === item.name
              ? 'bg-on-surface text-surface'
              : 'bg-surface-card border border-border-subtle text-on-surface-variant'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Update the call site in `dashboard/orders/page.tsx`**

Replace the `categories` computation:

```ts
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of menus) {
      if (!m.available) continue;
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [menus]);
```

(replace the old `const categories = useMemo(...)` line with this). Update the `<CategoryTabs>` usage:

```tsx
            <CategoryTabs
              categories={categoryCounts}
              active={category}
              onChange={setCategory}
              allLabel="All"
              allCount={menus.filter((m) => m.available).length}
            />
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/orders`, confirm each category chip shows a real `(N)` count matching the number of available dishes in that category, and "All" shows the total.

- [ ] **Step 4: Commit**

```bash
git add src/components/orders/category-tabs.tsx src/app/dashboard/orders/page.tsx
git commit -m "feat: show real per-category dish counts on filter chips

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 6: "Bán chạy" (bestseller) badge on the menu grid

**Files:**
- Create: `src/lib/get-top-selling-dish-ids.ts`
- Modify: `src/components/orders/menu-browse-grid.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (one new key under `vi.orders`/`en.orders`)

**Interfaces:**
- Produces: `getTopSellingDishIds(orders: Order[], limit: number): Set<string>` — a small, standalone aggregation (do not refactor `bestsellers-panel.tsx` to share this — see Global Constraints).

- [ ] **Step 1: Create the aggregation helper**

```ts
import { Order } from './types';

export function getTopSellingDishIds(orders: Order[], limit: number): Set<string> {
  const quantityByDish = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items) {
      quantityByDish.set(item.dishId, (quantityByDish.get(item.dishId) || 0) + item.quantity);
    }
  }
  return new Set(
    Array.from(quantityByDish.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([dishId]) => dishId)
  );
}
```

- [ ] **Step 2: Compute today's top-selling dish IDs in `dashboard/orders/page.tsx`**

Add imports: `getTopSellingDishIds` from `@/lib/get-top-selling-dish-ids`. Add:

```ts
  const todaysOrders = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.createdAt >= start);
  }, [orders]);
  const bestsellerDishIds = useMemo(() => getTopSellingDishIds(todaysOrders, 3), [todaysOrders]);
```

Pass it to `MenuBrowseGrid`: add a `bestsellerDishIds={bestsellerDishIds}` prop to the existing `<MenuBrowseGrid ... />` usage.

- [ ] **Step 3: Render the badge in `MenuBrowseGrid`**

Add `bestsellerDishIds?: Set<string>` to the component's props type. Inside the `items.map((dish) => ...)` block, right after the opening of the image container `<div className="relative w-full aspect-[16/10] ...">`, add:

```tsx
            {bestsellerDishIds?.has(dish.id) && (
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-primary text-on-primary font-label-sm text-label-sm shadow-sm flex items-center gap-1 z-10">
                <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                {t('orders.bestsellerBadge')}
              </span>
            )}
```

(this sits alongside the existing price badge — both are `absolute` positioned within the same `relative` container, one `top-2 left-2`, the other already `top-2 right-2`, so they don't overlap).

- [ ] **Step 4: Add the new i18n key**

To `vi.orders`: `bestsellerBadge: 'Bán chạy',`. To `en.orders`: `bestsellerBadge: 'Bestseller',`.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, with at least one paid/active order placed today containing a specific dish, go to `/dashboard/orders`, confirm that dish shows the "Bán chạy" badge and others don't (unless there are 3+ distinct dishes ordered today, in which case only the top 3 by quantity get it).

- [ ] **Step 6: Commit**

```bash
git add src/lib/get-top-selling-dish-ids.ts src/components/orders/menu-browse-grid.tsx src/app/dashboard/orders/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.bestsellerBadge hunk
git commit -m "feat: show real bestseller badge on top-selling dishes in the POS grid

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 7: VAT bill breakdown and submit wiring

**Files:**
- Modify: `src/components/orders/cart-panel.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`

**Interfaces:**
- Consumes: `Restaurant.settings.vatRatePercent` (Task 1) via `useRestaurantSettings()` in `dashboard/orders/page.tsx` (NOT inside `CartPanel` — VAT is computed once in the page, which already owns the cart-config state per Task 3, and passed down as display props; this keeps `CartPanel` a pure display/controlled component with no data-fetching of its own). Consumes: `createNewOrder(..., subtotal?, taxAmount?)` (Task 2).
- Adds two new optional props to `CartPanel`: `taxAmount?: number` and `vatRatePercent?: number` (for the "{{rate}}%" label). The existing `total` prop keeps its current meaning (the pre-tax cart subtotal) — `CartPanel` computes the displayed grand total internally as `taxAmount !== undefined ? total + taxAmount : total`.

- [ ] **Step 1: Add `useRestaurantSettings` to `dashboard/orders/page.tsx` and compute the breakdown**

Read the current file in full (last touched by Tasks 3/4 — build on that exact current state). Add `import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';`. Inside the component:

```ts
  const { restaurant } = useRestaurantSettings();
  const vatRatePercent = restaurant?.settings.vatRatePercent;
  const taxAmount = vatRatePercent ? Math.round(cart.total * (vatRatePercent / 100)) : undefined;
```

- [ ] **Step 2: Pass the breakdown into both `CartPanel` render sites**

Add `taxAmount={taxAmount}` and `vatRatePercent={vatRatePercent}` to BOTH the desktop `<CartPanel ... />` usage and the one inside `<MobileCartDrawer>`.

- [ ] **Step 3: Render the bill breakdown inside `CartPanel`**

In `src/components/orders/cart-panel.tsx`, add `taxAmount?: number;` and `vatRatePercent?: number;` to the props type. Add, right after the props destructuring:

```ts
  const grandTotal = taxAmount !== undefined ? total + taxAmount : total;
```

Replace the existing `<div className="flex justify-between font-headline-md text-headline-md pt-2">` total block with:

```tsx
        <div className="border-t border-border-subtle pt-3 space-y-1">
          <div className="flex justify-between text-body-md text-on-surface-variant">
            <span>{t('orders.subtotal')}</span>
            <span>{total.toLocaleString()}đ</span>
          </div>
          {taxAmount !== undefined && (
            <div className="flex justify-between text-body-md text-on-surface-variant">
              <span>{t('orders.vatLabel', { rate: vatRatePercent })}</span>
              <span>{taxAmount.toLocaleString()}đ</span>
            </div>
          )}
          <div className="flex justify-between font-headline-md text-headline-md pt-1">
            <span>{t('orders.total')}</span>
            <span>{grandTotal.toLocaleString()}đ</span>
          </div>
        </div>
```

- [ ] **Step 4: Update `handleSubmit` to compute and pass the breakdown to `createNewOrder`**

In `dashboard/orders/page.tsx`, update `handleSubmit` (built in Task 3) to compute `subtotal`/`taxAmount` from the same `cart.total`/`vatRatePercent` used for display, and pass them through:

```ts
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const tableIds = table?.groupTableIds ?? (tableId ? [tableId] : null);
      const tableLabel = table?.groupTableIds
        ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
        : table?.label || null;
      const parsedGuestCount = guestCount.trim() === '' ? undefined : Number(guestCount);
      const subtotal = taxAmount !== undefined ? cart.total : undefined;
      const grandTotal = taxAmount !== undefined && subtotal !== undefined ? subtotal + taxAmount : cart.total;
      const orderId = await createNewOrder(cart.items, grandTotal, orderType, orderType === 'dine_in' ? tableId : null, tableLabel, tableIds, orderNotes, parsedGuestCount, subtotal, taxAmount);
      cart.clear();
      setOrderType('takeout');
      setTableId('');
      setGuestCount('');
      setOrderNotes('');
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };
```

This is the key behavior change flagged in the spec: `totalAmount` (the `grandTotal` passed as `createNewOrder`'s second argument) is now post-tax when VAT is configured, whereas it was always `cart.total` (pre-tax) before.

- [ ] **Step 5: Add the new i18n keys**

To `vi.orders`: `subtotal: 'Tạm tính',`, `vatLabel: 'Thuế VAT ({{rate}}%)',`. To `en.orders`: `subtotal: 'Subtotal',`, `vatLabel: 'VAT ({{rate}}%)',`.

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`. With VAT unset in Settings, confirm the cart bill (both desktop panel and mobile expanded drawer) shows only subtotal + total (no VAT line), and the created order's `totalAmount` equals the cart subtotal (check via the order detail page or Firestore console). Set a VAT rate (e.g. 8%), create another order, confirm the bill shows subtotal + VAT line + total on BOTH breakpoints, the arithmetic is correct (`subtotal * 1.08` rounded), and the created order's `totalAmount`/`subtotal`/`taxAmount` fields match.

- [ ] **Step 7: Commit**

```bash
git add src/components/orders/cart-panel.tsx src/app/dashboard/orders/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.subtotal/vatLabel hunks
git commit -m "feat: compute and record real VAT breakdown on order submission

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```

---

### Task 8: Print action and search keyboard shortcut

**Files:**
- Modify: `src/components/orders/cart-panel.tsx`
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/styles/globals.css`
- Modify: `src/lib/i18n/dictionaries.ts` (new keys under `vi.orders`/`en.orders`)

**Interfaces:**
- No new props.

- [ ] **Step 1: Add a scoped print button to `CartPanel`**

Since `CartPanel` (Task 3) is mounted TWICE at once (persistent desktop instance + one inside `MobileCartDrawer`, the inactive one hidden via CSS `display:none` rather than unmounted), use a shared CLASS name, not an `id`, for the print-scoping target — two elements sharing an `id` is invalid HTML and would make the print CSS selector's target ambiguous. Add `className="cart-print-area"` to the component's outer content `<div>` (the one currently `className="bg-surface-card rounded-xl border border-border-subtle flex flex-col"` from Task 3 — append the new class to that same element rather than adding a wrapper). Add a print button near the submit button:

```tsx
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            {t('orders.printPreview')}
          </button>
```

Add scoped print CSS to `src/styles/globals.css` (append, don't restructure the existing file):

```css
@media print {
  body * {
    visibility: hidden;
  }
  .cart-print-area, .cart-print-area * {
    visibility: visible;
  }
  .cart-print-area {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
  }
}
```

This makes the print button a real, scoped action (prints only the current cart's items/bill, not the whole app chrome) rather than the Dashboard's earlier `window.print()` mistake — this is a deliberate, correct implementation of the same action idea, not a repeat of that bug. Since only one of the two mounted `CartPanel` instances is actually visible at a given viewport width (the other has `display:none` via the parent's `hidden`/`lg:hidden` classes, which is not overridden by this print rule), only the visible one prints — no dual-output risk in practice, but don't rely on that being guaranteed pixel-perfect across every browser's print-preview viewport handling; this is a best-effort real print, not a guaranteed-exact one, consistent with the rest of this plan's "real but pragmatic" bar.

- [ ] **Step 2: Add the `/` search-focus shortcut**

In `src/app/dashboard/orders/page.tsx`, add `id="dish-search-input"` to the existing search `<input>` in the `view === 'browse'` block. Add a `useEffect` (import `useEffect` from React):

```ts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        document.getElementById('dish-search-input')?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
```

- [ ] **Step 3: Add the new i18n key**

To `vi.orders`: `printPreview: 'In tạm tính',`. To `en.orders`: `printPreview: 'Print preview',`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`

Run: `npm run dev`, go to `/dashboard/orders`, press `/` while not focused in an input, confirm the dish search input gets focus. Add items to cart, click "In tạm tính" (on the desktop persistent panel, then again after expanding the mobile drawer at a narrow viewport), confirm the browser print preview shows only the cart's items/bill (not the sidebar/header) each time — check via the browser's print preview, not an actual printout.

- [ ] **Step 5: Commit**

```bash
git add src/components/orders/cart-panel.tsx src/app/dashboard/orders/page.tsx src/styles/globals.css
git add -p src/lib/i18n/dictionaries.ts   # stage only the new orders.printPreview hunk
git commit -m "feat: add scoped cart print preview and dish-search keyboard shortcut

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp"
```
