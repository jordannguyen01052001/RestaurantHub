'use client';

import Link from 'next/link';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { Skeleton } from '@/components/ui/skeleton';

const STRIPE: Record<Order['status'], string> = {
  pending: 'bg-status-pending',
  preparing: 'bg-status-preparing',
  ready: 'bg-status-ready',
  paid: 'bg-status-paid',
  cancelled: 'bg-error',
};

export function LiveOrdersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const active = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').slice(0, 10);

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col h-[600px]">
      <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-surface-container-low rounded-t-xl">
        <h4 className="font-headline-md text-headline-md">{t('dashboard.liveOrders')}</h4>
        {isLoading ? (
          <Skeleton className="h-6 w-16" />
        ) : (
          <span className="px-2 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm">
            {t('dashboard.activeCount', { count: active.length })}
          </span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-lg border border-border-subtle space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))
        ) : active.length === 0 ? (
          <p className="text-center text-text-muted py-8">{t('dashboard.noActiveOrders')}</p>
        ) : (
          active.map((order) => (
            <Link key={order.id} href={`/dashboard/orders/${order.id}`}>
              <div className="relative pl-3 bg-surface-bright border border-border-subtle rounded-lg overflow-hidden hover:scale-[1.02] transition-all">
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${STRIPE[order.status]}`}></div>
                <div className="p-4">
                  <div className="flex justify-between items-start">
                    <h5 className="font-label-md text-label-md">{order.tableLabel || t('dashboard.takeout')}</h5>
                  </div>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    {order.items.map((i) => `${i.quantity}x ${i.dishName}`).join(', ')}
                  </p>
                  <OrderStatusBadge status={order.status} />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
