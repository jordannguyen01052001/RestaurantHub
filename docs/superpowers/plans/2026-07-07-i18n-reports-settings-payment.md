# Language Toggle: Reports + Settings + Payment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate the Reports/Analytics page, the Settings page (bank-account form), and the payment flow (PaymentModal, CashPayment, QRCodeDisplay) into VIE/EN.

**Architecture:** Add `reports`, `settings`, `payment` namespaces to `dictionaries.ts`, reusing existing keys (`common.back`/`.save`/`.loading`, `nav.settings`/`.team`, `menu.saving`, `orders.recordPayment`) wherever the exact word/phrase already exists. Fifth of 6 plans implementing the language-toggle spec (Plans A, B, C, D are complete and merged).

**Tech Stack:** Next.js (App Router), TypeScript, React. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, manual reasoning.
- Do NOT add `as const` to the `vi` object in `dictionaries.ts`.
- `getOrderTypeLabel()` (`src/lib/order-type.ts`) is NOT modified — it's a plain utility function (not a component/hook) also used by `excel-export.ts` to generate Excel files, which are Vietnamese-only content by established convention (same reasoning as the Excel-import summary exclusion in an earlier plan). `transaction-table.tsx` instead calls the lower-level `getOrderType()` (already exported) and does its own `t()`-based translation for on-screen display, reusing the `orders.dineIn`/`orders.takeoutOption` keys from an earlier plan.
- Reuse existing dictionary keys across namespaces where the exact same word/phrase already exists (e.g. `nav.settings` for the Settings page title, `menu.saving` for "Saving...", `orders.recordPayment` for the PaymentModal header) rather than duplicating them.

---

### Task 1: Add `reports`, `settings`, `payment` namespaces

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `dictionaries.vi.reports`/`.settings`/`.payment` (and matching `en`) — consumed by Tasks 2-6.

- [ ] **Step 1: Add the three namespaces**

Add to `vi`:
```ts
  reports: {
    pageTitle: 'Phân tích & Báo cáo',
    pageSubtitle: 'Dữ liệu chuyên sâu giúp vận hành bếp hiệu quả hơn.',
    totalRevenueToday: 'Tổng doanh thu (Hôm nay)',
    averageOrder: 'Đơn hàng trung bình',
    activeOrders: 'Đơn hàng đang xử lý',
    today: 'Hôm nay',
    now: 'Hiện tại',
    rangeDay: 'Ngày',
    rangeWeek: 'Tuần',
    rangeMonth: 'Tháng',
    revenueByDay: 'Doanh thu theo Ngày',
    revenueByWeek: 'Doanh thu theo Tuần',
    revenueByMonth: 'Doanh thu theo Tháng',
    periodType: 'Loại kỳ',
    selectPeriod: 'Chọn kỳ',
    exportExcel: 'Xuất Excel',
    paymentMethods: 'Phương thức thanh toán',
    digital: 'Trực tuyến',
    qrOnline: 'QR / Trực tuyến',
    topSellers: 'Món bán chạy',
    noSalesToday: 'Chưa có doanh số hôm nay',
    unitsSold: 'Đã bán {{count}}',
    transactionHistory: 'Lịch sử giao dịch',
    idCol: 'ID',
    tableCol: 'Bàn',
    typeCol: 'Loại',
    methodCol: 'Phương thức',
    amountCol: 'Số tiền',
  },
  settings: {
    configTextPrefix: 'Các tùy chọn cấu hình nhà hàng sẽ ở đây. Muốn quản lý nhân viên? Vào',
    configTextSuffix: '.',
    bankAccountSection: 'Tài khoản nhận tiền',
    bank: 'Ngân hàng',
    selectBankPlaceholder: '-- Chọn ngân hàng --',
    accountNumber: 'Số tài khoản',
    accountHolderName: 'Tên chủ tài khoản',
    saved: 'Đã lưu.',
  },
  payment: {
    qrCodeOption: 'Mã QR',
    cashOption: 'Tiền mặt',
    amountDue: 'Số tiền cần thanh toán',
    amountReceived: 'Số tiền nhận (đ)',
    change: 'Tiền thối',
    confirmPayment: 'Xác nhận thanh toán',
    processing: 'Đang xử lý...',
    customerPaid: 'Khách đã thanh toán',
    notConfigured: 'Nhà hàng chưa cấu hình tài khoản nhận tiền.',
    goToSettings: 'Đi tới Cài đặt',
    amountToPay: 'Số tiền cần trả',
  },
```

