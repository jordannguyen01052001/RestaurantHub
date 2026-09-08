# Orders/POS Stitch Parity (Real Features, No KDS/Promo Engine)

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

Like the Dashboard before this spec, `/dashboard/orders` was only restyled
(colors/spacing) in the earlier redesign pass, not rebuilt to match the
richer Stitch mockup the user supplied locally at
`/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/n_h_ng_pos_culinary_central/code.html`
(desktop) and the `..._mobile` variant. The user wants real, data-backed
parity for this page too, following the same "no fake numbers" rule
established for the Dashboard.

Explicitly dropped for this spec (user's call, same reasoning as the
Dashboard's dropped shift/kitchen-alert features): "Gửi Bếp (KDS)" (a
kitchen display system integration), a friendly sequential order number
like "#ORD-2891" (needs a counter/sequence subsystem this repo doesn't
have), curated dish tags "Bếp khuyên dùng"/"Yêu thích"/"Dành cho N người"
(need a manually-curated tagging field + menu-editor UI — a separate menu
management feature, not a POS feature), and the "Khuyến mãi giờ vàng -10%"
time-window discount engine (a real promo-rules subsystem, sizable enough
to be its own future spec). None of these get stubs — they're simply
absent from the rebuilt page.

## Goal

Rebuild `/dashboard/orders` to match the mockup's structure where
data-backed, reusing `useMenus`, `useTables`, `useCart`, `useOrders`, and
adding only the minimal schema needed (a tax-rate setting, per-item notes
captured at add-to-cart time, and optional dish subtotal/tax fields on
`Order`).

## Reference

Ground truth: `code.html` (desktop) and `..._mobile/code.html` (mobile) at
the path above — read directly during implementation, don't copy their
static/fabricated numbers or their vanilla-JS cart logic (this app's cart
state is already real, via `useCart`/`CartDrawer`).

## Schema additions (minimal)

