# Dashboard Stitch Parity (Real Features, No Shift/Kitchen-Alert)

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

The prior UI redesign pass (see `2026-09-08-stitch-ui-redesign-design.md`) only
restyled the Dashboard's existing markup — it did not add the richer
information/interactions shown in the actual Stitch mockup the user later
supplied locally at
`/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/b_ng_i_u_khi_n_culinary_central/code.html`
(desktop) and the `..._mobile` variant. Side-by-side, the shipped Dashboard
is visibly thinner: no revenue trend vs. yesterday, no order
completion breakdown, no AOV, no per-table guest count, no hourly chart, no
bestsellers section. The user wants these built as **real, data-backed
features** — not static/fake UI — for the Dashboard first, as the template
for the remaining pages (Orders/POS, Tables, Menu, Reports) in later specs.

Explicitly out of scope for this spec (user's call): shift open/close
management ("Kết ca / Báo cáo" in the mockup) and a kitchen-alert/"Nhắc bếp"
system. Both are dropped entirely, not simplified — no stub state, no UI
for them beyond what's noted below.

## Goal

Rebuild `/dashboard` to match the mockup's structure and information density,
backed by real Firestore data, reusing the existing `useOrders`, `useTables`,
`usePaidOrders`, `useRestaurantSettings` hooks and adding only the minimal
schema needed.

## Reference

Ground truth: the local `code.html` files (not the Stitch MCP — those
timed out repeatedly and are no longer the source of truth). Read them
directly during implementation; do not copy them verbatim (they're static
mockups with fabricated numbers) — extract structure/classes/copy and wire
real data in.

## Schema additions (minimal)

1. `Order.guestCount?: number` — optional, captured at order creation. The
   mockup's live-order cards show "3 khách" per table; nothing today
   captures this. Add the field to the `Order` type
   (`src/lib/types/order.ts`) and to `createOrder` in `src/lib/firestore.ts`.
   The quick-order/cart creation flow (`src/app/dashboard/orders/page.tsx` /
   `CartDrawer`) needs one new number input (default empty/undefined —
   don't force it, existing orders won't have it and the UI must handle
   `undefined` gracefully, e.g. hide the "• N khách" segment when absent).
2. `Restaurant.settings.openTime?: string` / `closeTime?: string` (`"HH:mm"`)
   — powers the header's "Mở cửa (08:00 - 23:00)" badge. Add to the
   `Restaurant` type (`src/lib/types/restaurant.ts`) and to the Settings
   page's already-existing card-grouped form (`src/app/dashboard/settings/page.tsx`,
   touched by the prior plan's Task 12) as two time inputs alongside the
   existing bank-account fields. If unset, the Dashboard header hides the
   open/closed badge and hours text entirely (no fake default hours).

No other schema changes. Everything else below is computed from existing
`Order`/`RestaurantTable` data.

## Page structure (desktop; mobile follows the `..._mobile` code.html's
single-column stacking of the same sections — no new mobile-only content)

### Header (already exists in `Topbar`, extend it)

- Keep existing title/search-toggle/language/notifications/avatar-menu from
  the prior plan's Task 5. Add, only on `/dashboard`: the restaurant name +
  open/closed badge + hours (from the new settings fields, hidden if unset).
