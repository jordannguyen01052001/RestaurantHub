'use client';

import { useState, useMemo } from 'react';
import { Order } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useCart } from '@/lib/hooks/use-cart';
import { useLanguage } from '@/lib/hooks/use-language';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { MenuBrowseGrid } from './menu-browse-grid';
import { CategoryTabs } from './category-tabs';

export function OrderItemsEditor({
  order,
  onSave,
  onCancel,
}: {
  order: Order;
  onSave: (items: Order['items'], total: number, subtotal?: number, taxAmount?: number) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const { menus, loading: menusLoading } = useMenus();
  const cart = useCart(order.items);
  const { restaurant } = useRestaurantSettings();
  const [category, setCategory] = useState('All');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const vatRatePercent = restaurant?.settings.vatRatePercent;
  const hasVat = order.taxAmount != null;
  const taxAmount = hasVat && vatRatePercent ? Math.round(cart.total * (vatRatePercent / 100)) : undefined;
  const subtotal = taxAmount !== undefined ? cart.total : undefined;
  const grandTotal = taxAmount !== undefined ? cart.total + taxAmount : cart.total;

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
    setSaveError(null);
    try {
      await onSave(cart.items, grandTotal, subtotal, taxAmount);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t('orders.saveChangesFailed'));
    } finally {
      setSaving(false);
    }
  };

  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">{t('orders.loadingMenu')}</div>;
  }

  return (
    <div className="pb-48 md:pb-32">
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
        <MenuBrowseGrid items={visibleItems} onAdd={(item, notes) => cart.addItem(item, 1, notes)} />
      </div>

      <div className="p-gutter-mobile md:p-gutter-desktop space-y-stack-default mt-4">
        <h2 className="font-headline-md text-headline-md">{t('orders.currentItems')}</h2>
        {cart.items.length === 0 && <p className="text-text-muted">{t('orders.noItemsYet')}</p>}
        {cart.items.map((item) => (
          <div key={`${item.dishId}-${item.notes || ''}`} className="flex flex-col gap-1.5 border-b border-border-subtle pb-3">
            <div className="flex justify-between items-center">
              <div className="flex-1">
                <p className="font-label-md text-label-md">{item.dishName}</p>
                <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => cart.updateQuantity(item.dishId, item.quantity - 1, item.notes)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  −
                </button>
                <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
                <button
                  onClick={() => cart.updateQuantity(item.dishId, item.quantity + 1, item.notes)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  +
                </button>
                <button onClick={() => cart.removeItem(item.dishId, item.notes)} className="text-error ml-2">
                  <span className="material-symbols-outlined text-[20px]">delete</span>
                </button>
              </div>
            </div>
            {item.notes && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-highest text-on-surface-variant text-body-sm w-fit">
                <span className="material-symbols-outlined text-[14px]">edit_note</span>
                <span className="truncate max-w-[200px]">{item.notes}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="fixed bottom-16 md:bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex flex-col gap-2 z-[60]">
        {saveError && <p className="text-error text-label-md">{saveError}</p>}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-label-sm text-text-muted">{t('orders.total')}</p>
            <p className="font-headline-md text-headline-md">{grandTotal.toLocaleString()}đ</p>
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
    </div>
  );
}