Add to `en`:
```ts
  reports: {
    pageTitle: 'Analytics & Reporting',
    pageSubtitle: "Insightful data to drive your kitchen's efficiency.",
    totalRevenueToday: 'Total Revenue (Today)',
    averageOrder: 'Average Order',
    activeOrders: 'Active Orders',
    today: 'Today',
    now: 'Now',
    rangeDay: 'Day',
    rangeWeek: 'Week',
    rangeMonth: 'Month',
    revenueByDay: 'Revenue by Day',
    revenueByWeek: 'Revenue by Week',
    revenueByMonth: 'Revenue by Month',
    periodType: 'Period Type',
    selectPeriod: 'Select Period',
    exportExcel: 'Export Excel',
    paymentMethods: 'Payment Methods',
    digital: 'Digital',
    qrOnline: 'QR / Online',
    topSellers: 'Top Sellers',
    noSalesToday: 'No sales yet today',
    unitsSold: '{{count}} units sold',
    transactionHistory: 'Transaction History',
    idCol: 'ID',
    tableCol: 'Table',
    typeCol: 'Type',
    methodCol: 'Method',
    amountCol: 'Amount',
  },
  settings: {
    configTextPrefix: 'Restaurant configuration options will live here. Looking to manage staff? Head to',
    configTextSuffix: '.',
    bankAccountSection: 'Payment Account',
    bank: 'Bank',
    selectBankPlaceholder: '-- Select bank --',
    accountNumber: 'Account Number',
    accountHolderName: 'Account Holder Name',
    saved: 'Saved.',
  },
  payment: {
    qrCodeOption: 'QR Code',
    cashOption: 'Cash',
    amountDue: 'Amount Due',
    amountReceived: 'Amount Received (đ)',
    change: 'Change',
    confirmPayment: 'Confirm Payment',
    processing: 'Processing...',
    customerPaid: 'Customer Paid',
    notConfigured: 'Restaurant has not configured a payout account yet.',
    goToSettings: 'Go to Settings',
    amountToPay: 'Amount to pay',
  },
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add reports, settings, payment i18n namespaces"
```

---

### Task 2: Translate PaymentDonutChart and TransactionTable

**Files:**
- Modify: `src/components/reports/payment-donut-chart.tsx`
- Modify: `src/components/reports/transaction-table.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.reports`, `.payment` (Task 1), `getOrderType` from `@/lib/order-type` (existing).

- [ ] **Step 1: Update `PaymentDonutChart`**

In `src/components/reports/payment-donut-chart.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `PaymentDonutChart`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-default">{t('reports.paymentMethods')}</h3>
```

```tsx
          <p className="font-display-lg text-display-lg text-on-surface leading-none">{qrPct}%</p>
          <p className="text-xs text-text-muted">{t('reports.digital')}</p>
```

```tsx
            <span className="text-label-md font-label-md">{t('reports.qrOnline')}</span>
          </div>
          <span className="text-label-md font-bold">{qrPct}%</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-secondary"></div>
            <span className="text-label-md font-label-md">{t('payment.cashOption')}</span>
```

- [ ] **Step 2: Update `TransactionTable`**

In `src/components/reports/transaction-table.tsx`, replace the full contents:

