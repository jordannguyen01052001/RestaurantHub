'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMenus } from '@/lib/hooks/use-menus';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useLanguage } from '@/lib/hooks/use-language';
import { AccessDenied } from '@/components/common/access-denied';
import { MetricCard } from '@/components/dashboard/metric-card';
import { CategoryTabs } from '@/components/orders/category-tabs';

// Status Tints reused from the design system's table-status badges. Only "In stock" /
// "Out of stock" are derived here — MenuItem only tracks a boolean `available` flag today.
// The "Low stock" tint is defined for when real currentStock/minimumStock tracking lands
// (see InventoryItem in src/lib/types/menu.ts, not yet wired to any hook or data source).
function StockBadge({ available, label }: { available: boolean; label: string }) {
  const className = available
    ? 'bg-[#EDF7EE] text-[#2F6E4A] border border-[#2F6E4A]'
    : 'bg-[#FDF1EB] text-[#D9531E] border border-[#D9531E]';
  return (
    <span className={`font-label-sm text-label-sm px-2.5 py-1 rounded-full ${className}`}>
      {label}
    </span>
  );
}

export default function InventoryPage() {
  const { canManage } = useRestaurant();
  const { menus, loading } = useMenus();
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of menus) {
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [menus]);
  const normalizedSearch = search.trim().toLowerCase();
  const visibleItems = useMemo(
    () =>
      menus.filter(
        (m) =>
          (category === 'All' || m.category === category) &&
          (normalizedSearch === '' || m.name.toLowerCase().includes(normalizedSearch))
      ),
    [menus, category, normalizedSearch]
  );

  const outOfStockCount = useMemo(() => menus.filter((m) => !m.available).length, [menus]);

  if (!canManage) return <AccessDenied message="Inventory is available to managers and admins only." />;
  if (loading) return <div className="text-center py-12 text-text-muted">{t('common.loading')}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <div>
        <h1 className="font-headline-lg text-headline-lg">{t('nav.inventory')}</h1>
        <p className="text-text-muted mt-1">
          {t('inventory.descriptionPrefix')}{' '}
          <Link href="/dashboard/menu" className="text-primary underline">{t('menu.title')}</Link>{' '}
          {t('inventory.descriptionSuffix')}
        </p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-menu-grid">
        <MetricCard
          label={language === 'vi' ? 'Tổng mặt hàng' : 'Total Items'}
          value={String(menus.length)}
          icon="inventory_2"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
        />
        <MetricCard
          label={language === 'vi' ? 'Hết hàng' : 'Out of Stock'}
          value={String(outOfStockCount)}
          icon="warning"
          iconBg="bg-error-container"
          iconColor="text-error"
        />
      </section>

      <div className="space-y-3">
        <div className="relative w-full max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="text"
            placeholder={language === 'vi' ? 'Tìm nguyên liệu...' : 'Search ingredients...'}
            className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <CategoryTabs
          categories={categoryCounts}
          active={category}
          onChange={setCategory}
          allLabel="All"
          allCount={menus.length}
        />
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-lg divide-y divide-border-subtle overflow-hidden">
        {visibleItems.length === 0 ? (
          <p className="text-center text-text-muted py-12">
            {language === 'vi' ? 'Không tìm thấy nguyên liệu phù hợp.' : 'No ingredients match your search.'}
          </p>
        ) : (
          visibleItems.map((m) => (
            <div key={m.id} className="flex justify-between items-center px-6 py-4 gap-4">
              <div className="flex flex-col min-w-0">
                <span className="font-label-md text-label-md truncate">{m.name}</span>
                <span className="text-label-sm text-on-surface-variant">{m.category}</span>
              </div>
              <StockBadge
                available={m.available}
                label={m.available ? t('inventory.available') : t('inventory.unavailable')}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
