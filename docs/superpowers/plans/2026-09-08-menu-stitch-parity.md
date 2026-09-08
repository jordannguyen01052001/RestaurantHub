# Menu (Thực đơn) Stitch Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/dashboard/menu` to match the Stitch "Quản lý thực đơn" mockup using only real, data-backed values — 4 KPI cards, a bestseller badge, search, sort, a real (non-fabricated) price-range filter, and bulk-select with bulk enable/disable — while leaving the existing add/edit/delete/Excel-import flows functionally unchanged.

**Architecture:** No schema changes. Reuses `useMenus()`, `useOrders()`, the existing `getTopSellingDishIds` aggregation (already shipped for Orders/Tables), and the `MetricCard` component already shipped for the Dashboard/Tables pages. Extends the existing `MenuTable`/`MenuCardGrid` components with new optional props rather than replacing them.

**Tech Stack:** Next.js App Router, React client components, TypeScript, Tailwind CSS, Firebase Firestore.

**Spec:** `docs/superpowers/specs/2026-09-08-menu-stitch-parity-design.md`

## Global Constraints

- No automated test suite in this repo. Verify every task with `npx tsc --noEmit` and `npm run lint`; this session's sandbox cannot reach `localhost:3000` from its browser tooling in most environments — rely on careful code-level tracing, and note explicitly in the report if browser verification wasn't possible rather than claiming an untested check succeeded.
- `src/lib/hooks/use-orders.ts` currently has no unrelated pending content (confirmed clean after the Tables plan), but `src/lib/i18n/dictionaries.ts` may still carry unrelated pre-existing uncommitted content from a separate in-flight feature. Before staging this file in any task, run `git status --porcelain` first — if `dictionaries.ts` shows changes beyond the keys that specific task added, stage with `git add -p` and select ONLY that task's own hunks. Never `git add -A`/`git add .`.
- Every new user-facing string goes into `src/lib/i18n/dictionaries.ts` in BOTH the `vi` object and the matching `en` object, using the exact key names given in each task.
- Only use Tailwind color/spacing tokens already defined in `tailwind.config.js`. This plan reuses the exact `iconBg`/`iconColor` pairs already proven on the Dashboard/Tables pages' `MetricCard` usages — do not substitute different token names.
- Commit messages end with:
  ```
  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
  ```

---

### Task 1: KPI cards

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.menu` and `en.menu`)

**Interfaces:**
- Consumes: `MetricCard` (`@/components/dashboard/metric-card`); `useOrders()` (already exists, returns `{ orders, ... }`).
- Produces: a `todaysQuantityByDishId: Map<string, number>` local variable in `page.tsx` that Task 3 (sort) consumes for its "bán chạy nhất" sort option. A `bestsellerToday: { name: string; quantity: number } | null` local variable used only within this task.

- [ ] **Step 1: Add i18n keys**

In `src/lib/i18n/dictionaries.ts`, add to `vi.menu` (before its closing brace, currently ending `dishNotFound: 'Không tìm thấy món ăn',\n  },`):

```ts
    totalDishes: 'Tổng số món',
    availableDishes: 'Đang phục vụ',
    unavailableDishes: 'Tạm hết món',
    bestsellerToday: 'Món bán chạy nhất',
    bestsellerCallsToday: '{{count}} lượt gọi hôm nay',
    noBestsellerYet: 'Chưa có đơn hàng hôm nay',
```

Add the matching keys to `en.menu` (before its closing brace):

```ts
    totalDishes: 'Total dishes',
    availableDishes: 'Available',
    unavailableDishes: 'Unavailable',
    bestsellerToday: 'Bestseller today',
    bestsellerCallsToday: '{{count}} orders today',
    noBestsellerYet: 'No orders yet today',
```

- [ ] **Step 2: Compute KPI values in `src/app/dashboard/menu/page.tsx`**

Read the current file first. Add imports:

```ts
import { useOrders } from '@/lib/hooks/use-orders';
import { MetricCard } from '@/components/dashboard/metric-card';
```

Inside the component, add `useOrders()` alongside the existing `useMenus()` call:

```ts
  const { orders } = useOrders();
