# Tables (Sơ đồ bàn) Stitch Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard/tables` to match the Stitch "Sơ đồ bàn" mockup's structure using only real, data-backed values — area filter, status legend, 4 KPI cards, a table detail drawer with a real order bill breakdown, a new "Chuyển bàn" (table transfer) feature, and a visual re-skin of the existing table grid.

**Architecture:** No schema changes. Reuses `useTables()`, `useOrders()`, the existing `TableGrid` merge-mode UI, and the `MetricCard` component already shipped for the Dashboard. One new component (`TableDetailDrawer`) and one new Firestore write path (`transferTable`, following the same `writeBatch` pattern as the existing `mergeTables`).

**Tech Stack:** Next.js App Router, React client components, TypeScript, Tailwind CSS, Firebase Firestore.

**Spec:** `docs/superpowers/specs/2026-09-08-tables-stitch-parity-design.md`

## Global Constraints

- No automated test suite in this repo. Verify every task with `npx tsc --noEmit` and `npm run lint`; where a live browser check would normally apply, this session's sandbox cannot reach `localhost:3000` from its browser tooling (confirmed and filed as a bug in prior plans this session) — rely on careful code-level tracing instead, and note this explicitly in each task's report rather than claiming an untested browser verification.
- `src/lib/hooks/use-orders.ts` and `src/lib/i18n/dictionaries.ts` both have UNRELATED pre-existing uncommitted content from a separate in-flight feature (an `orders.saveChangesFailed` i18n key, and — resolved by the immediately prior plan — no remaining unrelated hunk in `use-orders.ts` itself, but re-check `git status` before staging regardless). When a task adds new dictionary keys, stage `dictionaries.ts` with `git add -p` and select ONLY the hunks for the keys that task added — never `git add dictionaries.ts` wholesale.
- Every new user-facing string goes into `src/lib/i18n/dictionaries.ts` in BOTH the `vi` object and the matching `en` object, using the exact key names given in each task.
- Only use Tailwind color/spacing tokens already defined in `tailwind.config.js` (checked in this plan's research: `primary`, `primary-fixed`, `primary-fixed-dim`, `on-primary-fixed`, `secondary`, `secondary-container`, `on-secondary-container`, `tertiary`, `surface-container-high`, `outline-variant`, etc. — the full list is in `tailwind.config.js`'s `colors` block). Do NOT invent class names or copy token names from the Stitch mockup's own inline Tailwind config verbatim (it defines a different token set, e.g. `tertiary-fixed`/`on-primary-fixed-variant`, which do NOT exist in this repo's config and would silently no-op, repeating a dead-CSS-class bug already caught once this session).
- Commit messages end with:
  ```
  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
  ```

---

### Task 1: `transferTable` Firestore function + `useTables` wiring

**Files:**
- Modify: `src/lib/firestore.ts` (add a new function after `mergeTables`, which ends around line 410)
- Modify: `src/lib/hooks/use-tables.ts`

**Interfaces:**
- Consumes: existing `writeBatch`, `doc`, `Timestamp` imports already present in `firestore.ts` (used by `mergeTables` just above); `RestaurantTable` type from `../types` (`use-tables.ts`) / `./types` (`firestore.ts` — check the existing import path at the top of `firestore.ts` and match it).
- Produces: `transferTable(restaurantId: string, fromTable: RestaurantTable, toTable: RestaurantTable, userId: string): Promise<void>` in `firestore.ts`; `useTables()`'s returned object gains `transferTable(fromTable: RestaurantTable, toTable: RestaurantTable): Promise<void>`. Task 2 consumes this hook return value.

- [ ] **Step 1: Add `transferTable` to `src/lib/firestore.ts`**

Read the file first to confirm the exact end of `mergeTables` (currently ends `await batch.commit();\n}` around line 410, immediately followed by a blank line and `export function subscribeToTables`). Insert the new function between them:

