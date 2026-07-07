# Language Toggle: Tables + Inventory + Team Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate the Floor Plan (Tables), Inventory, and Team (Staff Management) pages into VIE/EN.

**Architecture:** Add `tables`, `inventory`, `team` namespaces to `dictionaries.ts`, plus `save`/`cancel`/`edit` to the existing `common` namespace (these three verbs repeat across Team's inline-edit row and modal, and are generic enough to belong in `common` rather than being duplicated per-namespace). Fourth of 6 plans implementing the language-toggle spec (Plans A, B, C are complete and merged).

**Tech Stack:** Next.js (App Router), TypeScript, React. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, manual reasoning.
- Do NOT add `as const` to the `vi` object in `dictionaries.ts`.
- Shell commands and file names shown to admins as troubleshooting instructions (`node scripts/set-staff-claims.js ...`, `node scripts/deactivate-staff.js ...`, `FIRESTORE_RULES.md`) are NOT translated — they're literal, copy-pasteable CLI invocations and a real file name, not prose. Only the surrounding explanatory sentences are translated.
- The username placeholder example (`'jdoe_admin'`) is left unchanged — an example data value, not sentence-level UI copy, same treatment as dish category names in an earlier plan.
- Reuse existing dictionary keys where the exact same word/phrase already exists (e.g. `dashboard.roleAdmin`/`roleManager`/`roleEmployee` for role option labels, `menu.saving`/`menu.statusCol`/`menu.actionsCol`, `menu.title` for the Menu Management link text) rather than creating near-duplicate new keys.

---

### Task 1: Add `tables`, `inventory`, `team` namespaces + `common.save`/`.cancel`/`.edit`

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `dictionaries.vi.tables`/`.inventory`/`.team` (and matching `en`), plus `common.save`/`.cancel`/`.edit` — consumed by Tasks 2-6.

- [ ] **Step 1: Add to `common`**

Add `save`, `cancel`, `edit` to the EXISTING `common` block in both `vi` and `en` (alongside `loading`/`back`):

`vi.common` becomes:
```ts
  common: {
    loading: 'Đang tải...',
    back: 'Quay lại',
    save: 'Lưu',
    cancel: 'Hủy',
    edit: 'Sửa',
  },
```

`en.common` becomes:
```ts
  common: {
    loading: 'Loading...',
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    edit: 'Edit',
  },
```

- [ ] **Step 2: Add `tables` namespace**

Add to `vi`:
```ts
  tables: {
    title: 'Sơ đồ bàn',
    loadingTables: 'Đang tải bàn...',
    failedToLoad: 'Không thể tải bàn: {{error}}',
    tableLabel: 'Tên bàn',
    tableLabelPlaceholder: 'Bàn #01',
    capacity: 'Sức chứa',
    addTable: 'Thêm bàn',
    noTablesConfigured: 'Chưa có bàn nào được cấu hình',
    freeConfirm: 'Đánh dấu {{label}} là trống? Dùng khi khách rời đi mà không thanh toán chính thức.',
    seats: '{{count}} chỗ ngồi',
    viewOrder: 'Xem đơn hàng',
    freeTable: 'Giải phóng bàn',
    statusFree: 'TRỐNG',
    statusOccupied: 'ĐANG SỬ DỤNG',
    statusReserved: 'ĐÃ ĐẶT TRƯỚC',
  },
```

Add to `en`:
```ts
  tables: {
    title: 'Floor Plan',
    loadingTables: 'Loading tables...',
    failedToLoad: 'Failed to load tables: {{error}}',
    tableLabel: 'Table Label',
    tableLabelPlaceholder: 'Table #01',
    capacity: 'Capacity',
    addTable: 'Add Table',
    noTablesConfigured: 'No tables configured yet',
    freeConfirm: 'Mark {{label}} as free? Use this if a customer left without a formal checkout.',
    seats: '{{count}} seats',
    viewOrder: 'View order',
    freeTable: 'Free Table',
    statusFree: 'FREE',
    statusOccupied: 'OCCUPIED',
    statusReserved: 'RESERVED',
  },
```

- [ ] **Step 3: Add `inventory` namespace**

Add to `vi`:
```ts
  inventory: {
    descriptionPrefix: 'Theo dõi tồn kho là tính năng Giai đoạn 2. Hiện tại, dùng công tắc tình trạng còn hàng ở trang',
    descriptionSuffix: 'để đánh dấu món còn/hết hàng.',
    available: 'Còn hàng',
    unavailable: 'Hết hàng',
  },
```

Add to `en`:
```ts
  inventory: {
    descriptionPrefix: 'Stock tracking is a Phase 2 feature. For now, use the availability toggle on the',
    descriptionSuffix: 'page to mark items in/out of stock.',
    available: 'Available',
    unavailable: 'Unavailable',
  },
```

(The Inventory page's title reuses the existing `nav.inventory` key rather than a new `inventory.title` — same word, avoiding duplication. The sentence is split around the embedded `<a>` link to the Menu page, whose link text reuses the existing `menu.title` key.)

- [ ] **Step 4: Add `team` namespace**

Add to `vi`:
```ts
  team: {
    title: 'Quản lý nhân viên',
    subtitle: 'Quản lý quyền hạn của đội ngũ bếp và phục vụ.',
    addNewEmployee: 'Thêm nhân viên mới',
    fullyRemoved: '{{name}} đã được xóa hoàn toàn — tài khoản Firebase và mọi quyền truy cập đã bị xóa.',
    dataRemovedNoDeactivate: 'Dữ liệu của {{name}} đã bị xóa, nhưng tự động vô hiệu hóa không chạy. Chạy lệnh này để thu hồi hoàn toàn quyền truy cập:',
    totalStaff: 'Tổng nhân viên',
    admins: 'Quản trị viên',
    managers: 'Quản lý',
    activeNow: 'Đang hoạt động',
    loadingTeam: 'Đang tải danh sách nhân viên...',
    failedToLoadTeam: 'Không thể tải danh sách nhân viên: {{error}}',
    noStaffYet: 'Chưa có nhân viên — thêm nhân viên đầu tiên ở trên.',
    employeeCol: 'Nhân viên',
    usernameCol: 'Tên đăng nhập',
    roleCol: 'Vai trò',
    showingCount: 'Hiển thị {{shown}} trong {{total}} nhân viên',
    employeeAdded: 'Đã thêm nhân viên',
    activatedMessage: '✅ Tài khoản đã được tạo và kích hoạt — có thể đăng nhập ngay với tên đăng nhập và mật khẩu.',
    notActivatedMessage: 'Tài khoản đã được tạo, nhưng kích hoạt tự động không chạy (endpoint /api/activate-staff có thể chưa được triển khai). Chạy lệnh này thủ công để kích hoạt:',
    untilThenNote: 'Cho đến lúc đó, tài khoản này không thể đăng nhập — xem FIRESTORE_RULES.md.',
    done: 'Xong',
    fullName: 'Họ tên',
    fullNamePlaceholder: 'vd: Nguyễn Văn A',
    passwordHint: 'Phải có ít nhất 8 ký tự',
    accessRole: 'Vai trò truy cập',
    roleEmployeeOption: 'Nhân viên',
    pleaseEnterFullName: 'Vui lòng nhập họ tên.',
    usernameValidation: 'Tên đăng nhập phải từ 3-30 ký tự: chữ thường, số, "_" hoặc "." mà thôi.',
    passwordValidation: 'Mật khẩu phải có ít nhất 8 ký tự.',
    failedToCreateEmployee: 'Không thể tạo nhân viên',
    saveEmployee: 'Lưu nhân viên',
    roleUpdatedReactivated: 'Vai trò đã cập nhật và tự động kích hoạt lại.',
    activationDidntRun: 'Kích hoạt tự động không chạy — chạy lệnh này thủ công: {{command}}',
    removeConfirm: 'Xóa {{name}}? Không thể hoàn tác.',
    you: '(bạn)',
    emailLogin: 'đăng nhập email',
    statusActive: 'Hoạt động',
    statusInactive: 'Không hoạt động',
    editAriaLabel: 'Sửa {{name}}',
    removeAriaLabel: 'Xóa {{name}}',
  },
```

Add to `en`:
```ts
  team: {
    title: 'Staff Management',
    subtitle: 'Manage your kitchen and floor team permissions.',
    addNewEmployee: 'Add New Employee',
    fullyRemoved: '{{name}} was fully removed — their Firebase account and all access were deleted.',
    dataRemovedNoDeactivate: "{{name}}'s data was removed, but automatic deactivation didn't run. Run this to fully revoke access:",
    totalStaff: 'Total Staff',
    admins: 'Admins',
    managers: 'Managers',
    activeNow: 'Active Now',
    loadingTeam: 'Loading team...',
    failedToLoadTeam: 'Failed to load team: {{error}}',
    noStaffYet: 'No staff yet — add your first employee above.',
    employeeCol: 'Employee',
    usernameCol: 'Username',
    roleCol: 'Role',
    showingCount: 'Showing {{shown}} of {{total}} staff members',
    employeeAdded: 'Employee Added',
    activatedMessage: '✅ Account created and activated — they can log in right away with their username and password.',
    notActivatedMessage: "Account created, but automatic activation didn't run (the /api/activate-staff endpoint may not be deployed yet). Run this command manually to activate it:",
    untilThenNote: "Until then, this account cannot log in — see FIRESTORE_RULES.md.",
    done: 'Done',
    fullName: 'Full Name',
    fullNamePlaceholder: 'e.g. John Doe',
    passwordHint: 'Must be at least 8 characters',
    accessRole: 'Access Role',
    roleEmployeeOption: 'Employee (Staff)',
    pleaseEnterFullName: 'Please enter a full name.',
    usernameValidation: 'Username must be 3-30 characters: lowercase letters, numbers, "_" or "." only.',
    passwordValidation: 'Password must be at least 8 characters.',
    failedToCreateEmployee: 'Failed to create employee',
    saveEmployee: 'Save Employee',
    roleUpdatedReactivated: 'Role updated and re-activated automatically.',
    activationDidntRun: "Automatic activation didn't run — run this manually: {{command}}",
    removeConfirm: 'Remove {{name}}? This cannot be undone.',
    you: '(you)',
    emailLogin: 'email login',
    statusActive: 'Active',
    statusInactive: 'Inactive',
    editAriaLabel: 'Edit {{name}}',
    removeAriaLabel: 'Remove {{name}}',
  },
```

- [ ] **Step 5: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add tables, inventory, team i18n namespaces and common verbs"
```

---

### Task 2: Translate Tables page and TableGrid

**Files:**
- Modify: `src/app/dashboard/tables/page.tsx`
- Modify: `src/components/tables/table-grid.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.tables` (Task 1).

- [ ] **Step 1: Update `TablesPage`**

In `src/app/dashboard/tables/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `TablesPage`, add:

```tsx
  const { t } = useLanguage();
```

Replace:

```tsx
  if (loading) return <div className="text-center py-12 text-text-muted">{t('tables.loadingTables')}</div>;
  if (error) return <div className="text-center py-12 text-error">{t('tables.failedToLoad', { error })}</div>;
```

```tsx
      <h1 className="font-headline-lg text-headline-lg">{t('tables.title')}</h1>
```

```tsx
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.tableLabel')}</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t('tables.tableLabelPlaceholder')}
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.capacity')}</label>
```

```tsx
            {t('tables.addTable')}
```

- [ ] **Step 2: Update `TableGrid`**

In `src/components/tables/table-grid.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `TableGrid`, add (alongside the existing `useState`):

```tsx
  const { t } = useLanguage();
```

Replace the `STATUS_KEY` mapping and usages. Add this constant near the top of the file (after `OVERDUE_STYLE`):

```tsx
const STATUS_KEY: Record<RestaurantTable['status'], 'statusFree' | 'statusOccupied' | 'statusReserved'> = {
  free: 'statusFree',
  occupied: 'statusOccupied',
  reserved: 'statusReserved',
};
```

Replace:

```tsx
  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">{t('tables.noTablesConfigured')}</p>;
  }

  const handleFree = (table: RestaurantTable) => {
    if (!confirm(t('tables.freeConfirm', { label: table.label }))) return;
    onSetStatus(table.id, 'free');
  };
```

Replace the per-table rendering block:

```tsx
            <p className="font-label-sm text-label-sm uppercase mt-1">{t(`tables.${STATUS_KEY[table.status]}`)}</p>
            <p className="text-label-sm mt-1">{t('tables.seats', { count: table.capacity })}</p>
            {elapsedMs !== null && <p className="text-label-sm mt-1">{formatDuration(elapsedMs)}</p>}
            {table.currentOrderId && (
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
            )}
            {canManage && table.status !== 'free' && (
              <button
                onClick={() => handleFree(table)}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                {t('tables.freeTable')}
              </button>
            )}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manually verify**

Run `npm run dev`, visit `/dashboard/tables`, toggle EN/VIE. Confirm the page title, Add Table form, empty state, and each table card's status/seats/View order/Free Table text all switch language, and that clicking "Free Table" shows the translated confirmation dialog.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/tables/page.tsx src/components/tables/table-grid.tsx
git commit -m "feat: translate Tables page and TableGrid"
```

---

### Task 3: Translate Inventory page

**Files:**
- Modify: `src/app/dashboard/inventory/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.inventory`, `.nav.inventory`, `.menu.title`, `.common.loading` (Task 1 and earlier plans).

- [ ] **Step 1: Update `InventoryPage`**

Replace the full contents of `src/app/dashboard/inventory/page.tsx`:

```tsx
'use client';

import { useMenus } from '@/lib/hooks/use-menus';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useLanguage } from '@/lib/hooks/use-language';
import { AccessDenied } from '@/components/common/access-denied';