```

Add derived values (placement: anywhere before the JSX `return`, e.g. right after the existing `filtered` memo):

```ts
  const availableCount = useMemo(() => menus.filter((m) => m.available).length, [menus]);
  const unavailableCount = menus.length - availableCount;
  const availablePercent = menus.length > 0 ? Math.round((availableCount / menus.length) * 100) : 0;

  const todaysOrders = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.createdAt >= start);
  }, [orders]);

  const todaysQuantityByDishId = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of todaysOrders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.items) {
        map.set(item.dishId, (map.get(item.dishId) || 0) + item.quantity);
      }
    }
    return map;
  }, [todaysOrders]);

  const bestsellerToday = useMemo(() => {
    let topDishId: string | null = null;
    let topQuantity = 0;
    for (const [dishId, quantity] of todaysQuantityByDishId) {
      if (quantity > topQuantity) {
        topDishId = dishId;
        topQuantity = quantity;
      }
    }
    if (!topDishId) return null;
    const dish = menus.find((m) => m.id === topDishId);
    return dish ? { name: dish.name, quantity: topQuantity } : null;
  }, [todaysQuantityByDishId, menus]);
```

- [ ] **Step 3: Render the 4 KPI cards**

Insert this block in the JSX right after the existing `<header>...</header>` block and before the `{importSummary && ...}` block:

```tsx
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label={t('menu.totalDishes')}
          value={String(menus.length)}
          icon="restaurant_menu"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
        />
        <MetricCard
          label={t('menu.availableDishes')}
          value={`${availableCount} (${availablePercent}%)`}
          icon="check_circle"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
        />
        <MetricCard
          label={t('menu.unavailableDishes')}
          value={String(unavailableCount)}
          icon="remove_shopping_cart"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
        />
        <MetricCard
          label={t('menu.bestsellerToday')}
          value={bestsellerToday ? bestsellerToday.name : '—'}
          icon="local_fire_department"
          iconBg="bg-surface-container-highest"
          iconColor="text-on-surface-variant"
          footer={
            <p className="text-label-sm text-on-surface-variant mt-1">
              {bestsellerToday
                ? t('menu.bestsellerCallsToday', { count: bestsellerToday.quantity })
                : t('menu.noBestsellerYet')}
            </p>
          }
        />
      </div>
```

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: with zero orders placed today, the bestseller card shows "—" and the "Chưa có đơn hàng hôm nay" footer (not `NaN`/undefined-name crashes); `availablePercent` is `0` when `menus.length === 0` (not `NaN`).

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/menu/page.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 6 new menu.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real KPI cards to menu page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 2: Bestseller badge on menu list rows/cards

**Files:**
- Modify: `src/components/menu/menu-table.tsx`
- Modify: `src/components/menu/menu-card-grid.tsx`
- Modify: `src/app/dashboard/menu/page.tsx`

**Interfaces:**
- Consumes: `getTopSellingDishIds` (`@/lib/get-top-selling-dish-ids`, already exists, unchanged); `todaysOrders` (produced by Task 1, already in `page.tsx`).
- Produces: `bestsellerDishIds?: Set<string>` prop on both `MenuTable` and `MenuCardGrid` that Task 5 must preserve when adding selection props.

- [ ] **Step 1: Compute the badge set in `src/app/dashboard/menu/page.tsx`**

Read the current file first (Task 1 already added `todaysOrders`). Add the import:

```ts
import { getTopSellingDishIds } from '@/lib/get-top-selling-dish-ids';
```

Add the derived value near the other `useMemo`s:

```ts
  const bestsellerDishIds = useMemo(() => getTopSellingDishIds(todaysOrders, 3), [todaysOrders]);
```

Pass it to both existing render calls:

```tsx
      <MenuTable items={filtered} bestsellerDishIds={bestsellerDishIds} />
      <MenuCardGrid items={filtered} bestsellerDishIds={bestsellerDishIds} />
```

- [ ] **Step 2: Accept and render the badge in `src/components/menu/menu-table.tsx`**

Add `bestsellerDishIds?: Set<string>` to the props type:

```ts
export function MenuTable({ items, bestsellerDishIds }: { items: MenuItem[]; bestsellerDishIds?: Set<string> }) {
```

Inside the first `<td>` (item details cell), right before the existing `<p className="font-label-md text-label-md text-text-main">{item.name}</p>`, add:

```tsx
                    {bestsellerDishIds?.has(item.id) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-md bg-primary text-on-primary font-label-sm text-label-sm">
                        <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                        {t('orders.bestsellerBadge')}
                      </span>
                    )}
