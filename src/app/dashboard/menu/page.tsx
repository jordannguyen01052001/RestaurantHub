'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useMenus } from '@/lib/hooks/use-menus';
import { useOrders } from '@/lib/hooks/use-orders';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useLanguage } from '@/lib/hooks/use-language';
import { MenuTable } from '@/components/menu/menu-table';
import { MenuCardGrid } from '@/components/menu/menu-card-grid';
import { DishForm } from '@/components/menu/dish-form';
import { AccessDenied } from '@/components/common/access-denied';
import { MetricCard } from '@/components/dashboard/metric-card';
import { parseMenuImportFile } from '@/lib/excel-import';
import { getTopSellingDishIds } from '@/lib/get-top-selling-dish-ids';

export default function MenuPage() {
  const { t } = useLanguage();
  const { canManage } = useRestaurant();
  const { menus, loading, error, addMenu, updateMenu } = useMenus();
  const { orders } = useOrders();
  const [category, setCategory] = useState('All Items');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'bestseller' | 'price-asc' | 'price-desc'>('newest');
  const [showForm, setShowForm] = useState(false);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const filtered = useMemo(
    () => (category === 'All Items' ? menus : menus.filter((m) => m.category === category)),
    [menus, category]
  );

  const normalizedSearch = search.trim().toLowerCase();
  const searched = useMemo(
    () => (normalizedSearch === '' ? filtered : filtered.filter((m) => m.name.toLowerCase().includes(normalizedSearch))),
    [filtered, normalizedSearch]
  );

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
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const priceFiltered = useMemo(() => {
    if (!priceRange || priceBucket === 'all') return searched;
    return searched.filter((m) => {
      if (priceBucket === 'low') return m.price <= priceRange.low;
      if (priceBucket === 'mid') return m.price > priceRange.low && m.price <= priceRange.high;
      return m.price > priceRange.high;
    });
  }, [searched, priceBucket, priceRange]);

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

  const bestsellerDishIds = useMemo(() => getTopSellingDishIds(todaysOrders, 3), [todaysOrders]);

  const sorted = useMemo(() => {
    const list = [...priceFiltered];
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
  }, [priceFiltered, sort, todaysQuantityByDishId]);

  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => sorted.some((m) => m.id === id)));
  }, [sorted]);

  const handleAdd = async (data: { name: string; category: string; price: number; description: string; image: string }) => {
    setAdding(true);
    try {
      await addMenu(data.name, data.category, data.price, data.description, data.image);
      setShowForm(false);
    } finally {
      setAdding(false);
    }
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    setImportSummary(null);
    try {
      const { valid, errorCount } = await parseMenuImportFile(file);
      for (const row of valid) {
        await addMenu(row.name, row.category, row.price, row.description, row.image, row.available);
      }
      setImportSummary(`${valid.length} món đã import, ${errorCount} dòng lỗi.`);
    } catch (err) {
      setImportSummary(`Import thất bại: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setImporting(false);
    }
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
    setBulkError(null);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleBulkSetAvailable = async (available: boolean) => {
    setBulkUpdating(true);
    setBulkError(null);
    try {
      await Promise.all(selectedIds.map((id) => updateMenu(id, { available })));
      exitSelectionMode();
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : t('menu.bulkUpdateFailed'));
    } finally {
      setBulkUpdating(false);
    }
  };

  if (!canManage) return <AccessDenied message="Menu management is available to managers and admins only." />;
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

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-mobile">
        <div className="flex items-center justify-between gap-2 md:block">
          <div>
            <h1 className="font-headline-lg text-headline-lg text-text-main">{t('menu.title')}</h1>
            <p className="font-body-md text-body-md text-text-muted">{t('menu.subtitle')}</p>
          </div>
          <button
            onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
            className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base md:hidden"
          >
            {selectionMode ? t('menu.selectCancel') : t('menu.selectMode')}
          </button>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
            className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base"
          >
            {selectionMode ? t('menu.selectCancel') : t('menu.selectMode')}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base disabled:opacity-50"
          >
            <span className="material-symbols-outlined">upload_file</span>
            {importing ? t('menu.importing') : t('menu.importExcel')}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base"
          >
            <span className="material-symbols-outlined">add</span>
            {t('menu.addNewDish')}
          </button>
        </div>
      </header>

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

      {importSummary && (
        <p className="text-body-md text-on-surface-variant bg-surface-container-low rounded-lg px-4 py-3">
          {importSummary}
        </p>
      )}

      <div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {['All Items', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-label-md ${
              category === cat ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-low text-on-surface-variant'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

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

      {selectionMode && selectedIds.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex flex-col gap-2 z-50">
          {bulkError && <p className="text-error text-label-sm">{bulkError}</p>}
          <div className="flex items-center justify-between gap-4">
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
        </div>
      )}

      {showForm && (
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h2 className="font-headline-md text-headline-md mb-4">{t('menu.addNewDish')}</h2>
          <DishForm onSubmit={handleAdd} onCancel={() => setShowForm(false)} loading={adding} />
        </div>
      )}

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

      <button
        onClick={() => setShowForm(true)}
        className="md:hidden fixed bottom-20 right-6 w-14 h-14 rounded-full bg-primary text-on-primary shadow-xl flex items-center justify-center active:scale-90 transition-transform"
      >
        <span className="material-symbols-outlined">add</span>
      </button>
    </div>
  );
}