```tsx
'use client';

import { Order } from '@/lib/types';
import { getOrderType } from '@/lib/order-type';
import { useLanguage } from '@/lib/hooks/use-language';

export function TransactionTable({ orders }: { orders: Order[] }) {
  const { t } = useLanguage();

  return (
    <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h3 className="font-headline-md text-headline-md text-on-surface">{t('reports.transactionHistory')}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.idCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.tableCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.typeCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.methodCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase text-right">{t('reports.amountCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-desktop py-4 font-label-md text-label-md">#{o.id.slice(-6).toUpperCase()}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.tableLabel || t('dashboard.takeout')}</td>
                <td className="px-gutter-desktop py-4 text-body-md">
                  {getOrderType(o) === 'dine_in' ? t('orders.dineIn') : t('orders.takeoutOption')}
                </td>
                <td className="px-gutter-desktop py-4 text-body-md">
                  {o.paymentMethod === 'qr_code' ? t('payment.qrCodeOption') : t('payment.cashOption')}
                </td>
                <td className="px-gutter-desktop py-4 font-bold text-right">{o.totalAmount.toLocaleString()}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

This replaces the `getOrderTypeLabel()` call (which returns a hardcoded-English string and is shared with the Excel-export utility) with the lower-level `getOrderType()` plus an on-screen `t()`-based translation, per the plan's Global Constraints.

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, visit `/dashboard/reports`, toggle EN/VIE. Confirm the Payment Methods donut chart's title/center label/legend, and the Transaction History table's headers + Type/Method columns, all switch language.

- [ ] **Step 5: Commit**

```bash
git add src/components/reports/payment-donut-chart.tsx src/components/reports/transaction-table.tsx
git commit -m "feat: translate PaymentDonutChart and TransactionTable"
```

---

### Task 3: Translate Reports page

**Files:**
- Modify: `src/app/dashboard/reports/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.reports` (Task 1).

- [ ] **Step 1: Update `ReportsPage`**

In `src/app/dashboard/reports/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Replace the module-level `RANGE_TITLES` and `RANGE_TABS` consts — these need `t()`, which only works inside the component, so they become computed values instead. Remove:

```tsx
const RANGE_TITLES: Record<ReportRange, string> = {
  day: 'Revenue by Day',
  week: 'Revenue by Week',
  month: 'Revenue by Month',
};

const RANGE_TABS: Array<{ value: ReportRange; label: string }> = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];
```

Inside `ReportsPage`, add (alongside the existing hooks):

```tsx
  const { t } = useLanguage();

  const RANGE_TITLES: Record<ReportRange, string> = {
    day: t('reports.revenueByDay'),
    week: t('reports.revenueByWeek'),
    month: t('reports.revenueByMonth'),
  };

  const RANGE_TABS: Array<{ value: ReportRange; label: string }> = [
    { value: 'day', label: t('reports.rangeDay') },
    { value: 'week', label: t('reports.rangeWeek') },
    { value: 'month', label: t('reports.rangeMonth') },
  ];
```

Replace the header:

```tsx
        <h1 className="font-headline-lg text-headline-lg text-on-surface">{t('reports.pageTitle')}</h1>
        <p className="text-body-md text-text-muted">{t('reports.pageSubtitle')}</p>
```

Replace the three `MetricBentoCard`s:

```tsx
        <MetricBentoCard
          label={t('reports.totalRevenueToday')}
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel={t('reports.today')}
          changeTone="positive"
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label={t('reports.averageOrder')}
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel={t('reports.today')}
          changeTone="neutral"
          barColor="bg-secondary"
          barWidthPct={50}
        />
        <MetricBentoCard
          label={t('reports.activeOrders')}
          value={String(stats.activeOrders)}
          changeLabel={t('reports.now')}
          changeTone="neutral"
          barColor="bg-tertiary"
          barWidthPct={65}
        />
```

Replace the export controls:

