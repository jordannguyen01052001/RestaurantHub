# Menu (Thực đơn) Stitch Parity (Real Features, No SKU/BOM/Sync)

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

`/dashboard/menu` was only lightly restyled in the earlier redesign pass,
not rebuilt to match the richer Stitch mockup the user supplied locally at
`/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/qu_n_l_th_c_n_culinary_central/code.html`
(desktop) and the `..._mobile` variant. The user wants real, data-backed
parity here too, following the same "no fake numbers" rule already applied
to Dashboard, Orders/POS, and Tables.

Explicitly dropped for this spec (user's call, same reasoning as prior
pages' dropped features): fabricated SKU codes (`#MN01` — no such field
exists on `MenuItem`), "Định lượng nguyên liệu (BOM)" ingredient/recipe
costing (needs a whole recipe/ingredient-cost subsystem this repo doesn't
have — inventory tracking itself is explicitly a Phase-2 stub per the
existing `inventory.descriptionPrefix` copy), and the "Đồng bộ thực đơn lần
cuối: Vừa xong (10:45)" sync-timestamp chip (no sync subsystem exists —
Firestore's live subscription already keeps the list current, there's
nothing to "sync"). None of these get stubs — they're simply absent from
the rebuilt page.

The mockup is a category-tabbed list (table on desktop, cards on mobile) —
desktop and mobile differ only in the normal table→card reflow already
implemented via `MenuTable`/`MenuCardGrid`, not a structurally different
pattern (unlike Orders/POS's cart). No new components per breakpoint.

## Goal

Rebuild `/dashboard/menu` to match the mockup's structure where
data-backed: 4 real KPI cards, search, sort, a real (non-fabricated) price
filter, bulk-select with bulk enable/disable, and a bestseller badge on
list rows — while keeping the existing add/edit/delete/Excel-import flows
functionally unchanged (re-skin only).

## Reference

Ground truth: `code.html` (desktop) and `..._mobile/code.html` (mobile) at
the path above — read directly during implementation, don't copy their
static/fabricated numbers or thresholds.

## Schema additions

None. Every KPI, filter, and badge below is computed from fields that
already exist on `MenuItem` (`name`, `category`, `price`, `available`) and
`Order` (`items`, `status`) via the existing `useMenus()`/`useOrders()`
hooks.

## Page structure changes

### KPI cards (4, matching mockup's card count)

1. **Tổng số món** — `menus.length`.
2. **Đang phục vụ** — count of `menus.filter(m => m.available).length`,
   shown with a real percentage (`count / total * 100`, rounded) —
   matching the mockup's "42 (87.5%)" pattern with real numbers.
3. **Tạm hết món** — count of `menus.filter(m => !m.available).length`.
4. **Món bán chạy nhất** — the single top dish by quantity sold TODAY,
   computed the same way as the Dashboard's `BestsellersPanel` and the
   Orders/Tables pages' `getTopSellingDishIds` (today's non-cancelled
   orders, summed by `dishId`), showing the dish name and its real
   call-count today (matching the mockup's "182 lượt gọi hôm nay" pattern
   with a real number). If there are zero orders today, show a neutral
   placeholder (e.g. "—") rather than fabricating a dish/count — a
   genuine "no data yet" case, not fabrication.

### Bestseller badge

Reuse the exact same aggregation (today's orders, non-cancelled, summed by
quantity, top 3) already built for Orders/Tables via
`getTopSellingDishIds` — badge the top 3 dishes in both `MenuTable` rows
and `MenuCardGrid` cards, matching the pattern already shipped in
`MenuBrowseGrid` for the Orders page. Do not invent a new "popularity"
metric.

### Search

A search input filtering `menus` by name (case-insensitive substring
match), matching the pattern already used on the Orders page's dish
search. Client-side over the already-subscribed `menus` array.

### Sort

A sort dropdown with real, field-backed options: mới nhất (`createdAt`
descending — the existing default order from `subscribeToMenus`'s query,
verify), bán chạy nhất (by today's quantity sold, reusing the same
aggregation as the KPI/badge — dishes with zero sales today sort last, by
name as a stable tiebreaker), giá tăng dần, giá giảm dần. No sort option
that doesn't map to a real field.

### Price-range filter

A real filter with buckets computed from the ACTUAL price distribution of
the current menu — not the mockup's fixed "dưới 40k / 40-70k / trên 70k"
thresholds, which are fabricated and would misrepresent a menu whose
prices don't cluster there. Compute three buckets by splitting the
`[min(price), max(price)]` range of currently-available-and-unavailable
menu items into thirds (or a similarly simple real split — implementer's
choice of exact algorithm, documented in the report, as long as it's
derived from real data and not the mockup's hardcoded numbers). Label each
bucket with its real computed range (e.g. "Dưới X đ", "X - Y đ", "Trên Y
đ") rather than the mockup's specific numbers. If all menu items have the
same price (a degenerate case), skip rendering this filter entirely rather
than showing three empty/identical buckets.

### Bulk select + bulk enable/disable

Add row/card checkboxes (matching the mockup's desktop table checkboxes)
and a selection-mode toggle, similar in spirit to the Tables page's
merge-selection UI (a real, already-shipped pattern in this codebase) but
simpler — no merge semantics, just multi-select. When 1+ items are
selected, show a bulk action bar with "Bật còn hàng" / "Tắt còn hàng"
(enable/disable availability) buttons that call the existing
`updateMenu(id, { available })` for each selected item. This uses the
existing partial-update capability of `updateMenu` — no new Firestore
function needed.

### Dropped from the mockup (see Problem section)

No SKU column, no "Định lượng nguyên liệu (BOM)" action/icon, no sync
timestamp chip, no separate POS-vs-QR-menu toggle column (the mockup's
single availability toggle already maps to the existing `available`
boolean — relabel if needed to match the mockup's exact toggle copy, don't
fabricate a second channel).

### Unchanged (re-skin only)

Category filter tabs, the add/edit dish form (`DishForm`), Excel import,
per-row delete, per-dish edit page (`/dashboard/menu/{id}`) — all
functionally correct today, this plan only restyles their visual
treatment to match the mockup where it doesn't conflict with the dropped
items above.

## Testing

No automated test suite in this repo — verify via `npm run dev`: KPI
counts match the real menu list, the bestseller KPI/badges reflect actual
orders placed today, search/sort/price-filter narrow the list correctly
and compose together, bulk-select + bulk-toggle correctly updates
`available` on every selected item and the KPIs update live afterward.
