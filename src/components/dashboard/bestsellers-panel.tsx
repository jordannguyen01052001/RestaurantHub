'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { useMenus } from '@/lib/hooks/use-menus';
import { Skeleton } from '@/components/ui/skeleton';

type Aggregate = { dishId: string; dishName: string; quantity: number; revenue: number };

export function BestsellersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const { menus } = useMenus();

  const top = useMemo<Aggregate[]>(() => {
    const byDish = new Map<string, Aggregate>();
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.items) {
        const existing = byDish.get(item.dishId);
        if (existing) {
          existing.quantity += item.quantity;
          existing.revenue += item.totalPrice;
        } else {
          byDish.set(item.dishId, { dishId: item.dishId, dishName: item.dishName, quantity: item.quantity, revenue: item.totalPrice });
        }
      }
    }
    return Array.from(byDish.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 4);
  }, [orders]);

  return (
    <div className="flex flex-col bg-surface-card rounded-xl border border-border-subtle p-6 gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="font-headline text-headline-md text-on-surface">{t('dashboard.bestsellersTitle')}</h3>
        <Link href="/dashboard/menu" className="font-label-md text-label-md text-primary hover:underline flex items-center gap-1">
          {t('dashboard.manageMenu')}
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        </Link>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
        </div>
      ) : top.length === 0 ? (
        <p className="text-center text-text-muted py-8">{t('dashboard.noBestsellers')}</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {top.map((dish, index) => {
            const menuItem = menus.find((m) => m.id === dish.dishId);
            return (
              <div key={dish.dishId} className="flex flex-col bg-surface-container-low rounded-xl p-2 gap-2">
                <div className="relative w-full h-36 rounded-lg overflow-hidden bg-surface-container">
                  {menuItem?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={menuItem.image} alt={dish.dishName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[32px]">restaurant</span>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-primary text-on-primary font-label-sm text-label-sm flex items-center justify-center font-bold">
                    #{index + 1}
                  </span>
                  {menuItem && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-surface/90 backdrop-blur-md font-label-sm text-label-sm font-bold text-primary">
                      {menuItem.price.toLocaleString()}đ
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-headline text-headline-sm text-on-surface line-clamp-1">{dish.dishName}</span>
                  <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                    <span>{t('dashboard.soldCount', { count: dish.quantity })}</span>
                    <span className="text-secondary font-medium">{t('dashboard.revenueLabel', { amount: `${(dish.revenue / 1000).toFixed(0)}k` })}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
