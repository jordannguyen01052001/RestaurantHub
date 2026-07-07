# Table Occupancy & Duration Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let staff (including `employee` role) view the Floor Plan, see table free/occupied status, and see how long each occupied table has been in use since its first order — with employees limited to view-only.

**Architecture:** Add an `occupiedSince: Date | null` field to `RestaurantTable`, set once (server-side, in Firestore mutation functions) when a table transitions from non-occupied to occupied, and cleared when the table is freed. The Floor Plan page drops its manager-only gate; the table grid component gains a `canManage` prop that hides mutating controls (Add Table form, Free Table button) for employees, and adds a live-updating elapsed-time display with a 60-minute overdue warning color.

**Tech Stack:** Next.js (App Router), TypeScript, Firebase Firestore (client SDK), Tailwind CSS. No test framework is configured in this repo (`package.json` has no test script, no `*.test.*` files exist) — verification for this plan is manual (dev server + browser + Firestore console), matching the existing codebase convention. Do not introduce a test framework as part of this feature.

## Global Constraints

- Follow existing code patterns exactly: Firestore Timestamp fields are read via `d.data().<field>?.toDate?.() || <fallback>` in `subscribeToTables` ([src/lib/firestore.ts:304](../../../src/lib/firestore.ts#L304)).
- `occupiedSince` must NOT reset when an already-occupied table receives another order — only set on the free/reserved → occupied transition.
- Employees (`role === 'employee'`) get read-only access to `/dashboard/tables`: no Add Table form, no Free Table button. Managers/admins (`canManage`) keep full access, unchanged from today.
- Warning threshold is fixed at 60 minutes (not configurable) per spec.
- No new dependencies.

---

### Task 1: Add `occupiedSince` to the table data model

**Files:**
- Modify: `src/lib/types/table.ts`
- Modify: `src/lib/firestore.ts:271-288` (`createTable`)
- Modify: `src/lib/firestore.ts:304-327` (`subscribeToTables`)

**Interfaces:**
- Produces: `RestaurantTable.occupiedSince: Date | null` — consumed by Task 2, 3, and 4.

- [ ] **Step 1: Add the field to the type**

In `src/lib/types/table.ts`, update the interface:

```ts
export type TableStatus = 'occupied' | 'free' | 'reserved';

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  label: string;              // e.g. "Table #14"
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  occupiedSince: Date | null; // set when status transitions to 'occupied'; cleared when freed
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

- [ ] **Step 2: Initialize the field on table creation**

In `src/lib/firestore.ts`, in `createTable` (around line 277), add `occupiedSince: null` to the new doc:

```ts
export async function createTable(
  restaurantId: string,
  label: string,
  capacity: number,
  section?: string
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'tables'), {
    restaurantId,
    label,
    capacity,
    status: 'free',
    currentOrderId: null,
    occupiedSince: null,
    section: section || null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}
```

- [ ] **Step 3: Convert the field when reading tables**

In `src/lib/firestore.ts`, in `subscribeToTables` (around line 313-319), add the conversion:

```ts
callback(
  snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    occupiedSince: d.data().occupiedSince?.toDate?.() || null,
    createdAt: d.data().createdAt?.toDate?.() || new Date(),
    updatedAt: d.data().updatedAt?.toDate?.() || new Date(),
  })) as RestaurantTable[]
);
```

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors related to `RestaurantTable` or `table.ts`/`firestore.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types/table.ts src/lib/firestore.ts
git commit -m "feat: add occupiedSince field to RestaurantTable"
```

---

### Task 2: Set `occupiedSince` when a table becomes occupied

**Files:**
- Modify: `src/lib/firestore.ts:74-117` (`createOrder`)

**Interfaces:**
- Consumes: `RestaurantTable.occupiedSince` (Task 1), Firestore `getDoc` (already imported in this file, used by `createTransaction`).
- Produces: no new exported symbols — `createOrder`'s signature is unchanged.

- [ ] **Step 1: Read the table's current status before updating it**

In `src/lib/firestore.ts`, replace the table-update block inside `createOrder` (currently lines 100-106):

```ts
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
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify the free → occupied transition sets the timestamp**

