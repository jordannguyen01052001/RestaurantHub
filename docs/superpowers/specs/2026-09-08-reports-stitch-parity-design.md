# Reports (Báo cáo & Phân tích) Stitch Parity (Real Features, No Cost/Wallet/Turnover Data)

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

`/dashboard/reports` is already the most built-out page in this app — it has
a real `useReports(range)` hook, a revenue trend chart, a payment-method
donut, a top-sellers list, a transaction table, and a working Excel export —
but it was only lightly restyled in the earlier redesign pass, not rebuilt
to match the richer Stitch mockup the user supplied locally at
`/Users/nguyenthanhnhan/Downloads/stitch_restaurant_app_login_redesign/ph_n_t_ch_b_o_c_o_culinary_central/code.html`
(desktop) and the `..._mobile` variant. This is the last of the 5 pages in
this "no fake numbers" rebuild project (Dashboard, Orders/POS, Tables, and
Menu are already done).

Explicitly dropped for this spec (user's call, same reasoning as the other
4 pages' dropped features): "Lợi nhuận gộp ước tính" (gross profit — no
ingredient/food-cost data exists; inventory tracking is still a Phase-2
stub), a Momo/ZaloPay e-wallet payment channel (`PaymentMethod` only has
`'qr_code' | 'cash' | null` — no wallet value exists, would be fabricated),
"Tỷ lệ xoay vòng bàn" (table turnover rate — already dropped from the
Tables page for the same reasoning: no reliable per-table history), "Tốc
độ ra món TB" (average kitchen prep time — `Order` has no
ready/served timestamp, only `createdAt`/`paidAt`/`updatedAt`), a quarterly
AOV target chip (no config source for a target value), the "Cập nhật tự
động mỗi 15 phút" sync-interval label (false — Firestore already streams
live, there is no 15-minute polling to describe), holiday-specific date
highlighting (only "weekend" is a real, computable distinction — a holiday
calendar doesn't exist), and "Hiệu suất theo ca" (shift occupancy % — real
data exists to derive this from `RestaurantTable.occupiedSince`, but it
adds meaningful complexity for a metric of unclear value; the user's
explicit call was to drop it rather than build it). None of these get
stubs — they're simply absent from the rebuilt page.

## Goal

Rebuild `/dashboard/reports` to match the mockup's structure where
data-backed: real period-over-period comparison, a peak-hour breakdown, a
dine-in-vs-takeaway split, and top-5-dishes with real revenue-share
percentages — while keeping the existing chart/table/export components
structurally the same (this repo's hand-built CSS-bar + inline-SVG-donut
charts, no new charting dependency needed — nothing in `package.json` has
one, and nothing in the mockup requires one).

## A necessary fix uncovered during design: KPI cards ignore the range tabs

Today, `useReports(range)`'s `totalRevenue`/`averageOrder`/`activeOrders`/
`topItems` are ALWAYS computed for "today" regardless of the `range` state
— only the trend chart (`revenueByPeriod`) actually varies with the
Ngày/Tuần/Tháng tabs. The mockup's date-range tabs conceptually scope the
*entire* page. Since the new period-over-period comparison feature below
requires "the current selected period" to be a real, well-defined window
in the first place, this plan fixes the KPIs to be genuinely range-aware
(today / this-week-to-date / this-month-to-date) as necessary supporting
work — not a separate feature, but infrastructure the approved comparison
feature depends on.

This also fixes a latent data-source inconsistency: `topItems` currently
iterates ALL of today's orders (via the live, `limit(100)`-capped
`useOrders()` subscription) by `createdAt`, regardless of order status —
so a still-pending or cancelled order's items count toward "top sellers."
The rebuilt version sources every range-aware KPI (revenue, AOV, top
items, payment breakdown, the new peak-hour/dine-in-takeaway splits) from
`usePaidOrders()` (a `limit(5000)`, `paidAt`-ordered subscription — already
used by `revenueByPeriod` today) filtered to `status === 'paid'` orders
whose `paidAt` falls in the selected window. Only `activeOrders` (a count
of in-progress orders) keeps reading from the live, unpaid-inclusive
`useOrders()` subscription, since that's what "active" means.

## Period-over-period comparison (new)

For each KPI card, compute a comparison against the immediately preceding
FULL period of the same range type (day → yesterday, in full; week → last
full calendar week; month → last full calendar month) — not an
elapsed-time-matched partial period. This is a deliberate simplification:
comparing "today so far" against "yesterday, in full" isn't a perfectly
fair apples-to-apples comparison, but it's a real, honestly-computed,
widely-used pattern in simple business dashboards, and avoids the
complexity of prorating a partial current period against a matching
partial slice of the previous one. Show the delta as a real percentage
(`(current - previous) / previous * 100`, guarded against
divide-by-zero when the previous period had no revenue — show no
percentage, not `Infinity`/`NaN`, in that case) with a positive/negative
tone, reusing `MetricBentoCard`'s existing `changeLabel`/`changeTone`
slots (replacing today's hardcoded "Hôm nay"/"Hiện tại" labels with real
computed deltas).

## Peak-hour breakdown (new)

Bucket the current period's paid orders by hour-of-day (`paidAt.getHours()`
or `createdAt.getHours()` — implementer's choice, document which, `paidAt`
is more consistent with the rest of this rebuilt page's revenue-attribution
logic) into the mockup's 4 windows (early/lunch/afternoon/dinner — exact
hour boundaries are the implementer's reasonable choice, e.g. 6-10 / 10-14
/ 14-18 / 18-23, documented in the report) and show each bucket's real
order count and % share of the period's total order count. A small new
component, following this page's existing hand-built-chart convention (no
new dependency).

## Dine-in vs. takeaway split (new)

Using the already-existing `getOrderType()` utility
(`@/lib/order-type.ts`), split the current period's paid orders into
dine-in vs. takeaway, showing real counts and revenue % share of each — a
small stat block, not a full new chart type; can reuse the existing donut
pattern (`PaymentDonutChart`'s SVG-arc approach) or a simpler two-bar
comparison, implementer's choice.

## Top-5-dishes with real revenue % share (extends existing `topItems`)

`topItems` already returns `{ name, count, revenue }` for the top 5 dishes
by quantity in the current period. Add a `pctOfRevenue` field
(`item.revenue / totalRevenue * 100`, rounded) to each entry and render it
next to the existing revenue figure in the topSellers list — matching the
mockup's "% of total" column. When `totalRevenue` is `0` (no sales in the
period), show no percentage rather than dividing by zero.

## Unchanged (re-skin only, if anything)

`RevenueBarChart`, `PaymentDonutChart`, `TransactionTable`, the Excel
export flow, and the range-tab/export-form UI shell are all functionally
correct today and stay as-is — this plan only adds the new
comparison/peak-hour/dine-in-takeaway features and the `topItems`
percentage, on top of the existing structure, not a visual overhaul of
already-working pieces.

## Testing

No automated test suite in this repo — verify via `npm run dev`: switching
between Ngày/Tuần/Tháng tabs now visibly changes the KPI card values (not
just the trend chart), the period-over-period delta is a real,
consistently-signed percentage that makes sense against manually-checked
order data, the peak-hour buckets sum to the period's total order count,
the dine-in/takeaway split sums to 100% (or is empty when there are no
orders), and the top-5 list's percentages sum to ≤100% of `totalRevenue`
(less than 100% is expected/correct when there are more than 5 dishes
sold).