```ts
// Transfers an active order + occupancy from one table to another. Caller (useTables.transferTable)
// validates: fromTable has no groupTableIds (a merged table must be un-merged before transfer),
// toTable is free and has no groupTableIds — this function trusts that and just applies the writes
// atomically. A transfer always resolves to a single destination table; it does not carry forward
// any merge group.
export async function transferTable(
  restaurantId: string,
  fromTable: RestaurantTable,
  toTable: RestaurantTable,
  userId: string
): Promise<void> {
  const batch = writeBatch(firestore);
  const now = Timestamp.now();

  if (fromTable.currentOrderId) {
    const orderRef = doc(firestore, 'restaurants', restaurantId, 'orders', fromTable.currentOrderId);
    batch.update(orderRef, {
      tableId: toTable.id,
      tableLabel: toTable.label,
      tableIds: [toTable.id],
      updatedAt: now,
      updatedBy: userId,
    });
  }

  const fromRef = doc(firestore, 'restaurants', restaurantId, 'tables', fromTable.id);
  batch.update(fromRef, {
    status: 'free',
    currentOrderId: null,
    occupiedSince: null,
    groupTableIds: null,
    updatedAt: now,
  });

  const toRef = doc(firestore, 'restaurants', restaurantId, 'tables', toTable.id);
  batch.update(toRef, {
    status: 'occupied',
    currentOrderId: fromTable.currentOrderId ?? null,
    occupiedSince: fromTable.occupiedSince ? Timestamp.fromDate(fromTable.occupiedSince) : now,
    groupTableIds: null,
    updatedAt: now,
  });

  await batch.commit();
}
```

- [ ] **Step 2: Wire it into `src/lib/hooks/use-tables.ts`**

Update the import line to add `transferTable as transferTableFn`:

```ts
import { subscribeToTables, createTable, updateTableStatus, mergeTables as mergeTablesFn, transferTable as transferTableFn } from '../firestore';
```

Add a new callback after `mergeTables`:

```ts
  const transferTable = useCallback(
    (fromTable: RestaurantTable, toTable: RestaurantTable) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      return transferTableFn(user.restaurantId, fromTable, toTable, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );
```

Update the return statement to include it:

```ts
  return { tables, loading, error, addTable, setTableStatus, mergeTables, transferTable, occupiedCount, totalCount: tables.length };
```

- [ ] **Step 3: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Both must be clean (or show only pre-existing unrelated errors — note any in the report).

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts src/lib/hooks/use-tables.ts
git status --porcelain   # confirm ONLY these two files are staged
git commit -m "$(cat <<'EOF'
feat: add real table-transfer Firestore write path

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 2: Table detail drawer with bill breakdown + transfer picker

**Files:**
- Create: `src/components/tables/table-detail-drawer.tsx`
- Modify: `src/components/tables/table-grid.tsx`
- Modify: `src/app/dashboard/tables/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add new keys to both `vi.tables` and `en.tables`)

**Interfaces:**
- Consumes: `useTables().transferTable` from Task 1; `useOrders()` (already exists, returns `{ orders, ... }`); `Order`, `RestaurantTable` types from `@/lib/types`.
- Produces: `TableDetailDrawer` component (props below) that Task 3/Task 4 do not touch; `TableGrid` gains an optional `onOpenDetail?: (table: RestaurantTable) => void` prop that Task 5 must preserve when re-skinning.

- [ ] **Step 1: Add new i18n keys**

In `src/lib/i18n/dictionaries.ts`, inside the `vi` object's `tables: { ... }` block (currently ends `statusReserved: 'ĐÃ ĐẶT TRƯỚC',\n  },` around line 201-202), add these keys before the closing brace:

```ts
    tableIsFree: 'Bàn đang trống',
    openTable: 'Mở bàn',
    addMoreItems: 'Gọi thêm món',
    printAndCheckout: 'In hóa đơn & Thu tiền',
    transferTable: 'Chuyển bàn',
    selectDestinationTable: 'Chọn bàn đích',
    noFreeTablesToTransfer: 'Không có bàn trống để chuyển',
    vatAmount: 'Thuế VAT',
```

In the `en` object's matching `tables: { ... }` block (around line 546-568), add the matching English keys before its closing brace:

```ts
    tableIsFree: 'This table is free',
    openTable: 'Open Table',
    addMoreItems: 'Add more items',
    printAndCheckout: 'Print bill & Checkout',
    transferTable: 'Transfer table',
    selectDestinationTable: 'Select destination table',
    noFreeTablesToTransfer: 'No free tables to transfer to',
    vatAmount: 'VAT',
