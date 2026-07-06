# Order Type, Reports Overhaul, and Excel Import/Export — Design

## Purpose

Five related staff-facing improvements, batched into one implementation pass:

1. Staff must explicitly choose **Dine-in** or **Takeout** before placing an order (today this is only implied by leaving a "Table" dropdown empty).
2. The "Revenue by Day" chart on the Reports page renders effectively empty/meaningless data (see Bug below) — fix it.
3. Reports gains a Day / Week / Month view toggle for the revenue chart.
4. Staff can export transactions for a chosen week or month to an `.xlsx` file.
5. Managers can bulk-import menu items from an `.xlsx` file.

## 1. Order Type (Dine-in / Takeout)

### Data model

Add to `Order` ([src/lib/types/order.ts](../../../src/lib/types/order.ts)):

```ts
export type OrderType = 'dine_in' | 'takeout';
```

```ts
export interface Order {
  // ...existing fields
  orderType: OrderType;
}
```

Historical orders written before this change won't have `orderType` in Firestore. Anywhere the app reads `order.orderType`, fall back to `order.orderType ?? (order.tableId ? 'dine_in' : 'takeout')` so old data displays correctly without a migration.

### Order creation flow

`src/components/orders/cart-drawer.tsx` currently has a single `<select>` labeled "Table (optional)" defaulting to empty (= takeout). Replace it with:

- Two toggle buttons at the top of the cart body: **"Ăn tại quán"** (Dine-in) and **"Mang về"** (Takeout). One is always active; **default is Takeout**, since that's the simpler no-table case and staff switch to Dine-in when a table is involved.
- When **Dine-in** is active: show the existing free-table `<select>`, now required (no "No table (takeout)" option). "Place Order" is disabled until a table is chosen.
- When **Takeout** is active: hide the table `<select>` entirely; `tableId` is `null`.
- `onSubmit` signature changes from `(tableId: string | null, notes: string) => Promise<void>` to `(orderType: OrderType, tableId: string | null, notes: string) => Promise<void>`.

`src/app/dashboard/orders/page.tsx`'s `handleSubmit` and `src/lib/hooks/use-orders.ts`'s `createNewOrder` both gain an `orderType: OrderType` parameter, threaded through to `src/lib/firestore.ts`'s `createOrder`, which stores it on the new order doc.

### Reports reflect order type

`src/components/reports/transaction-table.tsx` adds an "Order Type" column showing "Dine-in" or "Takeout" (using the fallback rule above for old data). This column flows into the Excel export (Section 4) as well, since the export reuses the same order records.

## 2. Fix "Revenue by Day"

### Bug

`src/lib/hooks/use-reports.ts:35-39` buckets **all** paid orders in history by `paidAt.getDay()` (i.e., by weekday name), not by calendar day. Multiple weeks of data collapse into the same 7 buckets, and if no orders have `paidAt` set yet, every bucket is 0 — the hand-rolled bar chart in `revenue-bar-chart.tsx` then renders every bar at ~0% height.

### Fix

Replace the weekday-bucketing logic with real calendar-day aggregation over the **last 7 calendar days including today** (rolling window, not a fixed Mon–Sun week): for each of the last 7 days, sum `totalAmount` of orders where `status === 'paid'` and `paidAt` falls on that calendar date. Label each bar with a short date (e.g. "T5 03/07") rather than a fixed weekday name, since the window now shifts daily.

## 3. Day / Week / Month toggle on Reports

`src/app/dashboard/reports/page.tsx` gains a 3-way toggle (Day / Week / Month) above the revenue chart, controlling a `range` state (`'day' | 'week' | 'month'`, default `'day'`). `useReports()` accepts `range` as a parameter and returns `revenueByPeriod: Array<{ label: string; amount: number }>` computed as:

- **Day:** last 7 calendar days (rolling), one bar per day (Section 2's fix).
- **Week:** last 8 calendar weeks (rolling, Monday-start weeks), one bar per week, labeled with the week's Monday date (e.g. "03/06").
- **Month:** last 6 calendar months (rolling), one bar per month, labeled "Thg M" (e.g. "Thg 7").

All three aggregate over `orders` already loaded by `useOrders()` (no new Firestore subscription) — this app's `orders` list already contains full order history, matching the existing pattern in `use-reports.ts`.

`RevenueBarChart` is renamed conceptually to render whatever `data: Array<{ label: string; amount: number }>` it's given — no component changes needed beyond the data source, since it's already generic over `{ label, amount }`.

## 4. Excel export by week or month

New section on the Reports page: a period-type selector (Week / Month) plus a native date picker (`<input type="week">` for Week, `<input type="month">` for Month) to choose *which* week or month, and an "Xuất Excel" button.

On click:
1. Filter `orders` to `status === 'paid'` and `paidAt` within the chosen week (Mon–Sun of the selected `input[type=week]` value) or month (the selected `input[type=month]` value).
2. Build rows: Date, Order ID (last 6 chars uppercased, matching existing display convention), Table/Order Type (table label if dine-in, "Takeout" otherwise), Payment Method, Amount — plus a final "Tổng cộng" row summing Amount.
3. Generate an `.xlsx` file client-side using the `xlsx` (SheetJS) package and trigger a browser download named e.g. `revenue-2026-W27.xlsx` or `revenue-2026-07.xlsx`.

This requires adding the `xlsx` npm package (no existing chart/Excel library in this repo). It runs entirely client-side — no new backend/API route.

## 5. Excel import for menu items

New "Import Excel" button on `src/app/dashboard/menu/page.tsx` (manager/admin only, same gate as the existing Add Dish button). Opens a native file picker restricted to `.xlsx`. On file selection:

1. Parse the workbook's first sheet with `xlsx` into rows, expecting header columns `name`, `category`, `price`, and optionally `description`, `available`.
2. Validate each row: `name` and `category` non-empty strings, `price` a positive number. Rows failing validation are skipped and counted as errors (not aborting the whole import).
3. For each valid row, call the existing `addMenu(name, category, price, description, undefined)` (image is never set via import — Excel has no practical way to carry an image asset; users add images afterward through the existing dish edit UI).
4. After processing, show a summary: "`X` món đã import, `Y` dòng lỗi (nêu số dòng)."

No new Firestore collection or schema change — this reuses `createMenuItem` exactly as the manual "Add Dish" form does, just looped over parsed rows.

## Out of scope

- Editing an order's type after creation (if staff picks wrong, they cancel/recreate — matches today's behavior for other order fields).
- Server-side Excel generation/parsing (everything is client-side, consistent with this app having no custom backend beyond Firestore + a couple of Vercel API routes for admin actions).
- Importing menu item images from Excel.
- Undo for a bad import — a manager can manually delete incorrectly-imported items via the existing menu delete action.
- Editing exported Excel data and re-importing it back into transactions (export is one-way, for record-keeping).