```

(This reuses the existing `orders.bestsellerBadge` key — "Bán chạy" / "Bestseller" — already shipped for the Orders page; no new key needed. `t` is already available via the existing `useLanguage()` call in this file.)

- [ ] **Step 3: Accept and render the badge in `src/components/menu/menu-card-grid.tsx`**

Add `bestsellerDishIds?: Set<string>` to the props type:

```ts
export function MenuCardGrid({ items, bestsellerDishIds }: { items: MenuItem[]; bestsellerDishIds?: Set<string> }) {
```

Inside the card's image `<div className="h-28 bg-surface-container-low relative">`, add the badge in the currently-unused bottom-left corner (top-left is the delete button, top-right is the price — both already occupied):

```tsx
              {bestsellerDishIds?.has(item.id) && (
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-primary text-on-primary font-label-sm text-label-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                  {t('orders.bestsellerBadge')}
                </span>
              )}
```

Place it as a sibling before or after the existing `{item.image && (...)}` block — exact ordering within the div doesn't matter since it's absolutely positioned.

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: a dish with zero sales today shows no badge; the top 3 dishes by today's quantity (across all categories, not just the currently-filtered category) show the badge in both the table and card views.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/menu/page.tsx src/components/menu/menu-table.tsx src/components/menu/menu-card-grid.tsx
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real bestseller badge to menu list rows and cards

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 3: Search + sort

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.menu` and `en.menu`)

**Interfaces:**
- Consumes: `todaysQuantityByDishId` (produced by Task 1); `filtered` (the existing category-filtered list already in `page.tsx`).
- Produces: a `sorted` local variable that Task 4 (price filter) will rewire to depend on its own new `priceFiltered` variable instead of `searched` directly, and that Task 5 (bulk select) will pass to `<MenuTable>`/`<MenuCardGrid>` alongside new selection props.

- [ ] **Step 1: Add i18n keys**

`vi.menu`: `searchPlaceholder: 'Tìm món ăn...',`, `sortNewest: 'Mới nhất',`, `sortBestseller: 'Bán chạy nhất',`, `sortPriceAsc: 'Giá tăng dần',`, `sortPriceDesc: 'Giá giảm dần',`

`en.menu`: `searchPlaceholder: 'Search dishes...',`, `sortNewest: 'Newest',`, `sortBestseller: 'Bestselling',`, `sortPriceAsc: 'Price: low to high',`, `sortPriceDesc: 'Price: high to low',`

- [ ] **Step 2: Add search + sort state and derived lists in `src/app/dashboard/menu/page.tsx`**

Read the current file first (Task 1 and Task 2 already added KPI/badge computations — preserve them).

Add state after the existing `category` state:

```ts
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'bestseller' | 'price-asc' | 'price-desc'>('newest');
```

Add derived values right after the existing `filtered` memo:

```ts
  const normalizedSearch = search.trim().toLowerCase();
  const searched = useMemo(
    () => (normalizedSearch === '' ? filtered : filtered.filter((m) => m.name.toLowerCase().includes(normalizedSearch))),
    [filtered, normalizedSearch]
  );

  const sorted = useMemo(() => {
    const list = [...searched];
    switch (sort) {
      case 'bestseller':
        return list.sort((a, b) => {
          const diff = (todaysQuantityByDishId.get(b.id) ?? 0) - (todaysQuantityByDishId.get(a.id) ?? 0);
          return diff !== 0 ? diff : a.name.localeCompare(b.name);
        });
      case 'price-asc':
        return list.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return list.sort((a, b) => b.price - a.price);
      case 'newest':
      default:
        return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
  }, [searched, sort, todaysQuantityByDishId]);
```

- [ ] **Step 3: Render the search input and sort dropdown**

Insert this block right after the existing category-tabs `<div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex items-center gap-2 overflow-x-auto no-scrollbar">...</div>` block:

```tsx
      <div className="flex flex-col md:flex-row gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          type="text"
          placeholder={t('menu.searchPlaceholder')}
          className="flex-1 px-4 py-2 bg-surface-container-low border border-border-subtle rounded-lg text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="px-4 py-2 bg-surface-container-low border border-border-subtle rounded-lg text-body-md"
        >
          <option value="newest">{t('menu.sortNewest')}</option>
          <option value="bestseller">{t('menu.sortBestseller')}</option>
          <option value="price-asc">{t('menu.sortPriceAsc')}</option>
          <option value="price-desc">{t('menu.sortPriceDesc')}</option>
        </select>
      </div>
```

