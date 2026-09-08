# Tables (Sơ đồ bàn) Stitch Parity (Real Features, No Reservations/KDS)

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

`/dashboard/tables` was only lightly restyled in the earlier redesign pass,
not rebuilt to match the richer Stitch mockup the user supplied locally at
`/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/s_b_n_culinary_central/code.html`
(desktop) and the `..._mobile` variant. The user wants real, data-backed
parity here too, following the same "no fake numbers" rule already applied
to Dashboard and Orders/POS.

Explicitly dropped for this spec (user's call, same reasoning as prior
pages' dropped features): the "Chờ thanh toán" table status (no such
concept exists in this system — a table is either `free`, `occupied`, or
`reserved`), a full reservation system (guest name/phone/reservation time),
per-item "served" checkmarks in the table detail view (KDS-adjacent,
already dropped for Orders), and the mockup's kitchen "Runner" alert
banner ("Bếp vừa hoàn thành 2 món" — same reasoning as the Dashboard's
dropped "Nhắc bếp"). None of these get stubs — they're simply absent from
the rebuilt page.

The mockup is a responsive card grid, not a spatial/drag-drop floor-plan
editor — desktop and mobile differ only in grid density and the app's
existing sidebar-vs-bottom-nav chrome, not in structural pattern (unlike
Orders/POS's cart, which needed two different components). One page,
responsive Tailwind classes, no new components per breakpoint.

## Goal

Rebuild `/dashboard/tables` to match the mockup's structure where
data-backed: area filter, live status legend, real KPI cards, a table
detail drawer reusing Orders' VAT-aware bill breakdown, and one genuinely
new real feature — transferring an order from one table to another
(distinct from the existing table-merge feature).

## Reference

Ground truth: `code.html` (desktop) and `..._mobile/code.html` (mobile) at
the path above — read directly during implementation, don't copy their
static/fabricated numbers.

## Schema additions

None. Every KPI and UI element below is computed from fields that already
exist on `RestaurantTable` (`status`, `section`, `groupTableIds`,
`occupiedSince`, `currentOrderId`) and `Order` (`guestCount`, `totalAmount`,
`subtotal`, `taxAmount`, `tableId`/`tableLabel`/`tableIds`).

## Page structure changes

### Area filter

`CategoryTabs`-style filter chips ("Tất cả" + one per distinct
`table.section` value present in the data) above the grid. Reuse the
existing `CategoryTabs` component's pattern (as already extended for
Orders' category counts) or a lighter variant if `CategoryTabs`'s props
don't fit tables cleanly — implementer's call, documented in the report.
Filtering is client-side over the already-subscribed `tables` array. If no
table has a `section` set, don't show the filter row at all (matches the
existing "don't show a VAT line when VAT is unset" pattern from Orders).

### Status legend

Row of small chips showing real counts per status: Trống (`free`), Đang
phục vụ (`occupied`), Đã đặt trước (`reserved`) — computed via
`tables.filter(t => t.status === X).length`. No "Chờ thanh toán" chip (see
Problem section — dropped).

### KPI cards (4, matching mockup's card count)

1. **Công suất (%)** — `occupiedCount / totalCount * 100`, rounded. Reuses
   `useTables()`'s existing `occupiedCount`/`totalCount`.
2. **Khách đang có mặt** — sum of `guestCount` across all currently active
   dine-in orders (`orders.filter(o => o.orderType === 'dine_in' &&
   o.status !== 'paid' && o.status !== 'cancelled').reduce((s, o) => s +
   (o.guestCount ?? 0), 0)`), shown as "X khách". Requires `useOrders()` on
   this page (not currently imported) — a live subscription already used
   elsewhere, no new hook needed.
3. **Doanh thu tạm tính** — sum of `totalAmount` across the same active
   dine-in orders set (already includes VAT per the Orders plan's
   totalAmount semantics — no separate tax handling needed here, just sum
   the field).
4. **Thời gian TB/bàn** — average of `now - occupiedSince` across tables
   currently `occupied`, formatted with the same `formatDuration` helper
   `TableGrid` already has (hoist it to a shared location if both the grid
   and the KPI card need it, or duplicate the ~6-line function — implementer's
   call). This replaces the mockup's "vòng quay bàn" (turnover-rate) metric,
   which would require historical multi-order analytics this repo doesn't
   have — per the user's explicit decision, simplified to average
   current-occupancy duration instead.