Run: `npm run dev`, sign in as a manager/admin, place a first order on a currently-free table. In the Firebase console (or via the app's "View order" + table grid once Task 4 lands), confirm the table document now has `status: 'occupied'` and a non-null `occupiedSince`.

- [ ] **Step 4: Manually verify a second order on the same table does not reset the timestamp**

Note the `occupiedSince` value from Step 3, wait at least a minute, then place a second order on the same (still-occupied) table. Re-check the table document in the Firebase console: `occupiedSince` must be unchanged from Step 3, while `currentOrderId` and `updatedAt` change.

- [ ] **Step 5: Commit**

```bash
git add src/lib/firestore.ts
git commit -m "feat: set occupiedSince on first order for a table"
```

---

### Task 3: Clear `occupiedSince` when a table is freed

**Files:**
- Modify: `src/lib/firestore.ts:164-202` (`createTransaction`)
- Modify: `src/lib/firestore.ts:292-302` (`updateTableStatus`)

**Interfaces:**
- Consumes: `RestaurantTable.occupiedSince` (Task 1).
- Produces: no new exported symbols.

- [ ] **Step 1: Clear on payment completion**

In `src/lib/firestore.ts`, in `createTransaction`, update the table-free block (currently lines 185-191):

```ts
  if (tableId) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
      status: 'free',
      currentOrderId: null,
      occupiedSince: null,
      updatedAt: Timestamp.now(),
    });
  }
```

- [ ] **Step 2: Clear on manual "Free Table" override**

In `src/lib/firestore.ts`, update `updateTableStatus` (currently lines 292-302):

```ts
export async function updateTableStatus(
  restaurantId: string,
  tableId: string,
  status: RestaurantTable['status']
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
    status,
    ...(status === 'free' ? { currentOrderId: null, occupiedSince: null } : {}),
    updatedAt: Timestamp.now(),
  });
}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify payment clears the timestamp**

With the table from Task 2 still occupied, complete payment for its order through the app's normal checkout flow. In the Firebase console, confirm the table document now has `status: 'free'`, `currentOrderId: null`, and `occupiedSince: null`.

- [ ] **Step 5: Manually verify manual free clears the timestamp**

Place a new order on a free table (so it becomes occupied with a non-null `occupiedSince`), then use the existing "Free Table" button (as a manager) to free it manually. Confirm in the Firebase console that `occupiedSince` is now `null`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/firestore.ts
git commit -m "feat: clear occupiedSince when a table is freed"
```

---

### Task 4: Add warning color token for overdue tables

**Files:**
- Modify: `tailwind.config.js`

**Interfaces:**
- Produces: Tailwind color `status-overdue` (`bg-status-overdue/10`, `border-status-overdue`, `text-status-overdue`) — consumed by Task 5.

- [ ] **Step 1: Add the color**

In `tailwind.config.js`, add a new entry alongside the existing `status-*` colors (after `'status-paid': '#1A237E',`):

```js
        'status-pending': '#FFB300',
        'status-preparing': '#03A9F4',
        'status-ready': '#4CAF50',
        'status-paid': '#1A237E',
        'status-overdue': '#F57C00',
```

- [ ] **Step 2: Verify the build picks up the new color**

Run: `npm run dev` (or `npx tailwindcss -i src/app/globals.css -o /dev/null` if a standalone check is preferred), then confirm no Tailwind config errors in the terminal output.

- [ ] **Step 3: Commit**

```bash
git add tailwind.config.js
git commit -m "feat: add status-overdue color token for long-occupied tables"
```

---

### Task 5: Show elapsed occupied time and overdue warning in the table grid

**Files:**
- Modify: `src/components/tables/table-grid.tsx`

**Interfaces:**
- Consumes: `RestaurantTable.occupiedSince` (Task 1), `status-overdue` Tailwind color (Task 4).
- Produces: `TableGrid` now requires a `canManage: boolean` prop — consumed by Task 6.

- [ ] **Step 1: Rewrite the component**

Replace the full contents of `src/components/tables/table-grid.tsx`:

```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RestaurantTable } from '@/lib/types';

const WARNING_THRESHOLD_MS = 60 * 60 * 1000;

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'bg-status-ready/10 border-status-ready text-status-ready',
  occupied: 'bg-status-pending/10 border-status-pending text-status-pending',
  reserved: 'bg-secondary/10 border-secondary text-secondary',
};

const OVERDUE_STYLE = 'bg-status-overdue/10 border-status-overdue text-status-overdue';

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
}: {
  tables: RestaurantTable[];
  canManage: boolean;
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">No tables configured yet</p>;
  }

  const handleFree = (table: RestaurantTable) => {
    if (!confirm(`Mark ${table.label} as free? Use this if a customer left without a formal checkout.`)) return;
    onSetStatus(table.id, 'free');
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => {
        const elapsedMs =
          table.status === 'occupied' && table.occupiedSince ? now - table.occupiedSince.getTime() : null;
        const isOverdue = elapsedMs !== null && elapsedMs >= WARNING_THRESHOLD_MS;
        const style = isOverdue ? OVERDUE_STYLE : STATUS_STYLES[table.status];

        return (
          <div key={table.id} className={`border-2 rounded-xl p-4 text-center ${style}`}>
            <p className="font-headline-md text-headline-md">{table.label}</p>
            <p className="font-label-sm text-label-sm uppercase mt-1">{table.status}</p>
            <p className="text-label-sm mt-1">{table.capacity} seats</p>
            {elapsedMs !== null && <p className="text-label-sm mt-1">{formatDuration(elapsedMs)}</p>}
            {table.currentOrderId && (
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                className="mt-2 inline-block text-label-sm underline"
              >
                View order
              </Link>
            )}
            {canManage && table.status !== 'free' && (
              <button
                onClick={() => handleFree(table)}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                Free Table
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: an error at this point in `src/app/dashboard/tables/page.tsx` (`<TableGrid>` missing the required `canManage` prop) — this is expected and gets fixed in Task 6. Confirm there are no *other* type errors in `table-grid.tsx` itself.

- [ ] **Step 3: Commit**

```bash
git add src/components/tables/table-grid.tsx
git commit -m "feat: show live elapsed occupied time and overdue warning on table grid"
```

---

### Task 6: Open Floor Plan page to employees (read-only)

**Files:**
- Modify: `src/app/dashboard/tables/page.tsx`

**Interfaces:**
- Consumes: `TableGrid` with required `canManage: boolean` prop (Task 5), `useRestaurant().canManage` (existing, `src/lib/hooks/use-restaurant.ts`).

- [ ] **Step 1: Remove the page-level gate and hide manager-only controls**

Replace the full contents of `src/app/dashboard/tables/page.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTables } from '@/lib/hooks/use-tables';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { TableGrid } from '@/components/tables/table-grid';