- [ ] **Step 4: Update the render calls to use `sorted` instead of `filtered`**

Change:
```tsx
      <MenuTable items={filtered} bestsellerDishIds={bestsellerDishIds} />
      <MenuCardGrid items={filtered} bestsellerDishIds={bestsellerDishIds} />
```
to:
```tsx
      <MenuTable items={sorted} bestsellerDishIds={bestsellerDishIds} />
      <MenuCardGrid items={sorted} bestsellerDishIds={bestsellerDishIds} />
```

- [ ] **Step 5: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: searching narrows the category-filtered list by name substring (case-insensitive); each sort option produces a stable, correctly-ordered list; switching category, search, and sort together compose correctly (search/sort apply on top of the category filter, not instead of it).

- [ ] **Step 6: Commit**

```bash
git add src/app/dashboard/menu/page.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 5 new menu.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real search and sort to menu page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 4: Real (non-fabricated) price-range filter

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.menu` and `en.menu`)

**Interfaces:**
- Consumes: `searched` (produced by Task 3); `menus` (the raw, unfiltered list — buckets are computed from the FULL menu, not the currently-filtered subset, so the bucket boundaries stay stable as the user filters/searches).
- Produces: rewires Task 3's `sorted` memo to depend on a new `priceFiltered` variable instead of `searched` directly.

- [ ] **Step 1: Add i18n keys**

`vi.menu`: `priceFilterAll: 'Tất cả mức giá',`, `priceFilterUnder: 'Dưới {{amount}}đ',`, `priceFilterRange: '{{low}} - {{high}}đ',`, `priceFilterOver: 'Trên {{amount}}đ',`

`en.menu`: `priceFilterAll: 'All prices',`, `priceFilterUnder: 'Under {{amount}}đ',`, `priceFilterRange: '{{low}} - {{high}}đ',`, `priceFilterOver: 'Over {{amount}}đ',`

- [ ] **Step 2: Compute real price buckets in `src/app/dashboard/menu/page.tsx`**

Read the current file first (Task 3 already added `search`/`sort` state and the `searched`/`sorted` memos — preserve them).

Add derived values right after the `searched` memo (before `sorted`):

```ts
  const priceRange = useMemo(() => {
    if (menus.length === 0) return null;
    const prices = menus.map((m) => m.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (min === max) return null;
    const step = (max - min) / 3;
    return { min, low: Math.round(min + step), high: Math.round(min + step * 2), max };
  }, [menus]);

  const [priceBucket, setPriceBucket] = useState<'all' | 'low' | 'mid' | 'high'>('all');

  const priceFiltered = useMemo(() => {
    if (!priceRange || priceBucket === 'all') return searched;
    return searched.filter((m) => {
      if (priceBucket === 'low') return m.price <= priceRange.low;
      if (priceBucket === 'mid') return m.price > priceRange.low && m.price <= priceRange.high;
      return m.price > priceRange.high;
    });
  }, [searched, priceBucket, priceRange]);
```

Update the existing `sorted` memo's first line and dependency array to use `priceFiltered` instead of `searched`:

```ts
  const sorted = useMemo(() => {
    const list = [...priceFiltered];
    switch (sort) {
```
(only the `[...searched]` → `[...priceFiltered]` line changes; the `switch` body stays exactly as Task 3 wrote it)
```ts
  }, [priceFiltered, sort, todaysQuantityByDishId]);
```

- [ ] **Step 3: Render the price-filter chips**

Insert this block right after the search/sort row added by Task 3, only when `priceRange` is non-null:

```tsx
      {priceRange && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setPriceBucket('all')}
            className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${priceBucket === 'all' ? 'bg-on-surface text-surface' : 'bg-surface-card border border-border-subtle text-on-surface-variant'}`}
          >
            {t('menu.priceFilterAll')}
          </button>
          <button
            onClick={() => setPriceBucket('low')}
            className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${priceBucket === 'low' ? 'bg-on-surface text-surface' : 'bg-surface-card border border-border-subtle text-on-surface-variant'}`}
          >
            {t('menu.priceFilterUnder', { amount: priceRange.low.toLocaleString() })}
          </button>
          <button
            onClick={() => setPriceBucket('mid')}
            className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${priceBucket === 'mid' ? 'bg-on-surface text-surface' : 'bg-surface-card border border-border-subtle text-on-surface-variant'}`}
          >
            {t('menu.priceFilterRange', { low: priceRange.low.toLocaleString(), high: priceRange.high.toLocaleString() })}
          </button>
          <button
            onClick={() => setPriceBucket('high')}
            className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${priceBucket === 'high' ? 'bg-on-surface text-surface' : 'bg-surface-card border border-border-subtle text-on-surface-variant'}`}
          >
            {t('menu.priceFilterOver', { amount: priceRange.high.toLocaleString() })}
          </button>
        </div>
      )}
```

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: with every menu item priced identically, `priceRange` is `null` and the filter row doesn't render at all; otherwise the 3 buckets partition `[min, max]` into thirds computed from real data, and selecting a bucket narrows the (already category+search-filtered) list correctly before sorting.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/menu/page.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 4 new menu.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add real price-range filter with computed buckets to menu page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```