If there are zero occupied tables, KPI 4 shows a neutral placeholder (e.g.
"—") rather than `NaN` or `0m` — a genuine "no data" case, not fabrication.

### Table grid

Keep the existing `TableGrid` component and its real merge-mode
selection UI — re-skin visual treatment (card styling, status colors,
spacing) to match the mockup, but the underlying merge logic,
`onSetStatus`/"Trả bàn" confirm-and-free flow, and elapsed-time/overdue
styling are already correct and stay as-is functionally.

### Table detail drawer (new)

Clicking a table card (when not in merge-selection mode) opens a
right-side drawer/panel (desktop) or bottom sheet (mobile) — implementer's
choice of exact overlay mechanism, consistent with this app's existing
lightweight-panel patterns (e.g. `CartPanel`'s structure is a reasonable
reference for a controlled panel component, though this one doesn't need
CartPanel's dual desktop/mobile split since there's no structural
difference here — a single responsive component is enough).

- If the table has no `currentOrderId`: show table label, capacity,
  section, and a "Mở bàn" quick action that's just a link to
  `/dashboard/orders` (starts a new order) with the table pre-selectable —
  do not attempt to pre-fill the orders page's cart state via query params
  unless trivial; a plain link is an acceptable minimal version, documented
  as such if that's what ships.
- If the table has a `currentOrderId`: fetch/find that order from
  `useOrders()`'s already-subscribed `orders` array (no new Firestore read
  needed) and show: item list (dish name, qty, unit price — no per-item
  served-checkmark, per Problem section), subtotal/VAT/total breakdown
  (reuse the same computation pattern `CartPanel`/`dashboard/orders/page.tsx`
  already use: show subtotal + VAT line only when `order.taxAmount != null`,
  otherwise just the total), and three actions: "Gọi thêm món" (link to
  `/dashboard/orders/{orderId}/edit`, already exists), "In hóa đơn & Thu
  tiền" (link to the order detail page `/dashboard/orders/{orderId}`,
  where payment recording already lives — do not duplicate the payment UI
  here), and the new "Chuyển bàn" action (below).

### Chuyển bàn (table transfer) — new real feature

A genuinely new feature, distinct from the existing merge feature. From
the detail drawer of an occupied, non-grouped table, "Chuyển bàn" opens a
small picker (reuse a similar lightweight-modal pattern to the Orders
per-item note prompt) listing other tables with `status === 'free'`.
Selecting one transfers:

- The order's `tableId`/`tableLabel`/`tableIds` (if it had `tableIds`, set
  to `[newTableId]` — a transfer always resolves to a single destination
  table, it does not carry a merge group forward) to the destination.
- `currentOrderId` and `occupiedSince` move from the source table to the
  destination table (destination becomes `occupied`, keeps the original
  `occupiedSince` timestamp — the guest's dwell time doesn't reset just
  because they moved tables).
- The source table becomes `free` (`currentOrderId: null, occupiedSince:
  null, groupTableIds: null`).

New Firestore function `transferTable(restaurantId, fromTable,
toTable, userId)` in `src/lib/firestore.ts`, following the same
`writeBatch` pattern as `mergeTables`. Guard conditions (validated by the
caller before invoking, same division of responsibility as
`mergeTables`/`useTables.mergeTables` today):

- `fromTable.groupTableIds` must be null/absent — a merged table must be
  un-merged (or the whole group freed) before it can be transferred;
  transferring one table out of an active merge group is out of scope for
  this spec (real edge case, but the mockup doesn't call for it and it
  adds meaningful complexity — dropped, not stubbed).
- `toTable.status === 'free'` and `toTable.groupTableIds` is null/absent.
- `fromTable.currentOrderId` must be set (nothing to transfer otherwise —
  the UI only offers this action when a table has an order, so this is a
  defensive check, not a reachable UI state).

New `useTables()` return value `transferTable(fromTable, toTable)`,
mirroring `mergeTables`'s existing shape.

## Testing

No automated test suite in this repo — verify via `npm run dev`: opening
an occupied table's drawer and confirming the bill breakdown matches what
Orders/POS recorded (including VAT when configured), transferring an order
from table A to table B and confirming A becomes free while B shows the
same order/elapsed time, and confirming the area filter and KPI cards
reflect real counts that change as tables/orders change status.
