# Language Toggle: Orders + Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate the order-taking flow (Orders list, cart, order detail) and Menu management (list, add/edit dish) into VIE/EN. Also closes a gap noted during Plan B's final review: `LiveOrdersPanel`'s raw `order.status` text and `OrderStatusBadge`'s status labels were untranslated.

**Architecture:** Add `status` (shared order-status labels, consumed by multiple screens), `orders`, and `menu` namespaces to `dictionaries.ts`, plus one `common.back` key (the "Back" button appears in two unrelated places: order detail and the dish form). Third of 6 plans implementing the language-toggle spec (Plans A and B are complete and merged).

**Tech Stack:** Next.js (App Router), TypeScript, React. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, manual reasoning.
- Do NOT add `as const` to the `vi` object in `dictionaries.ts`.
- Dish category names (`CATEGORIES` in `dish-form.tsx`: `'Rice Dishes'`, `'Noodle Dishes'`, etc.) are **not** translated — they're business data stored verbatim in Firestore (`MenuItem.category`) and displayed as-is everywhere else in the app (menu table, menu cards, category tabs, order-taking filter), including for restaurant-entered categories that aren't in this preset list. Translating only these 6 preset dropdown options while every other screen shows raw category text would be inconsistent. Treat this the same as the VietQR bank name list from an earlier plan: a proper-noun/business-data list, not UI chrome.
- Currency/number formatting unchanged regardless of language.
- Native `confirm()` dialog text (browser-native, not custom UI) still gets translated via `t()` — it's a string argument, not a rendering concern.

---

### Task 1: Add `status`, `orders`, `menu` namespaces + `common.back`

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `dictionaries.vi.status`/`.orders`/`.menu`, `.common.back` (and matching `en`) — consumed by Tasks 2-8.

- [ ] **Step 1: Add `common.back`**