---

### Task 5: Bulk select + bulk enable/disable

**Files:**
- Modify: `src/app/dashboard/menu/page.tsx`
- Modify: `src/components/menu/menu-table.tsx`
- Modify: `src/components/menu/menu-card-grid.tsx`
- Modify: `src/lib/i18n/dictionaries.ts` (add keys to both `vi.menu` and `en.menu`)

**Interfaces:**
- Consumes: `sorted` (produced by Task 3/4, the final filtered+sorted list); `updateMenu` (already exists on `useMenus()`, not yet destructured in `page.tsx`).
- Produces: nothing consumed by later tasks — this is the final task in the plan.

- [ ] **Step 1: Add i18n keys**

`vi.menu`: `selectMode: 'Chọn nhiều',`, `selectCancel: 'Hủy',`, `bulkEnable: 'Bật còn hàng',`, `bulkDisable: 'Tắt còn hàng',`, `bulkSelectedCount: 'Đã chọn {{count}} món',`

`en.menu`: `selectMode: 'Select multiple',`, `selectCancel: 'Cancel',`, `bulkEnable: 'Mark available',`, `bulkDisable: 'Mark unavailable',`, `bulkSelectedCount: '{{count}} selected',`

- [ ] **Step 2: Add selection state to `src/app/dashboard/menu/page.tsx`**

Read the current file first (Tasks 1-4 already added KPI cards, badges, search/sort, and the price filter — preserve all of that).

Update the existing `useMenus()` destructure to include `updateMenu`:

```ts
  const { menus, loading, error, addMenu, updateMenu } = useMenus();
```

Add state after the existing `priceBucket` state:

```ts
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
```

Add handler functions near the existing `handleImport`:

```ts
  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleBulkSetAvailable = async (available: boolean) => {
    setBulkUpdating(true);
    try {
      await Promise.all(selectedIds.map((id) => updateMenu(id, { available })));
      exitSelectionMode();
    } finally {
      setBulkUpdating(false);
    }
  };
```

- [ ] **Step 3: Render the selection-mode toggle and bulk action bar**

In the existing `<header>` block, inside the `<div className="hidden md:flex items-center gap-2">` container, add a toggle button before the existing "Nhập Excel" button:

```tsx
          <button
            onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
            className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base"
          >
            {selectionMode ? t('menu.selectCancel') : t('menu.selectMode')}
          </button>
```

Render the bulk action bar right after the price-filter block (Task 4), only when at least one item is selected:

```tsx
      {selectionMode && selectedIds.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex items-center justify-between gap-4 z-50">
          <span className="font-label-md text-label-md text-on-surface-variant">
            {t('menu.bulkSelectedCount', { count: selectedIds.length })}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => handleBulkSetAvailable(true)}
              disabled={bulkUpdating}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md disabled:opacity-50"
            >
              {t('menu.bulkEnable')}
            </button>
            <button
              onClick={() => handleBulkSetAvailable(false)}
              disabled={bulkUpdating}
              className="px-4 py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md disabled:opacity-50"
            >
              {t('menu.bulkDisable')}
            </button>
          </div>
        </div>
      )}
```

Update the final render calls to pass the new selection props:

```tsx
      <MenuTable
        items={sorted}
        bestsellerDishIds={bestsellerDishIds}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
      />
      <MenuCardGrid
        items={sorted}
        bestsellerDishIds={bestsellerDishIds}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
      />
```

- [ ] **Step 4: Wire selection into `src/components/menu/menu-table.tsx`**

Add the new required props to the type (preserve the existing `bestsellerDishIds?` optional prop from Task 2):