```

- [ ] **Step 2: Create `src/components/tables/table-detail-drawer.tsx`**

```tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Order, RestaurantTable } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function TableDetailDrawer({
  table,
  order,
  freeTables,
  onClose,
  onTransfer,
  transferring,
}: {
  table: RestaurantTable;
  order?: Order;
  freeTables: RestaurantTable[];
  onClose: () => void;
  onTransfer: (toTable: RestaurantTable) => Promise<void>;
  transferring: boolean;
}) {
  const { t } = useLanguage();
  const [showTransferPicker, setShowTransferPicker] = useState(false);
  const canTransfer = !table.groupTableIds && !!order;

  const handlePickTransfer = async (toTable: RestaurantTable) => {
    await onTransfer(toTable);
    setShowTransferPicker(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-stretch justify-end z-[70]" onClick={onClose}>
      <div
        className="bg-surface-card w-full md:w-[420px] h-[85vh] md:h-full rounded-t-2xl md:rounded-none overflow-y-auto p-gutter-desktop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-headline-md">{table.label}</h2>
          <button onClick={onClose} className="text-on-surface-variant">
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-body-sm text-on-surface-variant mb-4">
          <span>{t('tables.seats', { count: table.capacity })}</span>
          {table.section && <span>· {table.section}</span>}
        </div>

        {!order ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <p className="text-text-muted">{t('tables.tableIsFree')}</p>
            <Link
              href="/dashboard/orders"
              className="px-6 py-3 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
            >
              {t('tables.openTable')}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-stack-default mb-4">
              {order.items.map((item) => (
                <div
                  key={`${item.dishId}-${item.notes || ''}`}
                  className="flex justify-between items-start border-b border-border-subtle pb-2"
                >
                  <div>
                    <p className="font-label-md text-label-md">{item.dishName} × {item.quantity}</p>
                    {item.notes && <p className="text-label-sm text-text-muted">{item.notes}</p>}
                  </div>
                  <p className="text-label-sm text-on-surface-variant">{item.totalPrice.toLocaleString()}đ</p>
                </div>
              ))}
            </div>

            <div className="border-t border-border-subtle pt-3 space-y-1 mb-4">
              {order.taxAmount !== undefined && order.subtotal !== undefined && (
                <>
                  <div className="flex justify-between text-body-md text-on-surface-variant">
                    <span>{t('orders.subtotal')}</span>
                    <span>{order.subtotal.toLocaleString()}đ</span>
                  </div>
                  <div className="flex justify-between text-body-md text-on-surface-variant">
                    <span>{t('tables.vatAmount')}</span>
                    <span>{order.taxAmount.toLocaleString()}đ</span>
                  </div>
                </>
              )}
              <div className="flex justify-between font-headline-md text-headline-md pt-1">
                <span>{t('orders.total')}</span>
                <span>{order.totalAmount.toLocaleString()}đ</span>
              </div>
            </div>

            <div className="space-y-2">
              <Link
                href={`/dashboard/orders/${order.id}/edit`}
                className="block text-center py-3 rounded-lg border border-border-subtle text-on-surface font-label-md text-label-md"
              >
                {t('tables.addMoreItems')}
              </Link>
              <Link
                href={`/dashboard/orders/${order.id}`}
                className="block text-center py-3 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
              >
                {t('tables.printAndCheckout')}
              </Link>
              {canTransfer && (
                <button
                  type="button"
                  onClick={() => setShowTransferPicker(true)}
                  className="block w-full text-center py-3 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
                >
                  {t('tables.transferTable')}
                </button>
              )}
            </div>
          </>
        )}

        {showTransferPicker && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[80]"
            onClick={() => setShowTransferPicker(false)}
          >
            <div
              className="bg-surface-card rounded-xl p-gutter-desktop w-full max-w-sm mx-4 max-h-[70vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-headline text-headline-sm mb-3">{t('tables.selectDestinationTable')}</h3>
              {freeTables.length === 0 ? (
                <p className="text-text-muted text-body-sm">{t('tables.noFreeTablesToTransfer')}</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {freeTables.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      disabled={transferring}
                      onClick={() => handlePickTransfer(ft)}
                      className="p-3 rounded-lg border border-border-subtle text-label-md text-label-md disabled:opacity-50"
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowTransferPicker(false)}
                className="mt-4 w-full py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire click-to-open into `src/components/tables/table-grid.tsx`**

Add `onOpenDetail?: (table: RestaurantTable) => void` to the props type (after `onToggleSelect`):

```ts
  onOpenDetail,
}: {
  tables: RestaurantTable[];
  canManage: boolean;
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (tableId: string) => void;
  onOpenDetail?: (table: RestaurantTable) => void;
}) {
```

Change the card's `onClick` (currently `onClick={selectionMode ? () => onToggleSelect(table.id) : undefined}`) to also open the detail drawer when not in selection mode:

```tsx
            onClick={
              selectionMode
                ? () => onToggleSelect(table.id)
                : onOpenDetail
                  ? () => onOpenDetail(table)
                  : undefined
            }
```

And update the className's cursor condition (currently `` selectionMode ? 'cursor-pointer' : '' ``) to also apply when `onOpenDetail` is present:

```tsx
            } ${selectionMode || onOpenDetail ? 'cursor-pointer' : ''} ${isSelected ? 'ring-4 ring-primary' : ''}`}
```

Because the card's inner "Xem đơn hàng" link and "Giải phóng bàn" button are inside this div and would otherwise bubble their click up to the new `onOpenDetail` handler, stop propagation on both. Change:

```tsx
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
```
to:
```tsx
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                onClick={(e) => e.stopPropagation()}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
```

and change:
```tsx
              <button
                onClick={() => handleFree(table)}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                {t('tables.freeTable')}
              </button>
```
to:
```tsx
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleFree(table);
                }}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                {t('tables.freeTable')}
              </button>
```

Also stop propagation on the selection-mode checkbox input, which is not currently clickable itself (it's `readOnly` and the whole card handles the click), so no change needed there.

- [ ] **Step 4: Wire the drawer into `src/app/dashboard/tables/page.tsx`**

Add imports:

```ts
import { useOrders } from '@/lib/hooks/use-orders';
import { RestaurantTable } from '@/lib/types';
import { TableDetailDrawer } from '@/components/tables/table-detail-drawer';
```

Inside the component, after the existing `useTables()` destructure, add `transferTable` to it and add `useOrders()`:

```ts
  const { tables, loading, error, addTable, setTableStatus, mergeTables, transferTable } = useTables();
  const { orders } = useOrders();
```

Add new state after the existing `merging` state:

```ts
  const [detailTable, setDetailTable] = useState<RestaurantTable | null>(null);
  const [transferring, setTransferring] = useState(false);
```

Add a handler function near `handleConfirmMerge`:

```ts
  const handleTransfer = async (toTable: RestaurantTable) => {
    if (!detailTable) return;
    setTransferring(true);
    try {
      await transferTable(detailTable, toTable);
      setDetailTable(null);
    } finally {
      setTransferring(false);
    }
  };
```

Pass `onOpenDetail` to `<TableGrid>` (only meaningful outside merge mode, but the prop is safely ignored by `TableGrid` when `selectionMode` is true since selection-mode click takes priority — see Task 2 Step 3's exact `onClick` logic):

```tsx
      <TableGrid
        tables={tables}
        canManage={canManage}
        onSetStatus={setTableStatus}
        selectionMode={mergeMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onOpenDetail={(table) => setDetailTable(table)}
      />
```

Render the drawer at the end of the returned JSX, just before the final closing `</div>` of the component's root (after the existing merge-confirm floating bar block):

```tsx
      {detailTable && (
        <TableDetailDrawer
          table={detailTable}
          order={orders.find((o) => o.id === detailTable.currentOrderId)}
          freeTables={tables.filter((tb) => tb.status === 'free' && !tb.groupTableIds && tb.id !== detailTable.id)}
          onClose={() => setDetailTable(null)}
          onTransfer={handleTransfer}
          transferring={transferring}
        />
      )}
```

- [ ] **Step 5: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace through: clicking a table card outside merge mode opens the drawer; clicking "Xem đơn hàng" or "Giải phóng bàn" inside a card does NOT also open the drawer (stopPropagation check); a table with `groupTableIds` set does not show the "Chuyển bàn" button; the free-tables list passed to the picker excludes the table itself and any grouped tables.

- [ ] **Step 6: Commit**

```bash
git add src/components/tables/table-detail-drawer.tsx src/components/tables/table-grid.tsx src/app/dashboard/tables/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the hunks adding the 8 new tables.* keys (vi + en) from Step 1 — never stage unrelated pending hunks in this file
git status --porcelain   # confirm dictionaries.ts still shows as modified afterward (unrelated content remains uncommitted)
git commit -m "$(cat <<'EOF'
feat: add table detail drawer with real bill breakdown and transfer action

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 3: Area filter + status legend

**Files:**
- Modify: `src/app/dashboard/tables/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add `tables.allAreas` to both `vi` and `en`)

**Interfaces:**
- Consumes: `CategoryTabs` component (`@/components/orders/category-tabs`), already accepting `categories: Array<{ name: string; count: number }>`, `active`, `onChange`, `allLabel`, `allCount`.
- Produces: nothing new consumed by later tasks — this task's `filteredTables` local variable only affects what's passed to `<TableGrid>` inside this same file.

- [ ] **Step 1: Add i18n key**

In `src/lib/i18n/dictionaries.ts`, add to `vi.tables`: `allAreas: 'Tất cả',` and to `en.tables`: `allAreas: 'All',`.

- [ ] **Step 2: Compute area filter state and status counts in `src/app/dashboard/tables/page.tsx`**

Add the import:

```ts
import { useMemo } from 'react';
```

(If `useState` is already imported from `'react'` on its own line, merge into one import: `import { useState, useMemo } from 'react';`.)

Also import `CategoryTabs`:

```ts
import { CategoryTabs } from '@/components/orders/category-tabs';
```

Add state after the existing `mergeError`/`merging` state:

```ts
  const [areaFilter, setAreaFilter] = useState('All');
```

Add derived values after the existing `handleConfirmMerge` function (or anywhere before the JSX return — implementer's placement choice as long as it's before use):

```ts
  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tb of tables) {
      if (!tb.section) continue;
      counts.set(tb.section, (counts.get(tb.section) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [tables]);

  const filteredTables = useMemo(
    () => (areaFilter === 'All' ? tables : tables.filter((tb) => tb.section === areaFilter)),
    [tables, areaFilter]
  );

  const legendCounts = useMemo(
    () => ({
      free: filteredTables.filter((tb) => tb.status === 'free').length,
      occupied: filteredTables.filter((tb) => tb.status === 'occupied').length,
      reserved: filteredTables.filter((tb) => tb.status === 'reserved').length,
    }),
    [filteredTables]
  );
```

- [ ] **Step 3: Render the filter row and legend, and pass `filteredTables` to the grid**

Insert this block in the JSX right after the existing header `<div className="flex items-center justify-between flex-wrap gap-2">...</div>` block and before the existing `canManage && !mergeMode` add-table form block. Only render it when there's at least one section in use:

```tsx
      {!mergeMode && areaCounts.length > 0 && (
        <CategoryTabs
          categories={areaCounts}
          active={areaFilter}
          onChange={setAreaFilter}
          allLabel={t('tables.allAreas')}
          allCount={tables.length}
        />
      )}

      {!mergeMode && (
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
            {t('tables.statusFree')}: {legendCounts.free}
          </span>
          <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
            {t('tables.statusOccupied')}: {legendCounts.occupied}
          </span>
          <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
            {t('tables.statusReserved')}: {legendCounts.reserved}
          </span>
        </div>
      )}
```

Change the `<TableGrid tables={tables} ...>` call (added/confirmed in Task 2 Step 4) to pass `filteredTables` instead of `tables`:

```tsx
      <TableGrid
        tables={filteredTables}
        canManage={canManage}
        onSetStatus={setTableStatus}
        selectionMode={mergeMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onOpenDetail={(table) => setDetailTable(table)}
      />
```

Do NOT change any other reference to `tables` in this file (e.g. `handleConfirmMerge`'s `tables.filter((tb) => selectedIds.includes(tb.id))`, or the `TableDetailDrawer`'s `freeTables` computation) — those must keep operating on the full unfiltered `tables` array, since selection/transfer targets aren't limited by the visible area filter.

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: with no table having a `section` set, the filter row doesn't render at all; selecting an area filters the grid and the legend counts update to match; merge-mode and the detail drawer still operate on the correct (unfiltered where appropriate) table sets per Step 3's note.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/tables/page.tsx
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the tables.allAreas hunk (vi + en)
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real area filter and live status legend to tables page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 4: KPI cards

**Files:**
- Modify: `src/app/dashboard/tables/page.tsx`
- Modify: `src/components/tables/table-grid.tsx` (export `formatDuration` for reuse)
- Modify: `src/lib/i18n/dictionaries.ts` (add 4 new keys to both `vi.tables` and `en.tables`)

**Interfaces:**
- Consumes: `formatDuration` exported from `table-grid.tsx`; `useTables()`'s existing `occupiedCount`/`totalCount`; `useOrders()`'s `orders` (from Task 2).
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Add i18n keys**

`vi.tables`: `occupancyRate: 'Công suất',`, `guestsPresent: 'Khách đang có mặt',`, `revenueSoFar: 'Doanh thu tạm tính',`, `avgTimePerTable: 'Thời gian TB/bàn',`

`en.tables`: `occupancyRate: 'Occupancy',`, `guestsPresent: 'Guests present',`, `revenueSoFar: 'Revenue so far',`, `avgTimePerTable: 'Avg. time/table',`

- [ ] **Step 2: Export `formatDuration` from `src/components/tables/table-grid.tsx`**

Change:
```ts
function formatDuration(elapsedMs: number): string {
```
to:
```ts
export function formatDuration(elapsedMs: number): string {
```

- [ ] **Step 3: Compute KPI values in `src/app/dashboard/tables/page.tsx`**

Add imports:

```ts
import { useEffect } from 'react';
import { MetricCard } from '@/components/dashboard/metric-card';
import { formatDuration } from '@/components/tables/table-grid';
```

(If `useEffect` isn't already imported from `'react'`, add it to the existing `react` import line alongside `useState`/`useMemo`.)

Update the `useTables()` destructure to include the counts it already returns:

```ts
  const { tables, loading, error, addTable, setTableStatus, mergeTables, transferTable, occupiedCount, totalCount } = useTables();
```

Add a ticking clock and derived KPI values (placed alongside the other `useMemo`s from Task 3):

```ts
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const occupancyPercent = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0;

  const activeDineInOrders = useMemo(
    () => orders.filter((o) => o.orderType === 'dine_in' && o.status !== 'paid' && o.status !== 'cancelled'),
    [orders]
  );
  const guestsPresent = activeDineInOrders.reduce((sum, o) => sum + (o.guestCount ?? 0), 0);
  const revenueSoFar = activeDineInOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const avgOccupiedMs = useMemo(() => {
    const occupied = tables.filter((tb) => tb.status === 'occupied' && tb.occupiedSince);
    if (occupied.length === 0) return null;
    return occupied.reduce((sum, tb) => sum + (now - tb.occupiedSince!.getTime()), 0) / occupied.length;
  }, [tables, now]);
```

- [ ] **Step 4: Render the 4 KPI cards**

Insert this block in the JSX right after the status-legend block added in Task 3 Step 3, and before the `canManage && !mergeMode` add-table form:

```tsx
      {!mergeMode && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label={t('tables.occupancyRate')}
            value={`${occupancyPercent}%`}
            icon="donut_large"
            iconBg="bg-primary-fixed"
            iconColor="text-primary"
          />
          <MetricCard
            label={t('tables.guestsPresent')}
            value={String(guestsPresent)}
            icon="groups"
            iconBg="bg-secondary-container"
            iconColor="text-secondary"
          />
          <MetricCard
            label={t('tables.revenueSoFar')}
            value={`${revenueSoFar.toLocaleString()}đ`}
            icon="payments"
            iconBg="bg-primary-fixed"
            iconColor="text-tertiary"
          />
          <MetricCard
            label={t('tables.avgTimePerTable')}
            value={avgOccupiedMs !== null ? formatDuration(avgOccupiedMs) : '—'}
            icon="schedule"
            iconBg="bg-surface-container-highest"
            iconColor="text-on-surface-variant"
          />
        </div>
      )}
```

- [ ] **Step 5: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: with zero occupied tables, the 4th card shows "—" (not `NaN`/`0m`); occupancy % matches `occupiedCount`/`totalCount` from `useTables()`; guests/revenue only sum active dine-in orders (not takeout, not paid, not cancelled).

- [ ] **Step 6: Commit**

```bash
git add src/app/dashboard/tables/page.tsx src/components/tables/table-grid.tsx
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 4 new tables.* KPI-label hunks (vi + en)
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real occupancy/guests/revenue/avg-time KPI cards to tables page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 5: Re-skin `TableGrid` card visual treatment

**Files:**
- Modify: `src/components/tables/table-grid.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing new — purely a visual pass over the same component's existing structure and props (including `onOpenDetail` from Task 2, which must remain functionally unchanged).

**Note on tokens:** the mockup's own inline Tailwind config defines colors this repo's `tailwind.config.js` does NOT have (e.g. `tertiary-fixed`, `on-primary-fixed-variant`). Do not copy those names. This task maps the mockup's visual intent onto tokens that actually exist in `tailwind.config.js` (verified during planning): `primary`, `primary-fixed`, `on-primary-fixed`, `secondary`, `secondary-container`, `on-secondary-container`, `surface-container-high`, `outline-variant`, `on-surface-variant`.

- [ ] **Step 1: Replace `STATUS_STYLES` with real design tokens**

Change:
```ts
const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'border-[#3DB877] bg-[#F2FAF4] text-[#2F6E4A]',
  occupied: 'border-[#D9931E] bg-[#FFF9EE] text-[#B07412]',
  reserved: 'border-dashed border-[#A89F91] bg-surface',
};
```
to:
```ts
const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'border-secondary bg-secondary-container/40 text-on-secondary-container',
  occupied: 'border-primary-fixed bg-primary-fixed/60 text-on-primary-fixed',
  reserved: 'border-dashed border-outline-variant bg-surface-container-high text-on-surface-variant',
};
```

- [ ] **Step 2: Add hover polish and a status pill to the card**

Read the current file first — Task 2 already modified the card's outer `className` template literal (adding the `onOpenDetail` cursor condition) and the two inner action elements (adding `stopPropagation`). Preserve all of that. On top of it, change the outer card `className` to add shadow/transition classes — the template literal should read (adjust only the static class list, keep the existing `${style}`/cursor/`${isSelected}` interpolations exactly as Task 2 left them):

```tsx
            className={`relative border-2 rounded-xl p-4 text-center min-w-table-card-min-size min-h-table-card-min-size shadow-sm hover:shadow-md transition-shadow ${style} ${
              selectionMode || onOpenDetail ? 'cursor-pointer' : ''
            } ${isSelected ? 'ring-4 ring-primary' : ''}`}
```

Change the status text from a plain paragraph to a small pill badge. Replace:
```tsx
            <p className="font-label-sm text-label-sm uppercase mt-1">{t(`tables.${STATUS_KEY[table.status]}`)}</p>
```
with:
```tsx
            <span className="inline-block px-2 py-0.5 rounded-full bg-surface-card/70 font-label-sm text-label-sm uppercase mt-1">
              {t(`tables.${STATUS_KEY[table.status]}`)}
            </span>
```

- [ ] **Step 3: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Confirm no other card content or behavior changed — this is a visual-only diff. Confirm every class used (`border-secondary`, `bg-secondary-container/40`, `text-on-secondary-container`, `border-primary-fixed`, `bg-primary-fixed/60`, `text-on-primary-fixed`, `border-outline-variant`, `bg-surface-container-high`, `text-on-surface-variant`, `bg-surface-card/70`) resolves to a real, defined token by grepping `tailwind.config.js` — flag in the report if any don't (they were checked during planning but re-verify against the live file).

- [ ] **Step 4: Commit**

```bash
git add src/components/tables/table-grid.tsx
git status --porcelain
git commit -m "$(cat <<'EOF'
style: re-skin table grid cards to match Stitch mockup using real design tokens

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```