```tsx
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('reports.periodType')}</label>
          <select
            value={exportType}
            onChange={(e) => {
              setExportType(e.target.value as 'week' | 'month');
              setExportValue('');
            }}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          >
            <option value="week">{t('reports.rangeWeek')}</option>
            <option value="month">{t('reports.rangeMonth')}</option>
          </select>
        </div>
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('reports.selectPeriod')}</label>
          <input
            type={exportType}
            value={exportValue}
            onChange={(e) => setExportValue(e.target.value)}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          />
        </div>
        <button
          onClick={handleExport}
          disabled={!exportValue}
          className="px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          {t('reports.exportExcel')}
        </button>
```

Replace the Top Sellers panel:

```tsx
          <h3 className="font-headline-md text-headline-md text-on-surface mb-gutter-desktop">{t('reports.topSellers')}</h3>
          <div className="space-y-gutter-desktop">
            {stats.topItems.length === 0 ? (
              <p className="text-text-muted text-center py-4">{t('reports.noSalesToday')}</p>
            ) : (
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{t('reports.unitsSold', { count: item.count })}</p>
                  </div>
                  <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                </div>
              ))
            )}
          </div>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/reports`, toggle EN/VIE. Confirm the page title/subtitle, all three metric cards, the Day/Week/Month range tabs, the export period-type/select controls, and the Top Sellers panel all switch language. Confirm switching range tabs still correctly re-fetches/re-labels the revenue chart (unrelated to this task's changes, but a good regression check since `RANGE_TITLES`/`RANGE_TABS` moved from module scope into the component).

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/reports/page.tsx
git commit -m "feat: translate Reports page"
```

---

### Task 4: Translate Settings page

**Files:**
- Modify: `src/app/dashboard/settings/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.settings`, `.nav.settings`, `.nav.team`, `.common.loading`, `.common.save`, `.menu.saving` (Task 1 and earlier plans).

- [ ] **Step 1: Update `SettingsPage`**

In `src/app/dashboard/settings/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `SettingsPage`, add (alongside the existing hooks):

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
      <h1 className="font-headline-lg text-headline-lg">{t('nav.settings')}</h1>
      <p className="text-text-muted">
        {t('settings.configTextPrefix')}{' '}
        <a href="/dashboard/team" className="text-primary underline">{t('nav.team')}</a>{t('settings.configTextSuffix')}
      </p>

      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle max-w-md">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-4">{t('settings.bankAccountSection')}</h2>
        {loading ? (
          <p className="text-text-muted">{t('common.loading')}</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.bank')}</label>
              <select
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              >
                <option value="">{t('settings.selectBankPlaceholder')}</option>
                {VIETQR_BANKS.map((b) => (
                  <option key={b.bin} value={b.bin}>{b.shortName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.accountNumber')}</label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.accountHolderName')}</label>
              <input
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {saving ? t('menu.saving') : t('common.save')}
            </button>
            {saved && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
          </form>
        )}
      </div>
```

Note: the `AccessDenied message="Only admins can access settings."` line is LEFT UNCHANGED — same reasoning as the Menu/Inventory/Team `AccessDenied` exclusions in earlier plans (already flagged as a cross-cutting follow-up).

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/settings` as admin, toggle EN/VIE. Confirm the page title, the description sentence with its embedded "Team" link, the bank-account form (all labels, placeholder, Save button, "Saved." message) all switch language, and that saving still actually persists the bank account correctly (unrelated to this task, but a good regression check).

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/settings/page.tsx
git commit -m "feat: translate Settings page"
```

---

### Task 5: Translate PaymentModal and CashPayment

**Files:**
- Modify: `src/components/payment/payment-modal.tsx`
- Modify: `src/components/payment/cash-payment.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.payment`, `.orders.recordPayment`, `.common.back` (Task 1 and earlier plans).

- [ ] **Step 1: Update `PaymentModal`**

In `src/components/payment/payment-modal.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `PaymentModal`, add (alongside the existing state):

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
          <h2 className="font-headline-md text-headline-md">{t('orders.recordPayment')}</h2>
```

```tsx
                <p className="font-label-md text-label-md">{t('payment.qrCodeOption')}</p>
              </button>
              <button
                onClick={() => setMethod('cash')}
                className="p-6 border-2 border-border-subtle rounded-lg hover:border-secondary transition-colors"
              >
                <p className="text-2xl mb-2">💵</p>
                <p className="font-label-md text-label-md">{t('payment.cashOption')}</p>
```

```tsx
          {method === 'qr_code' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← {t('common.back')}</button>
              <QRCodeDisplay amount={amount} bankAccount={bankAccount} orderId={orderId} loading={loading} />
              <button
                onClick={() => confirm()}
                disabled={busy}
                className="tap-target w-full bg-status-ready text-white rounded-lg font-label-md text-label-md disabled:opacity-50"
              >
                {busy ? t('payment.processing') : t('payment.customerPaid')}
              </button>
            </div>
          )}

          {method === 'cash' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← {t('common.back')}</button>
              <CashPayment amount={amount} onConfirm={(changeAmount) => confirm(changeAmount)} />
            </div>
          )}
```

- [ ] **Step 2: Update `CashPayment`**

In `src/components/payment/cash-payment.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `CashPayment`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
        <p className="text-label-sm text-text-muted">{t('payment.amountDue')}</p>
```

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('payment.amountReceived')}</label>
```

```tsx
        <p className={`text-label-sm ${change >= 0 ? 'text-status-ready' : 'text-error'}`}>{t('payment.change')}</p>
```

```tsx
        {t('payment.confirmPayment')}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, open an order's payment flow, toggle EN/VIE. Confirm the modal header, both method buttons (QR Code/Cash), the back arrows, and (for cash) Amount Due/Amount Received/Change/Confirm Payment all switch language, and (for QR) the Processing/Customer Paid button text switches too.

- [ ] **Step 5: Commit**

```bash
git add src/components/payment/payment-modal.tsx src/components/payment/cash-payment.tsx
git commit -m "feat: translate PaymentModal and CashPayment"
```

---

### Task 6: Translate QRCodeDisplay

**Files:**
- Modify: `src/components/payment/qr-code-display.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.payment`, `.common.loading` (Task 1 and earlier plans).

- [ ] **Step 1: Update `QRCodeDisplay`**

In `src/components/payment/qr-code-display.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `QRCodeDisplay`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
  if (loading) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (!bankAccount) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">
          {t('payment.notConfigured')}
        </p>
        <a href="/dashboard/settings" className="text-primary underline font-label-md text-label-md">
          {t('payment.goToSettings')}
        </a>
      </div>
    );
  }