export default function InventoryPage() {
  const { canManage } = useRestaurant();
  const { menus, loading } = useMenus();
  const { t } = useLanguage();

  if (!canManage) return <AccessDenied message="Inventory is available to managers and admins only." />;
  if (loading) return <div className="text-center py-12 text-text-muted">{t('common.loading')}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">{t('nav.inventory')}</h1>
      <p className="text-text-muted">
        {t('inventory.descriptionPrefix')}{' '}
        <a href="/dashboard/menu" className="text-primary underline">{t('menu.title')}</a>{' '}
        {t('inventory.descriptionSuffix')}
      </p>
      <div className="bg-surface-card border border-border-subtle rounded-xl divide-y divide-border-subtle">
        {menus.map((m) => (
          <div key={m.id} className="flex justify-between items-center px-6 py-4">
            <span className="font-label-md text-label-md">{m.name}</span>
            <span className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full ${m.available ? 'bg-status-ready/20 text-status-ready' : 'bg-error-container text-error'}`}>
              {m.available ? t('inventory.available') : t('inventory.unavailable')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

Note: the `AccessDenied message="Inventory is available to managers and admins only."` line is LEFT UNCHANGED — same reasoning as the Menu page's `AccessDenied` exclusion in an earlier plan (shared component, message not menu/inventory-specific, out of scope for this plan).

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/inventory` as a manager/admin, toggle EN/VIE. Confirm the title, description sentence (including the embedded "Menu Management" link), and each item's Available/Unavailable badge switch language.

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/inventory/page.tsx
git commit -m "feat: translate Inventory page"
```

---

### Task 4: Translate Team page

**Files:**
- Modify: `src/app/dashboard/team/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.team`, `.menu.statusCol`, `.menu.actionsCol`, `.menu.saving` (Task 1 and earlier plans).

- [ ] **Step 1: Update `TeamPage`**

In `src/app/dashboard/team/page.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `TeamPage`, add (alongside the existing hooks):

```tsx
  const { t } = useLanguage();
```

Replace these spots, in order of appearance:

```tsx
          <h1 className="font-headline-lg text-headline-lg text-text-main">{t('team.title')}</h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t('team.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base whitespace-nowrap"
        >
          <span className="material-symbols-outlined">person_add</span>
          {t('team.addNewEmployee')}
        </button>
```

```tsx
            {deleteResult.fullyDeleted ? (
              <p className="font-label-sm text-label-sm text-status-ready">
                {t('team.fullyRemoved', { name: deleteResult.name })}
              </p>
            ) : (
              <>
                <p className="font-label-sm text-label-sm text-status-pending mb-2">
                  {t('team.dataRemovedNoDeactivate', { name: deleteResult.name })}
                </p>
                <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
                  node scripts/deactivate-staff.js {deleteResult.uid}
                </code>
              </>
            )}
```

```tsx
        <TeamStatCard label={t('team.totalStaff')} value={totalStaff} icon="groups" iconBg="bg-primary-fixed" iconColor="text-primary" />
        <TeamStatCard label={t('team.admins')} value={totalAdmins} icon="shield" iconBg="bg-secondary-container" iconColor="text-on-secondary" />
        <TeamStatCard label={t('team.managers')} value={totalManagers} icon="verified" iconBg="bg-surface-container-highest" iconColor="text-tertiary" />
        <TeamStatCard label={t('team.activeNow')} value={totalActive} icon="check_circle" iconBg="bg-status-ready/20" iconColor="text-status-ready" />
```

```tsx
        {loading ? (
          <div className="text-center py-12 text-text-muted">{t('team.loadingTeam')}</div>
        ) : error ? (
          <div className="text-center py-12 text-error">{t('team.failedToLoadTeam', { error })}</div>
        ) : staff.length === 0 ? (
          <p className="text-center py-12 text-text-muted">{t('team.noStaffYet')}</p>
        ) : (
```

```tsx
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.employeeCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.usernameCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.roleCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.statusCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-right">{t('menu.actionsCol')}</th>
```

```tsx
              <p className="font-label-sm text-label-sm text-text-muted">
                {t('team.showingCount', { shown: Math.min(paginated.length, PAGE_SIZE), total: staff.length })}
              </p>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/team` as admin, toggle EN/VIE. Confirm the header, stat cards, table headers, pagination text, and both delete-result banner variants all switch language (trigger a staff removal to see the banners).

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/team/page.tsx
git commit -m "feat: translate Team page"
```

---

### Task 5: Translate AddEmployeeModal

**Files:**
- Modify: `src/components/team/add-employee-modal.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.team`, `.auth.password`, `.dashboard.roleAdmin`/`.roleManager`/`.roleEmployee`, `.common.save`/`.cancel` (Task 1 and earlier plans).

- [ ] **Step 1: Update `AddEmployeeModal`**

In `src/components/team/add-employee-modal.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `AddEmployeeModal`, add (alongside the existing state):

```tsx
  const { t } = useLanguage();
```

Replace validation messages inside `handleSubmit`:

```tsx
    if (!displayName) {
      setError(t('team.pleaseEnterFullName'));
      return;
    }
    if (!isValidUsername(username)) {
      setError(t('team.usernameValidation'));
      return;
    }
    if (password.length < 8) {
      setError(t('team.passwordValidation'));
      return;
    }

    setSaving(true);
    try {
      setResult(await onSubmit(username, password, displayName, role));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('team.failedToCreateEmployee'));
    } finally {
      setSaving(false);
    }
```

Replace the modal header:

```tsx
            <h2 className="font-headline-md text-headline-md">
              {result ? t('team.employeeAdded') : t('team.addNewEmployee')}
            </h2>
```

Replace the result panel:

```tsx
          {result ? (
            <div className="space-y-4">
              {result.activated ? (
                <p className="text-body-md text-on-surface">
                  {t('team.activatedMessage')}
                </p>
              ) : (
                <>
                  <p className="text-body-md text-on-surface">
                    {t('team.notActivatedMessage')}
                  </p>
                  <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
                    {result.command}
                  </code>
                  <p className="text-label-sm text-text-muted">
                    {t('team.untilThenNote')}
                  </p>
                </>
              )}
              <button
                onClick={onClose}
                className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md"
              >
                {t('team.done')}
              </button>
            </div>
          ) : (
```

Replace the form fields:

```tsx
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('team.fullName')}</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('team.fullNamePlaceholder')}
                  required
                  className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
```

(Leave the Username field's label text and `placeholder="jdoe_admin"` UNCHANGED — the label itself is just "Username", already a proper noun-ish field name matching `auth.emailOrUsername`'s style, but since there's no exact existing key for the plain word "Username" alone and it's a single word appearing once, add it directly here rather than via the dictionary — actually, use `t('team.usernameCol')` is WRONG since that's for a table header context; instead leave `Username` unchanged as English, matching the treatment of the `jdoe_admin` placeholder as an already-terse technical label. This is the ONE spot in this task deliberately left as English.)

```tsx
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.password')}</label>
                <div className="mt-1 relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    className="w-full px-4 py-3 pr-12 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                <p className="text-label-sm text-text-muted mt-1">{t('team.passwordHint')}</p>
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('team.accessRole')}</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  <option value="employee">{t('team.roleEmployeeOption')}</option>
                  <option value="manager">{t('dashboard.roleManager')}</option>
                  <option value="admin">{t('dashboard.roleAdmin')}</option>
                </select>
              </div>
```

Replace the footer buttons:

```tsx
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="tap-target flex-1 border border-border-subtle text-on-surface-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-low disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="tap-target flex-1 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
                >
                  {saving ? t('menu.saving') : t('team.saveEmployee')}
                </button>
              </div>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, open "Add New Employee" on the Team page, toggle EN/VIE. Confirm every label, validation message, and both success-state messages switch language; confirm "Username" label stays English regardless of toggle (deliberate exclusion).

- [ ] **Step 4: Commit**

```bash
git add src/components/team/add-employee-modal.tsx
git commit -m "feat: translate AddEmployeeModal"
```

---

### Task 6: Translate TeamStatCard and TeamTableRow

**Files:**
- Modify: `src/components/team/team-table-row.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.team`, `.dashboard.roleAdmin`/`.roleManager`/`.roleEmployee`, `.common.save`/`.cancel`/`.edit` (Task 1 and earlier plans).

`team-stat-card.tsx` is NOT modified — it's a pure presentational component with no hardcoded text of its own (its `label` prop is already supplied as translated text by `TeamPage` in Task 4).

- [ ] **Step 1: Update `TeamTableRow`**

In `src/components/team/team-table-row.tsx`, add the import:

```tsx
import { useLanguage } from '@/lib/hooks/use-language';
```

Inside `TeamTableRow`, add (alongside the existing state):

```tsx
  const { t } = useLanguage();
```

Replace `handleSave`:

```tsx
  const handleSave = async () => {
    setSaving(true);
    try {
      const { activated } = await onUpdate(member.id, { displayName, role, status });
      setEditing(false);
      if (activated === true) {
        setFollowUp({ success: true, text: t('team.roleUpdatedReactivated') });
      } else if (activated === false) {
        setFollowUp({
          success: false,
          text: t('team.activationDidntRun', { command: `node scripts/set-staff-claims.js ${member.id} ${restaurantId} ${role}` }),
        });
      }
    } finally {
      setSaving(false);
    }
  };
```

Replace `handleDelete`:

```tsx
  const handleDelete = () => {
    if (!confirm(t('team.removeConfirm', { name: member.displayName }))) return;
    onDelete(member);
  };
```

Replace the editing-row `<select>` options and buttons:

```tsx
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md"
            >
              <option value="employee">{t('dashboard.roleEmployee')}</option>
              <option value="manager">{t('dashboard.roleManager')}</option>
              <option value="admin">{t('dashboard.roleAdmin')}</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RestaurantUser['status'])}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md"
            >
              <option value="active">{t('team.statusActive')}</option>
              <option value="inactive">{t('team.statusInactive')}</option>
            </select>
            <button
              onClick={() => setEditing(false)}
              disabled={saving}
              className="px-4 py-2 border border-border-subtle rounded-lg text-label-sm text-on-surface-variant"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-label-sm disabled:opacity-50"
            >
              {saving ? t('menu.saving') : t('common.save')}
            </button>
```

Replace the read-only row's "(you)" marker, role badge, status text, and action buttons:

```tsx
              <p className="font-label-md text-label-md">
                {member.displayName} {isSelf && <span className="text-text-muted">{t('team.you')}</span>}
              </p>
```

```tsx
        <td className="px-6 py-4 text-body-md text-on-surface-variant">
          {username ? `@${username}` : <span className="text-text-muted italic">{t('team.emailLogin')}</span>}
        </td>
        <td className="px-6 py-4">
          <span className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full uppercase ${ROLE_STYLES[member.role]}`}>
            {t(`dashboard.role${member.role.charAt(0).toUpperCase()}${member.role.slice(1)}`)}
          </span>
        </td>
        <td className="px-6 py-4">
          <span className="flex items-center gap-1.5 text-label-sm text-on-surface-variant">
            <span className={`w-2 h-2 rounded-full ${member.status === 'active' ? 'bg-status-ready' : 'bg-text-muted'}`} />
            {member.status === 'active' ? t('team.statusActive') : t('team.statusInactive')}
          </span>
        </td>
        <td className="px-6 py-4 text-right">
          <button
            onClick={() => setEditing(true)}
            className="p-2 hover:bg-surface-container-high rounded-full inline-flex text-on-surface-variant"
            aria-label={t('team.editAriaLabel', { name: member.displayName })}
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
          </button>
          {!isSelf && (
            <button
              onClick={handleDelete}
              className="p-2 hover:bg-error-container hover:text-error rounded-full inline-flex text-on-surface-variant ml-1"
              aria-label={t('team.removeAriaLabel', { name: member.displayName })}
            >
              <span className="material-symbols-outlined text-[20px]">delete</span>
            </button>
          )}
        </td>
```

Note the role-badge lookup: `` t(`dashboard.role${member.role.charAt(0).toUpperCase()}${member.role.slice(1)}`) `` builds the key `dashboard.roleAdmin`/`dashboard.roleManager`/`dashboard.roleEmployee` from `member.role` (`'admin'`/`'manager'`/`'employee'`) — this reuses the exact same dictionary keys already established by an earlier plan for the Topbar's role display, rather than duplicating them under `team`.

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/dashboard/team`, toggle EN/VIE. Confirm the role badges, status text, "(you)" marker, "email login" fallback, and edit/delete buttons (including their confirmation dialogs and aria-labels) all switch language. Click "Edit" on a row and confirm the inline edit form's role/status dropdowns and Save/Cancel buttons switch language too.

- [ ] **Step 4: Commit**

```bash
git add src/components/team/team-table-row.tsx
git commit -m "feat: translate TeamTableRow"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manual walkthrough: toggle to EN, visit Floor Plan (add a table, view an occupied table's status/duration, free a table), Inventory (view availability badges), and Team (view stats, add an employee, edit a role, remove a staff member) — confirm every string this plan claims to cover is in English, and that the shell-command/file-name exclusions and the `jdoe_admin`/"Username" exclusions are unaffected by the toggle (expected, per scope).

## Known follow-up (found during final whole-branch review, out of scope for this plan)

`AccessDenied` messages on the Inventory and Team pages ("Inventory is available to managers and admins only." / "Team management is available to admins only.") stay hardcoded English regardless of the language toggle — unlike this plan's other exclusions (a shell command, a technical field name, example data), this is full user-facing prose shown to real staff who hit a permission gate. A VI-mode employee/manager blocked from one of these pages sees an English sentence. Flagged as a follow-up for a later plan (introduce a shared `common.accessDenied.*` set of keys, parameterized per page) rather than fixed here, since `AccessDenied` messages are used across many pages beyond this plan's scope.
