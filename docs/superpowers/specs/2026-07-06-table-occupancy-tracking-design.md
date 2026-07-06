# Table Occupancy & Duration Tracking — Design

## Purpose

Staff (role `employee`) currently cannot see the Floor Plan page at all — it's gated to
`manager`/`admin`. Staff need to see which tables are free/occupied, and how long a table
has been occupied, measured from when its first order was placed (not reset by follow-up
orders on the same table).

## Data model

`RestaurantTable` ([src/lib/types/table.ts](../../../src/lib/types/table.ts)) gets one new
field:

```ts
occupiedSince: Date | null;
```

- Set once when a table transitions from a non-`occupied` status to `occupied`.
- Left untouched by subsequent orders placed on an already-occupied table (adding items
  doesn't reset the clock).
- Cleared to `null` whenever the table is freed (payment completes, or a manager manually
  frees the table).

## Backend changes (`src/lib/firestore.ts`)

- **`createOrder()`** ([:74](../../../src/lib/firestore.ts#L74)): before updating the
  table doc, read the table's current status. If it is not already `occupied`, include
  `occupiedSince: Timestamp.now()` in the update; otherwise omit the field so the existing
  value is preserved.
- **`createTransaction()`** ([:164](../../../src/lib/firestore.ts#L164)): when freeing the
  table on payment, include `occupiedSince: null` in the update.
- **`updateTableStatus()`** ([:292](../../../src/lib/firestore.ts#L292)): when the target
  status is `free`, include `occupiedSince: null` alongside the existing
  `currentOrderId: null` reset.

## Access control

- **`src/app/dashboard/tables/page.tsx`**: remove the page-level `canManage` gate that
  currently blocks employees with `AccessDenied`. All authenticated staff can view the
  Floor Plan.
- The "Add Table" form and the "Free Table" button remain manager/admin-only:
  - `TablesPage` only renders the Add Table form when `canManage` is true.
  - `TableGrid` accepts a `canManage: boolean` prop and only renders the "Free Table"
    button when true.
- Employees get a read-only grid: table label, status, capacity, occupancy duration, and
  the "View order" link (view-only, no mutation).

## UI — duration display

In `TableGrid` ([src/components/tables/table-grid.tsx](../../../src/components/tables/table-grid.tsx)):

- For any table with `status === 'occupied'` and a non-null `occupiedSince`, show elapsed
  time as `"Xm"` under 60 minutes, or `"Xh YYm"` at/above 60 minutes.
- The elapsed time recomputes every minute client-side via `setInterval`/`setTimeout` —
  no additional Firestore reads.
- **Warning threshold**: once elapsed time reaches 60 minutes, the table's card switches
  from the normal "occupied" color to a warning color (amber/orange) so staff notice
  long-running tables. Below 60 minutes, styling is unchanged from today.

## Out of scope

- Historical occupancy analytics/reporting (e.g. average table turnover time).
- Configurable warning threshold (fixed at 60 minutes for this iteration).
- Reservations (`reserved` status) are unaffected — this feature only tracks `occupied`
  duration.