In `src/lib/i18n/dictionaries.ts`, add `back` to the EXISTING `common` key in both `vi` and `en` (do not create a new `common` block — add to the one that's already there):

`vi.common` becomes:
```ts
  common: {
    loading: 'Đang tải...',
    back: 'Quay lại',
  },
```

`en.common` becomes:
```ts
  common: {
    loading: 'Loading...',
    back: 'Back',
  },
```

- [ ] **Step 2: Add the three new namespaces**

Add to `vi` (alongside `common`, `auth`, `nav`, `dashboard`):

```ts
  status: {
    pending: 'CHỜ XỬ LÝ',
    preparing: 'ĐANG CHUẨN BỊ',
    ready: 'SẴN SÀNG',
    paid: 'ĐÃ THANH TOÁN',
    cancelled: 'ĐÃ HỦY',
  },
  orders: {
    title: 'Đơn hàng',
    newOrder: 'Đơn mới',
    activeCount: 'Đang xử lý ({{count}})',
    noDishesInCategory: 'Không có món nào trong danh mục này',
    add: 'Thêm',
    noActiveOrders: 'Không có đơn hàng đang xử lý',
    itemsCount: '{{count}} món',
    loadingMenu: 'Đang tải thực đơn...',
    failedToLoadData: 'Không thể tải dữ liệu: {{error}}',
    yourOrder: 'Đơn của bạn',
    dineIn: 'Ăn tại quán',
    takeoutOption: 'Mang về',
    chooseTable: 'Chọn bàn',
    selectTablePlaceholder: '-- Chọn bàn --',
    notes: 'Ghi chú',
    total: 'Tổng cộng',
    placingOrder: 'Đang đặt đơn...',
    placeOrder: 'Đặt đơn',
    each: 'mỗi món',
    viewCart: 'Xem giỏ hàng',
    itemsSelected: '{{count}} món đã chọn',
    takeoutOrder: 'Đơn mang về',
    confirm: 'Xác nhận',
    markAsReady: 'Đánh dấu sẵn sàng',
    recordPayment: 'Ghi nhận thanh toán',
    orderNotFound: 'Không tìm thấy đơn hàng',
    loadingOrder: 'Đang tải đơn hàng...',
  },
  menu: {
    title: 'Quản lý thực đơn',
    subtitle: 'Cấu hình và cập nhật thực đơn điện tử của nhà hàng.',
    importExcel: 'Nhập Excel',
    importing: 'Đang import...',
    addNewDish: 'Thêm món mới',
    allItems: 'Tất cả món',
    failedToLoadMenu: 'Không thể tải thực đơn: {{error}}',
    permissionHint: 'Đây thường là do vấn đề quyền truy cập Firestore — kiểm tra tài khoản của bạn đã có đúng custom claims (restaurantId/role), và bạn đã đăng nhập lại sau khi được cấp quyền.',
    dishName: 'Tên món *',
    category: 'Danh mục *',
    selectCategory: 'Chọn danh mục...',
    price: 'Giá (đ) *',
    description: 'Mô tả',
    image: 'Hình ảnh',
    imageUrlPlaceholder: 'Dán URL hình ảnh, hoặc tải lên tệp →',
    upload: 'Tải lên',
    uploading: 'Đang tải lên...',
    fillRequiredFields: 'Vui lòng điền đầy đủ các trường bắt buộc',
    uploadFailed: 'Tải lên thất bại',
    saving: 'Đang lưu...',
    updateDish: 'Cập nhật món',
    addDish: 'Thêm món',
    itemDetailsCol: 'Chi tiết món',
    categoryCol: 'Danh mục',
    priceCol: 'Giá',
    statusCol: 'Trạng thái',
    actionsCol: 'Hành động',
    deleteConfirm: 'Xóa "{{name}}"? Không thể hoàn tác.',
    deleteAriaLabel: 'Xóa {{name}}',
    editDish: 'Sửa món',
    dishNotFound: 'Không tìm thấy món ăn',
  },
```

Add to `en`:

```ts
  status: {
    pending: 'PENDING',
    preparing: 'PREPARING',
    ready: 'READY',
    paid: 'PAID',
    cancelled: 'CANCELLED',
  },
  orders: {
    title: 'Orders',
    newOrder: 'New Order',
    activeCount: 'Active ({{count}})',
    noDishesInCategory: 'No dishes in this category',
    add: 'Add',
    noActiveOrders: 'No active orders',
    itemsCount: '{{count}} items',
    loadingMenu: 'Loading menu...',
    failedToLoadData: 'Failed to load data: {{error}}',
    yourOrder: 'Your Order',
    dineIn: 'Dine-in',
    takeoutOption: 'Takeout',
    chooseTable: 'Select table',
    selectTablePlaceholder: '-- Select table --',
    notes: 'Notes',
    total: 'Total',
    placingOrder: 'Placing order...',
    placeOrder: 'Place Order',
    each: 'each',
    viewCart: 'View Cart',
    itemsSelected: '{{count}} Item(s) Selected',
    takeoutOrder: 'Takeout Order',
    confirm: 'Confirm',
    markAsReady: 'Mark as ready',
    recordPayment: 'Record Payment',
    orderNotFound: 'Order not found',
    loadingOrder: 'Loading order...',
  },
  menu: {
    title: 'Menu Management',
    subtitle: "Configure and update your restaurant's digital menu items.",
    importExcel: 'Import Excel',
    importing: 'Importing...',
    addNewDish: 'Add New Dish',
    allItems: 'All Items',
    failedToLoadMenu: 'Failed to load menu: {{error}}',
    permissionHint: 'This is usually a Firestore permissions issue — check that your account has the correct custom claims (restaurantId/role) set, and that you signed in fresh after they were set.',
    dishName: 'Dish Name *',
    category: 'Category *',
    selectCategory: 'Select category...',
    price: 'Price (đ) *',
    description: 'Description',
    image: 'Image',
    imageUrlPlaceholder: 'Paste an image URL, or upload a file →',
    upload: 'Upload',
    uploading: 'Uploading...',
    fillRequiredFields: 'Please fill in all required fields',
    uploadFailed: 'Upload failed',
    saving: 'Saving...',
    updateDish: 'Update Dish',
    addDish: 'Add Dish',
    itemDetailsCol: 'Item Details',
    categoryCol: 'Category',
    priceCol: 'Price',
    statusCol: 'Status',
    actionsCol: 'Actions',
    deleteConfirm: 'Delete "{{name}}"? This cannot be undone.',
    deleteAriaLabel: 'Delete {{name}}',
    editDish: 'Edit Dish',
    dishNotFound: 'Dish not found',
  },
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add status, orders, menu i18n namespaces and common.back"
```

---

### Task 2: Translate `OrderStatusBadge` and fix `LiveOrdersPanel`'s raw status text

**Files:**
- Modify: `src/components/orders/order-status-badge.tsx`
- Modify: `src/components/dashboard/live-orders-panel.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.status` (Task 1).

- [ ] **Step 1: Rewrite `OrderStatusBadge`**

Replace the full contents of `src/components/orders/order-status-badge.tsx`:

```tsx
'use client';

import { OrderStatus } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-status-pending/20 text-status-pending',
  preparing: 'bg-status-preparing/20 text-status-preparing',
  ready: 'bg-status-ready/20 text-status-ready',
  paid: 'bg-status-paid/20 text-status-paid',
  cancelled: 'bg-error-container text-error',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useLanguage();
  return (
    <span className={`px-2 py-0.5 rounded font-label-sm text-label-sm ${STYLES[status]}`}>
      {t(`status.${status}`)}
    </span>
  );
}
```

This file previously had a `'use client'`-free module (no hooks), and a `LABELS` record — both are now unnecessary: `'use client'` is required since `useLanguage()` is a hook, and `LABELS` is replaced by the dictionary lookup.

- [ ] **Step 2: Fix `LiveOrdersPanel`'s raw status text**

In `src/components/dashboard/live-orders-panel.tsx`, this was flagged during Plan B's final review: the raw `order.status` value is rendered directly as uppercase text, bypassing translation entirely, unlike every other label on the same panel (already translated in Plan B).

Add the import:

```tsx
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
```

Find:

```tsx
                  <span className="font-label-sm text-label-sm mt-2 inline-block uppercase text-on-surface-variant">
                    {order.status}
                  </span>
```

Replace it with:

```tsx
                  <OrderStatusBadge status={order.status} />
```

This reuses the now-translated badge component instead of duplicating status-label logic, and additionally gives this panel the same color-coded badge styling `OrderStatusBadge` already provides elsewhere (previously this was plain uppercase text with no color).

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, view the Dashboard home page's "Live Orders" panel with at least one active order, toggle EN/VIE. Confirm the status badge text switches language and shows the colored badge styling (not plain uppercase gray text).

- [ ] **Step 5: Commit**

```bash
git add src/components/orders/order-status-badge.tsx src/components/dashboard/live-orders-panel.tsx
git commit -m "feat: translate OrderStatusBadge, fix untranslated status in LiveOrdersPanel"
```

---

### Task 3: Translate Orders list page, CategoryTabs, MenuBrowseGrid

**Files:**
- Modify: `src/app/dashboard/orders/page.tsx`
- Modify: `src/components/orders/menu-browse-grid.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.orders` (Task 1).

- [ ] **Step 1: Update `OrdersPage`**

In `src/app/dashboard/orders/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `OrdersPage`, add:

```tsx
  const { t } = useLanguage();
```

Replace these spots:

```tsx
  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">{t('orders.loadingMenu')}</div>;
  }
  if (menusError || ordersError) {
    return (
      <div className="text-center py-12 text-error">
        {t('orders.failedToLoadData', { error: menusError || ordersError || '' })}
      </div>
    );
  }
