'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMenus } from '@/lib/hooks/use-menus';
import { useTables } from '@/lib/hooks/use-tables';
import { useCart } from '@/lib/hooks/use-cart';
import { useOrders } from '@/lib/hooks/use-orders';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { OrderType } from '@/lib/types';
import { getTopSellingDishIds } from '@/lib/get-top-selling-dish-ids';
import { CategoryTabs } from '@/components/orders/category-tabs';
import { MenuBrowseGrid } from '@/components/orders/menu-browse-grid';
import { CartPanel } from '@/components/orders/cart-panel';
import { MobileCartDrawer } from '@/components/orders/mobile-cart-drawer';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { useLanguage } from '@/lib/hooks/use-language';

export default function OrdersPage() {
  const { menus, loading: menusLoading, error: menusError } = useMenus();
  const { tables } = useTables();
  const cart = useCart();
  const { createNewOrder, orders, error: ordersError } = useOrders();
  const { restaurant } = useRestaurantSettings();
  const router = useRouter();
  const { t } = useLanguage();

  const vatRatePercent = restaurant?.settings.vatRatePercent;
  const taxAmount = vatRatePercent ? Math.round(cart.total * (vatRatePercent / 100)) : undefined;

  const [view, setView] = useState<'browse' | 'active'>('browse');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>('takeout');
  const [tableId, setTableId] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled'),
    [orders]
  );

  const todaysOrders = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.createdAt >= start);
  }, [orders]);
  const bestsellerDishIds = useMemo(() => getTopSellingDishIds(todaysOrders, 3), [todaysOrders]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        document.getElementById('dish-search-input')?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of menus) {
      if (!m.available) continue;
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [menus]);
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

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const tableIds = table?.groupTableIds ?? (tableId ? [tableId] : null);
      const tableLabel = table?.groupTableIds
        ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
        : table?.label || null;
      const parsedGuestCount = guestCount.trim() === '' ? undefined : Number(guestCount);
      const subtotal = taxAmount !== undefined ? cart.total : undefined;
      const grandTotal = taxAmount !== undefined && subtotal !== undefined ? subtotal + taxAmount : cart.total;
      const orderId = await createNewOrder(cart.items, grandTotal, orderType, orderType === 'dine_in' ? tableId : null, tableLabel, tableIds, orderNotes, parsedGuestCount, subtotal, taxAmount);
      cart.clear();
      setOrderType('takeout');
      setTableId('');
      setGuestCount('');
      setOrderNotes('');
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
                id="dish-search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="text"
                placeholder={t('orders.searchDishesPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </div>
            <CategoryTabs
              categories={categoryCounts}
              active={category}
              onChange={setCategory}
              allLabel="All"
              allCount={menus.filter((m) => m.available).length}
            />
          </>
        )}
      </div>

      {view === 'browse' && (
        <div className="px-gutter-mobile md:px-gutter-desktop flex flex-col lg:flex-row gap-gutter-desktop">
          <div className="flex-1 min-w-0">
            <MenuBrowseGrid
              items={visibleItems}
              onAdd={(item, notes) => cart.addItem(item, 1, notes)}
              emptyMessage={normalizedSearch !== '' ? t('orders.noDishesMatchSearch') : undefined}
              bestsellerDishIds={bestsellerDishIds}
            />
          </div>
          <aside className="hidden lg:block lg:w-[400px] shrink-0 cart-desktop-wrapper">
            <div className="sticky top-20">
              <CartPanel
                items={cart.items}
                total={cart.total}
                taxAmount={taxAmount}
                vatRatePercent={vatRatePercent}
                tables={tables}
                orderType={orderType}
                onOrderTypeChange={setOrderType}
                tableId={tableId}
                onTableIdChange={setTableId}
                guestCount={guestCount}
                onGuestCountChange={setGuestCount}
                notes={orderNotes}
                onNotesChange={setOrderNotes}
                onUpdateQuantity={cart.updateQuantity}
                onRemove={cart.removeItem}
                onSubmit={handleSubmit}
                submitting={submitting}
              />
            </div>
          </aside>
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
        <MobileCartDrawer itemCount={cart.itemCount} total={cart.total}>
          <CartPanel
            items={cart.items}
            total={cart.total}
            taxAmount={taxAmount}
            vatRatePercent={vatRatePercent}
            tables={tables}
            orderType={orderType}
            onOrderTypeChange={setOrderType}
            tableId={tableId}
            onTableIdChange={setTableId}
            guestCount={guestCount}
            onGuestCountChange={setGuestCount}
            notes={orderNotes}
            onNotesChange={setOrderNotes}
            onUpdateQuantity={cart.updateQuantity}
            onRemove={cart.removeItem}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        </MobileCartDrawer>
      )}
    </div>
  );
}