- Search: a real but simple implementation — a controlled text input that
  client-side filters `tables` (by `label`/`section`) and `menus` (by name)
  already loaded via `useTables`/`useMenus`, shown as a small dropdown of
  matches with links to the relevant table/dish. No `Ctrl+K` shortcut, no
  fuzzy search, no order/invoice search (that needs a dedicated index this
  spec doesn't scope) — the mockup's placeholder copy should be corrected to
  reflect this ("Tìm bàn, món ăn...", dropping "hóa đơn").
- "Tạo đơn nhanh" button: `Link` to `/dashboard/orders` (existing POS page).
  No new modal.

### Greeting banner

- Replace the mockup's fabricated "Ca sáng: 08:00–16:00" with a real,
  time-of-day-derived greeting: "Chào buổi sáng/chiều/tối, {role label}!"
  (buổi sáng <12:00, buổi chiều 12:00–18:00, buổi tối after) — no shift
  tracking.
- Sub-line: real occupancy sentence, e.g. "{occupiedCount} / {totalCount}
  bàn đang có khách." — drop the "Không có yêu cầu chờ xử lý quá 15 phút"
  claim (no data backs it) unless a later spec adds SLA tracking.
- Right side: ONE button, "Xem báo cáo", linking to `/dashboard/reports`.
  Do NOT build "Kết ca" — drop the second button and the shift concept
  entirely, per the user's explicit instruction.

### KPI row (4 cards, reuse `MetricCard`'s existing styling from the prior
plan's Task 6 — do not rebuild the card shell)

1. **Doanh thu hôm nay**: `sum(paidOrders today)`. Trend line: `%` vs.
   yesterday's total (`(today - yesterday) / yesterday * 100`, guard
   divide-by-zero → hide the trend line if yesterday's total is 0).
2. **Tổng đơn gọi**: `count(orders created today)`, with a two-part
   sub-line: `count(status === 'paid')` "hoàn tất" vs.
   `count(status in ['pending','preparing','ready'])` "đang chạy" — both
   from today's orders (do not count `cancelled`).
3. **Bàn hoạt động**: `occupiedCount / totalCount` (already available),
   with the same fill-percentage bar the mockup shows
   (`occupiedCount / totalCount * 100`, rounded).
4. **TB / Bàn (AOV)**: `todayRevenue / count(paidOrders today)` (guard zero
   orders → show `0₫`, no trend line). Trend line: `%` vs. yesterday's AOV
   computed the same way. Do NOT invent a "mục tiêu" (target) — the
   mockup's static "300,000₫" goal has no real backing; drop that sub-line
   entirely rather than fabricate a number.

### Live orders panel (left column)

- Reuse `LiveOrdersPanel`'s data source (`useOrders`, filtered to
  non-`paid`/non-`cancelled` status), rebuild its card markup to match the
  mockup: table number badge (colored by status — reuse the exact status
  tint pattern already established in `table-grid.tsx`/`inventory/page.tsx`:
  ready→secondary/green tones, preparing→tertiary/ochre tones, pending→
  primary tones), table label + section (from `RestaurantTable.section`,
  fall back to just the label if unset), time-since-created ("X phút
  trước"), guest count if present (`• N khách`, omit segment if absent),
  item summary line (join item names with quantities), price.
- Action buttons per card, using ONLY existing real actions (no "Nhắc bếp"):
  "In bếp" (existing print action, if one exists — check
  `order-detail-page-client.tsx`/order components for an existing print
  handler before adding a new one), "Xem đơn" (`Link` to
  `/dashboard/orders/{id}`), "Thanh toán" (existing payment flow, only
  shown when status is `ready`), "Thêm món" (`Link` to
  `/dashboard/orders/{id}/edit`, only shown when status is not `ready`).
- Footer link "Xem toàn bộ sơ đồ N bàn" → `Link` to `/dashboard/tables`,
  with the real `totalCount`.

### Hourly revenue chart (right column)

- Real data: bucket today's paid orders' `totalAmount` by the hour of
  `paidAt`, from `00:00` through the current hour only — no forecast
  points, no "(dự báo)" labels. If there's no revenue yet today, render an
  empty/flat state rather than fabricating a curve.
- Keep the mockup's SVG area+line visual style (gradient fill, stroke,
  gridlines) but drive the path from the real hourly buckets — this can
  reuse or extend the existing `SalesTrendChart` component rather than
  building a new SVG from scratch; read `src/components/dashboard/sales-trend-chart.tsx`
  first and adapt it, don't duplicate.
- Peak-hour badge: compute the single real peak hour + its total from the
  same bucketed data (`🔥 {peak hour range}: {total}`). Drop the second
  "tối (dự báo)" badge entirely — no forecasting in this spec.
- Drop the bottom "Năng suất ca sáng... Đạt chỉ tiêu" strip — it's
  shift-derived, out of scope per the user's instruction.

### Bestsellers section

- Aggregate `OrderItem`s across today's non-cancelled orders by `dishId`,
  sum `quantity` and `totalPrice`, sort descending by quantity, take top 4
  (or fewer if fewer distinct dishes were ordered today — do not pad with
  fake entries).
- Card: dish image (from the matching `useMenus` item, fall back to a
  neutral placeholder if the menu item has no image or was deleted since),
  rank badge, price (current menu price, not the summed total), name,
  "Đã bán: N {unit}" (use a generic "phần" unit — the mockup's per-dish
  units like "tô"/"ly"/"đĩa" aren't data-backed), "Doanh thu: {total}".
  Drop the mockup's "Phục vụ tại chỗ / Sẵn sàng" footer line — it's not
  backed by real per-dish availability-during-the-day data.
- "Quản lý thực đơn" link → `Link` to `/dashboard/menu` (already exists).

## Testing

No automated test suite in this repo — verify via `npm run dev`, comparing
against both `code.html` mockups (desktop and mobile) open in a browser
side by side, using real seeded order/table data to populate the KPIs,
live orders, chart, and bestsellers. Confirm the guest-count and
open/closed-hours fields degrade gracefully to hidden/omitted when unset
(since existing orders/restaurants won't have them until someone fills
them in).