```ts
export function MenuTable({
  items,
  bestsellerDishIds,
  selectionMode,
  selectedIds,
  onToggleSelect,
}: {
  items: MenuItem[];
  bestsellerDishIds?: Set<string>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}) {
```

In the `<thead>`'s `<tr>`, add a checkbox header cell as the FIRST child, conditionally:

```tsx
            {selectionMode && <th className="px-6 py-4 w-10"></th>}
```

In the `<tbody>`'s row map, add a matching checkbox cell as the FIRST child of each `<tr>`, conditionally:

```tsx
              {selectionMode && (
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => onToggleSelect(item.id)}
                    className="w-5 h-5"
                  />
                </td>
              )}
```

- [ ] **Step 5: Wire selection into `src/components/menu/menu-card-grid.tsx`**

Add the new required props to the type (preserve `bestsellerDishIds?` from Task 2):

```ts
export function MenuCardGrid({
  items,
  bestsellerDishIds,
  selectionMode,
  selectedIds,
  onToggleSelect,
}: {
  items: MenuItem[];
  bestsellerDishIds?: Set<string>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}) {
```

Restructure the render to conditionally wrap in a selection-toggle `div` instead of the navigation `Link` when `selectionMode` is active, and swap the delete button for a checkbox in that mode. Read the current file first (Task 2 already added the bestseller badge at `bottom-2 left-2`) — the checkbox goes in the OTHER unused corner, `bottom-2 right-2`, so it never collides with the badge. Replace the entire `return` statement's `items.map(...)` body with:

```tsx
      {items.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        const cardInner = (
          <div
            className={`bg-surface-card rounded-xl border border-border-subtle overflow-hidden ${!item.available ? 'opacity-70' : ''} ${isSelected ? 'ring-4 ring-primary' : ''}`}
          >
            <div className="h-28 bg-surface-container-low relative">
              {bestsellerDishIds?.has(item.id) && (
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-primary text-on-primary font-label-sm text-label-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                  {t('orders.bestsellerBadge')}
                </span>
              )}
              {item.image && (
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute top-2 right-2 bg-background/90 px-2 py-1 rounded text-label-sm font-bold text-primary">
                {item.price.toLocaleString()}đ
              </div>
              {selectionMode ? (
                <input
                  type="checkbox"
                  checked={isSelected}
                  readOnly
                  className="absolute bottom-2 right-2 w-5 h-5"
                />
              ) : (
                <button
                  onClick={(e) => handleDelete(e, item)}
                  className="absolute top-2 left-2 w-8 h-8 rounded-full bg-background/90 flex items-center justify-center text-error"
                  aria-label={t('menu.deleteAriaLabel', { name: item.name })}
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              )}
            </div>
            <div className="p-3">
              <p className="font-headline text-headline-sm line-clamp-2">{item.name}</p>
              <p className="text-body-sm text-on-surface-variant line-clamp-2">{item.category}</p>
            </div>
          </div>
        );

        return selectionMode ? (
          <div key={item.id} onClick={() => onToggleSelect(item.id)} className="cursor-pointer">
            {cardInner}
          </div>
        ) : (
          <Link key={item.id} href={`/dashboard/menu/${item.id}`}>
            {cardInner}
          </Link>
        );
      })}
```

Keep the existing `handleDelete` function and the outer `<div className="md:hidden grid ...">` wrapper unchanged — only the inner `items.map(...)` body changes.

- [ ] **Step 6: Verify**

Run `npx tsc --noEmit` and `npm run lint`. Trace: entering selection mode replaces per-card delete buttons with checkboxes and disables card navigation (clicking toggles selection instead of navigating to the edit page); the bulk action bar only appears with 1+ selected; "Bật còn hàng"/"Tắt còn hàng" correctly calls `updateMenu` for every selected id and the KPI cards (Task 1) update live afterward since they're derived from the same `menus` subscription; exiting selection mode clears `selectedIds`.

- [ ] **Step 7: Commit**

```bash
git add src/app/dashboard/menu/page.tsx src/components/menu/menu-table.tsx src/components/menu/menu-card-grid.tsx
git status --porcelain
git add -p src/lib/i18n/dictionaries.ts   # select ONLY the 5 new menu.* hunks (vi + en) from Step 1
git status --porcelain
git commit -m "$(cat <<'EOF'
feat: add bulk select and bulk availability toggle to menu page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JWvcf9jk7gGmppJgPctzYp
EOF
)"
```
