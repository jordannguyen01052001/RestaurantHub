# Order Editing, Employee Order Parity & Table Merging — Design

## Purpose

Three related gaps in the current order/table flow:

1. Once an order is created, its items are frozen — there's no way to add or remove
   dishes from an already-placed order (e.g. the table asks for more food, or wants to
   drop something before it's cooked).
2. Role `employee` can create orders but cannot confirm them, record payment, or (once
   built) edit their items — those actions are gated to `manager`/`admin` only, both in
   the UI and in Firestore rules. The business wants employees to have full operational
   control over orders.
3. When a large party is seated across multiple physical tables (e.g. 8 guests across
   two 4-seat tables), there's no way to treat them as one party with one bill — each
   table can only ever have its own independent order.

## Part 1 — Edit items on an unpaid order

### Data flow

No new fields. Uses the existing `Order.items` / `Order.totalAmount`.

- **`src/lib/hooks/use-cart.ts`**: `useCart()` accepts an optional `initialItems:
  OrderItem[]` argument and seeds `useState` with it (defaults to `[]`, so the existing
  new-order flow on `src/app/dashboard/orders/page.tsx` is unaffected).
- **`src/lib/firestore.ts`**: new `updateOrderItems(restaurantId, orderId, items,
  totalAmount, userId)` — `updateDoc`s `items`, `totalAmount`, `updatedAt`, `updatedBy`
  on the order, then calls `createNotification(restaurantId, 'order_updated', ...,
  userId, orderId)`.
- **`src/lib/types/notification.ts`**: `NotificationType` gains `'order_updated'`.
- **`src/lib/hooks/use-orders.ts`**: new `updateItems(orderId, items, totalAmount)`
  callback wrapping `updateOrderItems`.

### UI

- **`src/components/orders/order-detail.tsx`**: add an "Edit order" button, shown when
  `order.status !== 'paid' && order.status !== 'cancelled'` (i.e. any point before
  payment/cancellation — `pending`, `preparing`, `ready`). Navigates to
  `/dashboard/orders/[id]/edit`.
- New page **`src/app/dashboard/orders/[id]/edit/page.tsx`**: reuses
  `MenuBrowseGrid` (add dishes) and a simplified item list (quantity +/-, remove — same
  interaction as the existing `CartDrawer` item rows, extracted into a shared
  presentational piece or duplicated inline, whichever keeps the diff smaller). Seeds
  `useCart(order.items)`. Does **not** expose table/order-type/notes editing — those are
  unchanged, per user request scoped to items only. A sticky "Save changes" bar replaces
  "Place order"; on save, calls `updateItems` and routes back to
  `/dashboard/orders/[id]`.
- Table assignment is untouched by editing: `tableId`/`tableLabel`/`orderType` on the
  order are never modified by this flow, only `items` and `totalAmount`.

## Part 2 — Employee parity on order actions

- **`firestore.rules`** (`orders` match block, currently
  `allow update: if ... && isManager() && ...`): change `isManager()` to `isEmployee()`.
  This is the actual enforcement point — without it, employees would still be rejected
  server-side regardless of UI changes.
- **`src/components/orders/order-detail.tsx`**: remove the `canManage &&` gate on the
  confirm/mark-ready and record-payment buttons. The remaining condition is just
  `order.status !== 'paid' && order.status !== 'cancelled'`.
- The "Edit order" button from Part 1 is likewise available to all roles (no `canManage`
  gate).
- Explicitly unaffected by this change (still `canManage`-gated, per existing behavior):
  Menu, Inventory, Reports, Team pages, and the "Free table" / "Add table" actions on the
  Tables page.

## Part 3 — Merging tables

### Data model

- **`RestaurantTable`** (`src/lib/types/table.ts`): new field
  `groupTableIds: string[] | null` — the full set of table ids in the current merge
  group, including the table itself; `null` when not merged.
- **`Order`** (`src/lib/types/order.ts`): new field `tableIds: string[] | null` —
  mirrors `tableId` but as an array covering every table the order applies to; `null`
  for takeout, `[tableId]` for a normal single-table dine-in order, `[id1, id2, ...]`
  for a merged order. `tableId`/`tableLabel` remain as the primary table's id and a
  **display string that is already the joined label** (e.g. `"Bàn 3 + Bàn 4"`) when
  merged — this means `order-detail.tsx`, `live-orders-panel.tsx`, and
  `transaction-table.tsx` (reports) require **no changes** to show merged orders
  correctly; they just render `order.tableLabel` as they already do.

### Merge action

- Entry point: **Tables page** (`src/app/dashboard/tables/page.tsx` /
  `table-grid.tsx`). A "Gộp bàn" toggle switches the grid into multi-select mode
  (checkbox overlay per table card); a floating action bar appears once 2+ tables are
  selected, with a "Gộp N bàn" confirm button.
- Available to all roles (employee included), matching Part 2's parity decision — no
  `canManage` gate. Firestore's `tables` collection already allows
  `isEmployee()` on `update`, so no rules change is needed for this part.
- Validation before merge is allowed:
  - No selected table may already have a non-null `groupTableIds` (already in another
    group) — merging an existing group is out of scope; show an error.
  - At most one selected table may have a non-null `currentOrderId`. If two or more
    already have independent active orders, block with an error asking staff to pay or
    otherwise resolve one first — reconciling two pre-existing orders' items is out of
    scope.
- **`src/lib/firestore.ts`**: new `mergeTables(restaurantId, tableIds, userId)` using a
  `writeBatch` for atomicity:
  - If one of the tables has an active order: update that order —
    `tableIds = [...group]`, `tableLabel` = table labels joined with `" + "`. Update
    every table in the group — `groupTableIds = [...group]`, `status = 'occupied'`,
    `currentOrderId` = the shared order id, `occupiedSince` = the already-occupied
    table's existing `occupiedSince` (earliest timestamp is preserved, not reset).
  - If none has an order (all selected tables were `free`): update every table —
    `groupTableIds = [...group]`, `status = 'occupied'`, `occupiedSince = now`,
    `currentOrderId` stays `null` until the first order is placed against the group.
- **`table-grid.tsx`**: tables with a non-null `groupTableIds` render a badge/shared
  border showing the other member labels (e.g. "Gộp: Bàn 3, Bàn 4").

### Placing the first order for an already-merged, order-less group

- **`src/app/dashboard/orders/page.tsx`**: the table `<select>` currently filters
  `status === 'free'`. Change the filter to `!table.currentOrderId` — this naturally
  includes both plain free tables and merged tables that don't have an order yet, while
  excluding any table (grouped or not) that already has one. A merged group appears as
  a single entry (using the group's joined label), not one entry per table.
- **`createOrder`** (`src/lib/firestore.ts`): when the chosen table has
  `groupTableIds`, set the new order's `tableIds` to that array and `tableLabel` to the
  joined label, and set `currentOrderId` on **every** table in the group (not just the
  one selected in the dropdown).

### Payment auto-splits the group

- **`createTransaction`** (`src/lib/firestore.ts`): currently frees only
  `order.tableId`. Change to read `order.tableIds` (falling back to `[order.tableId]`
  for pre-existing single-table orders that predate this field) and, for every table id
  in that list, reset `status = 'free'`, `currentOrderId = null`,
  `occupiedSince = null`, **and** `groupTableIds = null`. This is the only place a group
  is dissolved — there is no manual "un-merge" action (explicitly out of scope, see
  below); paying the merged order's bill is what releases all its tables back to free,
  independent, non-grouped state.

## Out of scope

- Merging two tables that both already have independent active orders (reconciling two
  pre-existing item lists into one order).
- Manually splitting/un-merging a group before payment.
- Editing table assignment, order type, or notes from the order-edit screen (Part 1) —
  only items and total.
- Notification visibility changes — `order_updated` follows the existing
  manager/admin-only notification read rule, same as `new_order` today.