export default function TablesPage() {
  const { canManage } = useRestaurant();
  const { tables, loading, error, addTable, setTableStatus } = useTables();
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [adding, setAdding] = useState(false);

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

  if (loading) return <div className="text-center py-12 text-text-muted">Loading tables...</div>;
  if (error) return <div className="text-center py-12 text-error">Failed to load tables: {error}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Floor Plan</h1>

      {canManage && (
        <form onSubmit={handleAdd} className="flex gap-2 flex-wrap items-end bg-surface-card p-4 rounded-xl border border-border-subtle">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">Table Label</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Table #01"
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">Capacity</label>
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
            Add Table
          </button>
        </form>
      )}

      <TableGrid tables={tables} canManage={canManage} onSetStatus={setTableStatus} />
    </div>
  );
}
```

Note: the `AccessDenied` import is dropped since the page no longer blocks anyone. If `AccessDenied` is unused elsewhere, leave the component file itself alone — only this page's import changes.

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors (this resolves the expected error from Task 5, Step 2).

- [ ] **Step 3: Manually verify employee read-only access**

Run: `npm run dev`, sign in as a user with `role: 'employee'`, navigate to `/dashboard/tables`. Confirm:
- The page loads (no "Access Denied").
- The Add Table form is not visible.
- Occupied tables show elapsed time; the "Free Table" button is not visible on any table.
- "View order" links still work.

- [ ] **Step 4: Manually verify manager access is unchanged**

Sign in as a `manager` or `admin`, navigate to `/dashboard/tables`. Confirm the Add Table form and "Free Table" button are visible and functional as before, and elapsed time / overdue coloring display correctly on occupied tables.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/tables/page.tsx
git commit -m "feat: allow employees read-only access to the Floor Plan"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in the touched files.
- [ ] Full manual walkthrough as an employee: view Floor Plan → see an occupied table's live-ticking duration → wait for (or simulate via Firebase console by backdating `occupiedSince`) the 60-minute mark → confirm the card switches to the overdue color.
