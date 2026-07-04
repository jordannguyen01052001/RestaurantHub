'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useMenus } from '@/lib/hooks/use-menus';
import { useTables } from '@/lib/hooks/use-tables';
import { useCart } from '@/lib/hooks/use-cart';
import { useOrders } from '@/lib/hooks/use-orders';
import { CategoryTabs } from '@/components/orders/category-tabs';
import { MenuBrowseGrid } from '@/components/orders/menu-browse-grid';
import { CartSummaryBar } from '@/components/orders/cart-summary-bar';
import { CartDrawer } from '@/components/orders/cart-drawer';

export default function OrdersPage() {
  const { menus, loading: menusLoading } = useMenus();
  const { tables } = useTables();
  const cart = useCart();
  const { createNewOrder } = useOrders();
  const router = useRouter();

  const [category, setCategory] = useState('All');
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const visibleItems = useMemo(
    () => menus.filter((m) => m.available && (category === 'All' || m.category === category)),
    [menus, category]
  );

  const handleSubmit = async (tableId: string | null, notes: string) => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const orderId = await createNewOrder(cart.items, cart.total, tableId, table?.label || null, notes);
      cart.clear();
      setCartOpen(false);
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">Loading menu...</div>;
  }

  return (
    <div className="pb-32">
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg mb-4">
          New Order
        </h1>
        <CategoryTabs categories={categories} active={category} onChange={setCategory} />
      </div>

      <div className="px-gutter-mobile md:px-gutter-desktop">
        <MenuBrowseGrid items={visibleItems} onAdd={(item) => cart.addItem(item)} />
      </div>

      <CartSummaryBar itemCount={cart.itemCount} total={cart.total} onViewCart={() => setCartOpen(true)} />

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
