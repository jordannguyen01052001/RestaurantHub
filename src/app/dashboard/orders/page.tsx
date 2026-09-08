'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMenus } from '@/lib/hooks/use-menus';
import { useTables } from '@/lib/hooks/use-tables';
import { useCart } from '@/lib/hooks/use-cart';
import { useOrders } from '@/lib/hooks/use-orders';
import { OrderType } from '@/lib/types';
import { CategoryTabs } from '@/components/orders/category-tabs';
import { MenuBrowseGrid } from '@/components/orders/menu-browse-grid';
import { CartSummaryBar } from '@/components/orders/cart-summary-bar';
import { CartDrawer } from '@/components/orders/cart-drawer';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { useLanguage } from '@/lib/hooks/use-language';

export default function OrdersPage() {
  const { menus, loading: menusLoading, error: menusError } = useMenus();
  const { tables } = useTables();
  const cart = useCart();
  const { createNewOrder, orders, error: ordersError } = useOrders();
  const router = useRouter();
  const { t } = useLanguage();

  const [view, setView] = useState<'browse' | 'active'>('browse');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled'),
    [orders]
  );

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const normalizedSearch = search.trim().toLowerCase();
  const visibleItems = useMemo(
    () =>
      menus.filter(
        (m) =>
          m.available &&
          (category === 'All' || m.category === category) &&
          (normalizedSearch === '' || m.name.toLowerCase().includes(normalizedSearch))
      ),
    [menus, category, normalizedSearch]
  );

  const handleSubmit = async (orderType: OrderType, tableId: string | null, notes: string, guestCount?: number) => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const tableIds = table?.groupTableIds ?? (tableId ? [tableId] : null);
      const tableLabel = table?.groupTableIds
        ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
        : table?.label || null;
      const orderId = await createNewOrder(cart.items, cart.total, orderType, tableId, tableLabel, tableIds, notes, guestCount);
      cart.clear();
      setCartOpen(false);
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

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

  return (
    <div className="pb-32">
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <div className="flex items-center justify-between mb-4">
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
        </div>
        {view === 'browse' && (
          <>
            <div className="relative w-full mb-4">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                search
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="text"
                placeholder={t('orders.searchDishesPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </div>
            <CategoryTabs categories={categories} active={category} onChange={setCategory} />
          </>
        )}
      </div>

      {view === 'browse' && (
        <div className="px-gutter-mobile md:px-gutter-desktop">
          <MenuBrowseGrid
            items={visibleItems}
            onAdd={(item) => cart.addItem(item)}
            emptyMessage={normalizedSearch !== '' ? t('orders.noDishesMatchSearch') : undefined}
          />
        </div>
      )}

      {view === 'active' && (
        <div className="px-gutter-mobile md:px-gutter-desktop grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
        </div>
      )}

      {view === 'browse' && (
        <CartSummaryBar itemCount={cart.itemCount} total={cart.total} onViewCart={() => setCartOpen(true)} />
      )}

      {cartOpen && (
        <CartDrawer
          items={cart.items}
          total={cart.total}
          tables={tables}
          onUpdateQuantity={cart.updateQuantity}
          onRemove={cart.removeItem}
          onClose={() => setCartOpen(false)}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}
    </div>
  );
}