1. `Restaurant.settings.vatRatePercent?: number` — optional, e.g. `8` for
   8%. Add to `Restaurant` type and a new field on the Settings page's
   existing card-grouped form (alongside operating hours, added by the
   Dashboard plan). If unset, no VAT line is shown anywhere and totals are
   tax-exclusive (today's existing behavior) — no fake default rate.
2. `Order.subtotal?: number` and `Order.taxAmount?: number` — optional,
   informational breakdown of `totalAmount` (which remains the actual
   grand total charged — do NOT change what `totalAmount` means, since
   Reports/Dashboard revenue calculations already sum it everywhere).
   When VAT is configured, `subtotal + taxAmount === totalAmount`
   (rounding aside). When unset, these two fields are simply absent (an
   order placed before this feature, or with no VAT configured).
3. Per-item notes: `OrderItem.notes` already exists in the type but is
   never populated by the current cart UI (only a single order-level notes
   textarea exists). No schema change needed — this is a UI gap, not a
   data gap: capture a per-item note at add-to-cart time and store it on
   that `OrderItem`.

## Page structure changes

### Menu browsing grid (`MenuBrowseGrid` / `dashboard/orders/page.tsx`)

- **Category filter chips get real counts**: `CategoryTabs` currently
  renders bare category names ("All", "Món nước", ...). Extend it to show
  `(N)` per category, computed from `menus` — reuse the existing component,
  add a `counts: Record<string, number>` prop (or compute inline in the
  parent and pass pre-labeled category strings — implementer's choice,
  whichever keeps `CategoryTabs` simplest) rather than duplicating the
  counting logic.
- **"Bán chạy" (bestseller) badge**: reuse the exact aggregation approach
  already built for the Dashboard's `BestsellersPanel` (`src/components/dashboard/bestsellers-panel.tsx`)
  — top dishes by quantity sold today, computed from real orders — to badge
  the top 1-3 dishes in the browse grid. Do not invent a new "popularity"
  metric; reuse the same today's-orders aggregation, scoped as tightly as
  makes sense for this page (e.g. today's top 3 by quantity get the badge,
  everyone else gets none — no fabricated "bếp khuyên dùng"/"yêu thích"
  tags, those are dropped per the Problem section above).
- **Per-item note at add-to-cart**: when a user clicks "Thêm" on a dish,
  instead of adding directly, prompt for an optional note (a small inline
  input or lightweight modal — implementer's choice of UI pattern,
  consistent with this app's existing lightweight-modal patterns like
  `CartDrawer` itself) before calling `cart.addItem`. Store it as
  `OrderItem.notes`. If the user adds the same dish again, either merge
  quantity (losing the second note) or keep as a separate line — given
  `useCart.addItem` currently merges by `dishId`, and notes could
  legitimately differ per addition, change `useCart` to key by
  `dishId + notes` instead of `dishId` alone, so two additions of the same
  dish with different notes become two distinct cart lines (matching a
  real POS's behavior — "2x Phở, no notes" and "1x Phở, extra chili" are
  different kitchen instructions, not one merged line that loses one of
  the two notes).
- Keyboard shortcut: pressing `/` (when no input is focused) focuses the
  existing dish search input — small, real, low-risk addition matching the
  mockup.

### Cart (`CartDrawer`)

- Header gains real order-context info matching the mockup's cart header:
  table label + section (from `RestaurantTable.section`, when dine-in and
  a table is selected), guest count (already captured, Dashboard plan),
  and "Tạo lúc: HH:mm" — but note this is BEFORE the order is created
  (this is the cart-building UI, not an existing order), so "Tạo lúc" only
  makes sense once submitted; for the pre-submit cart, show nothing here —
  do not fabricate a creation time before the order exists. This mockup
  element genuinely doesn't apply until Task/spec work extends the
  *existing order edit* flow (`/dashboard/orders/{id}/edit`), which is out
  of scope here — this spec covers the *new order* cart only.
- Per-item rows gain: the note captured above (shown as a small tag under
  the item, matching the mockup's "Ghi chú" pill), and the existing
  quantity stepper (already present) restyled to match the mockup's
  rounded stepper pattern.
- Bill breakdown: subtotal (existing `total` from `useCart`, relabeled),
  VAT line (only rendered when `restaurant.settings.vatRatePercent` is
  set: `subtotal * vatRatePercent / 100`), grand total (`subtotal + tax`).
  When VAT is unset, the bill shows just the total as it does today — no
  "0% VAT" line cluttering the UI for restaurants that haven't configured
  it.
- On submit, thread `subtotal`/`taxAmount` through to `createOrder` (both
  optional — omitted when VAT is unset), and `totalAmount` becomes the
  post-tax grand total (previously `cart.total`, the pre-tax subtotal) —
  **this changes what gets charged/recorded when VAT is configured**, so
  implementers must update the call site in `dashboard/orders/page.tsx`'s
  `handleSubmit` accordingly, and this is a real behavior change to flag
  clearly, not a cosmetic one.
- Drop the "Gửi Bếp (KDS)" button entirely. Keep an "In tạm tính" (print)
  button, but — same honest-action lesson from the Dashboard's live-orders
  panel — it should print a real, current-cart bill preview (e.g.
  `window.print()` scoped to a printable summary within the drawer via a
  print-specific CSS class, OR simply removed if a scoped print isn't
  worth the complexity here — implementer's call, documented in the
  report) rather than doing nothing or printing the whole app chrome.
- "Thanh toán ngay" / place-order button keeps its current real submit
  behavior (already correct) — just visually aligned to the mockup's
  primary-button treatment, no `F4` keyboard shortcut required (cosmetic
  nice-to-have, skip unless trivial).

## Testing

No automated test suite in this repo — verify via `npm run dev`, creating
a real dine-in order with per-item notes and (if VAT is configured in
Settings) confirming the subtotal/tax/total breakdown is arithmetically
correct and that `totalAmount` recorded on the created order matches the
post-tax grand total. Confirm orders created before this change (or with
VAT unset) still display/behave correctly with `subtotal`/`taxAmount`
absent.
