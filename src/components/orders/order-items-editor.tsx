'use client';

import { useState, useMemo } from 'react';
import { Order } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useCart } from '@/lib/hooks/use-cart';
import { useLanguage } from '@/lib/hooks/use-language';
import { MenuBrowseGrid } from './menu-browse-grid';
import { CategoryTabs } from './category-tabs';

export function OrderItemsEditor({
  order,
  onSave,
  onCancel,
}: {
  order: Order;
  onSave: (items: Order['items'], total: number) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const { menus, loading: menusLoading } = useMenus();
  const cart = useCart(order.items);
  const [category, setCategory] = useState('All');
  const [saving, setSaving] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of menus) {
      if (!m.available) continue;
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [menus]);
  const visibleItems = useMemo(
    () => menus.filter((m) => m.available && (category === 'All' || m.category === category)),
    [menus, category]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(cart.items, cart.total);
    } finally {
      setSaving(false);
    }
  };

  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">{t('orders.loadingMenu')}</div>;
  }

  return (
    <div className="pb-32">
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <button
          onClick={onCancel}
          className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface font-label-md text-label-md mb-4"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          {t('common.back')}
        </button>
        <h1 className="font-headline-lg text-headline-lg mb-4">{t('orders.editOrder')}</h1>
        <CategoryTabs
          categories={categoryCounts}
          active={category}
          onChange={setCategory}
          allLabel="All"
          allCount={menus.filter((m) => m.available).length}
        />
      </div>

      <div className="px-gutter-mobile md:px-gutter-desktop">
        <MenuBrowseGrid items={visibleItems} onAdd={(item) => cart.addItem(item)} />
      </div>

      <div className="p-gutter-mobile md:p-gutter-desktop space-y-stack-default mt-4">
        <h2 className="font-headline-md text-headline-md">{t('orders.currentItems')}</h2>
        {cart.items.length === 0 && <p className="text-text-muted">{t('orders.noItemsYet')}</p>}
        {cart.items.map((item) => (
          <div key={item.dishId} className="flex justify-between items-center border-b border-border-subtle pb-3">
            <div className="flex-1">
              <p className="font-label-md text-label-md">{item.dishName}</p>
              <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => cart.updateQuantity(item.dishId, item.quantity - 1)}
                className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
              >
                −
              </button>
              <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
              <button
                onClick={() => cart.updateQuantity(item.dishId, item.quantity + 1)}
                className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
              >
                +
              </button>
              <button onClick={() => cart.removeItem(item.dishId)} className="text-error ml-2">
                <span className="material-symbols-outlined text-[20px]">delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex items-center justify-between gap-4 z-50">
        <div>
          <p className="text-label-sm text-text-muted">{t('orders.total')}</p>
          <p className="font-headline-md text-headline-md">{cart.total.toLocaleString()}đ</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || cart.items.length === 0}
          className="tap-target flex-1 max-w-xs bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          {saving ? t('orders.savingChanges') : t('orders.saveChanges')}
        </button>
      </div>
    </div>
  );
}