```

```tsx
        <p className="text-label-sm text-text-muted">{t('payment.amountToPay')}</p>
```

(The `addInfo` transfer-message string — `` `Thanh toan don ${orderId.slice(-6).toUpperCase()}` `` — and the `alt="Payment QR code"` attribute are LEFT UNCHANGED: `addInfo` is deliberately diacritic-free ASCII text embedded in the bank-transfer message per its original design rationale (bank apps mangle Vietnamese diacritics in transfer messages), not a UI-facing string to translate; `alt` text is accessibility metadata for the QR image, low-priority and not called out by the brief.)

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors — this is the last task of Plan E, whole repo should type-check cleanly.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, open the QR payment flow for an order (with and without a bank account configured), toggle EN/VIE. Confirm the loading state, the "not configured" fallback message + link, and the "Amount to pay" label all switch language, while the QR code image itself and its embedded transfer message are unaffected (expected — those are financial/technical content, not UI copy).

- [ ] **Step 4: Commit**

```bash
git add src/components/payment/qr-code-display.tsx
git commit -m "feat: translate QRCodeDisplay"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manual walkthrough: toggle to EN, visit Reports (check all metric cards, range tabs, export controls, donut chart, transaction table, top sellers), Settings (bank account form), and go through a full payment flow both via QR and Cash — confirm every string this plan claims to cover is in English, and that the QR transfer message and `AccessDenied` exclusions are unaffected by the toggle (expected, per scope).