```

```tsx
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg">
            {t('orders.title')}
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setView('browse')}
              className={`px-4 py-2 rounded-full font-label-md text-label-md ${view === 'browse' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
            >
              {t('orders.newOrder')}
            </button>
            <button
              onClick={() => setView('active')}
              className={`px-4 py-2 rounded-full font-label-md text-label-md ${view === 'active' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
            >
              {t('orders.activeCount', { count: activeOrders.length })}
            </button>
          </div>
```

```tsx
          {activeOrders.length === 0 ? (
            <p className="col-span-full text-center text-text-muted py-12">{t('orders.noActiveOrders')}</p>
          ) : (
            activeOrders.map((order) => (
              <Link key={order.id} href={`/dashboard/orders/${order.id}`}>
                <div className="bg-surface-card border border-border-subtle rounded-lg p-4 hover:shadow-lg transition">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-label-md text-label-md">{order.tableLabel || t('dashboard.takeout')}</p>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p className="text-body-md text-on-surface-variant">
                    {t('orders.itemsCount', { count: order.items.reduce((s, i) => s + i.quantity, 0) })}
                  </p>
                  <p className="font-headline-md text-headline-md mt-2">{order.totalAmount.toLocaleString()}đ</p>
                </div>
              </Link>
            ))
          )}
```

- [ ] **Step 2: Update `MenuBrowseGrid`**

In `src/components/orders/menu-browse-grid.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `MenuBrowseGrid`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
  if (items.length === 0) {
    return <p className="text-center text-text-muted py-12">{t('orders.noDishesInCategory')}</p>;
  }
```

```tsx
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>{t('orders.add')}</span>
```

`CategoryTabs` (`src/components/orders/category-tabs.tsx`) is NOT modified in this task — its `'All'` category-filter label and the dynamic category names it renders are both data-driven (categories come from actual menu items, `'All'` is a filter sentinel value compared elsewhere in code, e.g. `category === 'All'` in `OrdersPage`) rather than static UI copy, and changing the sentinel string would require touching the comparison logic across multiple files for no user-facing benefit beyond the one word "All" — out of scope for this plan.

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, visit `/dashboard/orders`, toggle EN/VIE. Confirm the page title, New Order/Active buttons, loading/error states, active-order cards (including the "Takeout" fallback and status badge), and the browse grid's empty-state/Add button all switch language.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/orders/page.tsx src/components/orders/menu-browse-grid.tsx
git commit -m "feat: translate Orders list page and MenuBrowseGrid"
```

---

### Task 4: Translate CartDrawer and CartSummaryBar

**Files:**
- Modify: `src/components/orders/cart-drawer.tsx`
- Modify: `src/components/orders/cart-summary-bar.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.orders` (Task 1).

- [ ] **Step 1: Update `CartDrawer`**

In `src/components/orders/cart-drawer.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `CartDrawer`, add:

```tsx
  const { t } = useLanguage();
```

Replace these spots (in order of appearance in the file):

```tsx
          <h2 className="font-headline-md text-headline-md">{t('orders.yourOrder')}</h2>
```

```tsx
              {t('orders.dineIn')}
```

```tsx
              {t('orders.takeoutOption')}
```

```tsx
                <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
```

```tsx
              <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.chooseTable')}</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="">{t('orders.selectTablePlaceholder')}</option>
```

```tsx
            <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.notes')}</label>
```

```tsx
          <div className="flex justify-between font-headline-md text-headline-md pt-2">
            <span>{t('orders.total')}</span>
            <span>{total.toLocaleString()}đ</span>
          </div>
```

```tsx
            {submitting ? t('orders.placingOrder') : t('orders.placeOrder')}
```

- [ ] **Step 2: Update `CartSummaryBar`**

In `src/components/orders/cart-summary-bar.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `CartSummaryBar`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
          <span className="font-label-sm text-label-sm opacity-80 uppercase tracking-wider">
            {t('orders.itemsSelected', { count: itemCount })}
          </span>
```

```tsx
          <span>{t('orders.viewCart')}</span>
```

Note: the original code had English-only conditional pluralization (`{itemCount} Item{itemCount !== 1 ? 's' : ''} Selected`). The new `orders.itemsSelected` key simplifies this to a single non-pluralized form per language (`'{{count}} món đã chọn'` / `'{{count}} Item(s) Selected'`) — Vietnamese has no grammatical plural, and English `Item(s)` reads acceptably for both 1 and N without conditional logic.

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, open the Orders page, add an item to cart, open the cart drawer, toggle EN/VIE. Confirm the drawer title, dine-in/takeout toggle, "each" unit label, table selector, notes label, total, and place-order button all switch language, and the summary bar's item count + "View Cart" button do too.

- [ ] **Step 5: Commit**

```bash
git add src/components/orders/cart-drawer.tsx src/components/orders/cart-summary-bar.tsx
git commit -m "feat: translate CartDrawer and CartSummaryBar"
```

---

### Task 5: Translate OrderDetail and its loading states

**Files:**
- Modify: `src/components/orders/order-detail.tsx`
- Modify: `src/app/dashboard/orders/[id]/order-detail-page-client.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.orders`, `.common.back` (Task 1).

- [ ] **Step 1: Update `OrderDetail`**

In `src/components/orders/order-detail.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `OrderDetail`, add (alongside the existing hook calls):

```tsx
  const { t } = useLanguage();
```

Replace the `ADVANCE_LABEL` constant — it currently maps directly to hardcoded English strings, which can't work for a `const` declared outside the component (no access to `t()`). Move it inside the component as a computed value instead. Replace:

```tsx
const ADVANCE_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: 'Confirm',
  preparing: 'Mark as ready',
};
```

with removing that module-level constant entirely, and inside the component (right after `const { t } = useLanguage();`), add:

```tsx
  const advanceLabel: Partial<Record<OrderStatus, string>> = {
    pending: t('orders.confirm'),
    preparing: t('orders.markAsReady'),
  };
```

Then replace remaining spots:

```tsx
        <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        {t('common.back')}
```

```tsx
          <h1 className="font-headline-lg text-headline-lg">{order.tableLabel || t('orders.takeoutOrder')}</h1>
```

```tsx
              <p className="text-label-sm text-label-sm text-status-pending mb-1">{t('orders.notes')}</p>
```

(Note: the brief above changed `font-label-sm text-label-sm` styling class is unchanged — only the text content changes; keep the original className exactly as it was.)

```tsx
        <div className="space-y-3">
          {NEXT_STATUS[order.status] && (
            <button
              onClick={handleAdvance}
              disabled={busy}
              className="tap-target w-full bg-secondary text-on-secondary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {advanceLabel[order.status] || `Mark as ${NEXT_STATUS[order.status]}`}
            </button>
          )}
          {order.status === 'ready' && (
            <button
              onClick={() => setShowPayment(true)}
              className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md"
            >
              {t('orders.recordPayment')}
            </button>
          )}
        </div>
```

The fallback `` `Mark as ${NEXT_STATUS[order.status]}` `` stays untranslated/unchanged — per the `NEXT_STATUS` map (`pending: 'ready'`, `preparing: 'ready'`, everything else `null`), every reachable case already has an explicit `advanceLabel` entry, so this fallback is unreachable dead code inherited from before this plan; not worth building translation infrastructure for a string that can never render.

Also replace the `{order.totalAmount...}` section's "Total" label:

```tsx
        <div className="flex justify-between font-headline-md text-headline-md pt-4 mt-2 border-t border-border-subtle">
          <span>{t('orders.total')}</span>
          <span>{order.totalAmount.toLocaleString()}đ</span>
        </div>
```

- [ ] **Step 2: Update `OrderDetailPageClient`**

In `src/app/dashboard/orders/[id]/order-detail-page-client.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `OrderDetailPageClient`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
  if (loading) return <div className="text-center py-12 text-text-muted">{t('orders.loadingOrder')}</div>;
  if (!order) return <div className="text-center py-12 text-error">{t('orders.orderNotFound')}</div>;
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, open an order's detail page (any status), toggle EN/VIE. Confirm the back button, title (or "Takeout Order" fallback), Notes label, Total label, the Confirm/Mark as ready/Record Payment action buttons, and the loading/not-found states all switch language.

- [ ] **Step 5: Commit**

```bash
git add src/components/orders/order-detail.tsx src/app/dashboard/orders/[id]/order-detail-page-client.tsx
git commit -m "feat: translate OrderDetail and its loading states"
```

---

### Task 6: Translate Menu list page

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.menu` (Task 1).

- [ ] **Step 1: Update `MenuPage`**

In `src/app/dashboard/menu/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `MenuPage`, add:

```tsx
  const { t } = useLanguage();
```

Replace these spots:

```tsx
      setImportSummary(`${valid.length} món đã import, ${errorCount} dòng lỗi.`);
    } catch (err) {
      setImportSummary(`Import thất bại: ${err instanceof Error ? err.message : 'Unknown error'}`);
```

(This spot is left UNCHANGED — the import-summary text is already Vietnamese, written by an earlier plan for the Excel import feature; since this plan's scope is translating the pre-existing English UI, and rewriting an already-Vietnamese import summary into a translated key is a larger scope addition than "translate existing English text," it's deferred. No code change here — this snippet is shown only so the implementer doesn't accidentally touch it while editing the surrounding function.)

```tsx
  if (!canManage) return <AccessDenied message={t('menu.permissionHint') === t('menu.permissionHint') ? undefined : undefined} />;
```

Actually, replace the `AccessDenied` call more precisely — find:

```tsx
  if (!canManage) return <AccessDenied message="Menu management is available to managers and admins only." />;
```

This message is NOT covered by the `menu` namespace added in Task 1 (it's an `AccessDenied` message, shared by many pages across the app, not menu-specific) — leave this line UNCHANGED in this task. `AccessDenied` messages across the whole app are out of scope for Plan C; a later plan can introduce a shared `common.accessDenied.*` namespace if desired.

Find and replace:

```tsx
  if (loading) return <div className="text-center py-12 text-text-muted">{t('orders.loadingMenu')}</div>;
  if (error) {
    return (
      <div className="text-center py-12 text-error">
        {t('menu.failedToLoadMenu', { error })}
        <br />
        <span className="text-label-sm text-text-muted">
          {t('menu.permissionHint')}
        </span>
      </div>
    );
  }
```

```tsx
          <h1 className="font-headline-lg text-headline-lg text-text-main">{t('menu.title')}</h1>
          <p className="font-body-md text-body-md text-text-muted">{t('menu.subtitle')}</p>
```

```tsx
            {importing ? t('menu.importing') : t('menu.importExcel')}
```

```tsx
            {t('menu.addNewDish')}
```

```tsx
        {['All Items', ...categories].map((cat) => (
```

Leave this line UNCHANGED — `'All Items'` here is the same kind of filter-sentinel value as `CategoryTabs`'s `'All'` (compared elsewhere via `category === 'All Items'`), not standalone UI copy; changing the sentinel string would require touching the comparison logic for no user-facing benefit beyond one word, matching the reasoning already given for `CategoryTabs` in Task 3.

```tsx
          <h2 className="font-headline-md text-headline-md mb-4">{t('menu.addNewDish')}</h2>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/menu` as a manager/admin, toggle EN/VIE. Confirm the page title/subtitle, Import Excel/Add New Dish buttons, and loading/error states switch language. Confirm the category filter pills ("All Items" and dish categories) stay in whatever language the underlying data is in (unchanged by the toggle) — this is expected per the scope decision above.

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/menu/page.tsx
git commit -m "feat: translate Menu list page"
```

---

### Task 7: Translate DishForm and EditDishPageClient

**Files:**
- Modify: `src/components/menu/dish-form.tsx`
- Modify: `src/app/dashboard/menu/[id]/edit-dish-page-client.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.menu`, `.common.back` (Task 1).

- [ ] **Step 1: Update `DishForm`**

In `src/components/menu/dish-form.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `DishForm`, add (alongside the existing state):

```tsx
  const { t } = useLanguage();
```

Replace these spots:

```tsx
    if (!name || !category || !price) {
      setError(t('menu.fillRequiredFields'));
      return;
    }
```

```tsx
    } catch (err) {
      setError(err instanceof Error ? err.message : t('menu.uploadFailed'));
```

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.dishName')}</label>
```

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.category')}</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="">{t('menu.selectCategory')}</option>
```

Leave the `CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)` line UNCHANGED — per the plan's Global Constraints, dish category names are business data, not translated UI copy.

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.price')}</label>
```

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.description')}</label>
```

```tsx
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.image')}</label>
        <div className="mt-1 flex gap-2">
          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder={t('menu.imageUrlPlaceholder')}
            className="flex-1 px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
```

```tsx
                {uploading ? t('menu.uploading') : t('menu.upload')}
```

```tsx
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="tap-target flex-1 border border-border-subtle text-on-surface-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-low disabled:opacity-50"
          >
            {t('common.back')}
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="tap-target flex-1 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          {loading ? t('menu.saving') : initialData ? t('menu.updateDish') : t('menu.addDish')}
        </button>
```

- [ ] **Step 2: Update `EditDishPageClient`**

In `src/app/dashboard/menu/[id]/edit-dish-page-client.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `EditDishPageClient`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
  if (!dish) return <div className="text-center py-12 text-error">{t('menu.dishNotFound')}</div>;
```

```tsx
      <h1 className="font-headline-lg text-headline-lg">{t('menu.editDish')}</h1>
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`. Open "Add New Dish" on the Menu page, toggle EN/VIE, confirm every field label, placeholder, and button switches language (category dropdown options stay as-is, per scope). Open an existing dish's edit page, toggle EN/VIE, confirm the "Edit Dish" title and the reused form fields all switch too.

- [ ] **Step 5: Commit**

```bash
git add src/components/menu/dish-form.tsx src/app/dashboard/menu/[id]/edit-dish-page-client.tsx
git commit -m "feat: translate DishForm and EditDishPageClient"
```

---

### Task 8: Translate MenuTable and MenuCardGrid

**Files:**
- Modify: `src/components/menu/menu-table.tsx`
- Modify: `src/components/menu/menu-card-grid.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.menu` (Task 1).

- [ ] **Step 1: Update `MenuTable`**

In `src/components/menu/menu-table.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `MenuTable`, add (alongside `updateMenu`/`deleteMenu`):

```tsx
  const { t } = useLanguage();
```

Replace `handleDelete`:

```tsx
  const handleDelete = (item: MenuItem) => {
    if (confirm(t('menu.deleteConfirm', { name: item.name }))) {
      deleteMenu(item.id);
    }
  };
```

Replace the table headers:

```tsx
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.itemDetailsCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.categoryCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.priceCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-center">{t('menu.statusCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-right">{t('menu.actionsCol')}</th>
```

Replace the delete button's `aria-label`:

```tsx
                <button
                  onClick={() => handleDelete(item)}
                  className="p-2 hover:bg-error-container hover:text-error rounded-full inline-flex text-on-surface-variant ml-1"
                  aria-label={t('menu.deleteAriaLabel', { name: item.name })}
                >
```

- [ ] **Step 2: Update `MenuCardGrid`**

In `src/components/menu/menu-card-grid.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `MenuCardGrid`, add:

```tsx
  const { t } = useLanguage();
```

Replace `handleDelete`:

```tsx
  const handleDelete = (e: React.MouseEvent, item: MenuItem) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm(t('menu.deleteConfirm', { name: item.name }))) {
      deleteMenu(item.id);
    }
  };
```

Replace the delete button's `aria-label`:

```tsx
              <button
                onClick={(e) => handleDelete(e, item)}
                className="absolute top-2 left-2 w-8 h-8 rounded-full bg-background/90 flex items-center justify-center text-error"
                aria-label={t('menu.deleteAriaLabel', { name: item.name })}
              >
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, visit `/dashboard/menu` (desktop width for the table, mobile width for the card grid), toggle EN/VIE. Confirm table column headers switch language, and confirm the delete confirmation dialog's text switches language (browser-native `confirm()` dialogs show whatever string is passed to them).

- [ ] **Step 5: Commit**

```bash
git add src/components/menu/menu-table.tsx src/components/menu/menu-card-grid.tsx
git commit -m "feat: translate MenuTable and MenuCardGrid"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manual walkthrough: toggle to EN, place a full order (browse → add to cart → dine-in/takeout → submit → view order detail → advance status → record payment), and separately add/edit/delete a menu item — confirm every string this plan claims to cover is in English, and that dish category names and the "All"/"All Items" filter sentinels are unaffected by the toggle (expected, per scope).

## Known follow-up (found during final whole-branch review, out of scope for this plan)

The Excel-import summary messages on the Menu page (`"{{count}} món đã import, {{count}} dòng lỗi."` / `"Import thất bại: {{message}}"`) are hardcoded Vietnamese, deliberately left untranslated by Task 6 since they predate this plan and translating them was judged a scope expansion, not a translation of existing English text. In EN mode this is a real, visible language-mixing surface (a manager importing dishes sees Vietnamese text mid-English-UI). Flagged as a follow-up for a later plan rather than fixed here.
