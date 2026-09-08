'use client';

import Link from 'next/link';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { useTables } from '@/lib/hooks/use-tables';
import { Skeleton } from '@/components/ui/skeleton';

const BADGE_BG: Record<Order['status'], string> = {
  pending: 'bg-status-pending text-on-primary',
  preparing: 'bg-status-preparing text-on-primary',
  ready: 'bg-status-ready text-on-primary',
  paid: 'bg-status-paid text-on-primary',
  cancelled: 'bg-error text-on-error',
};

function timeAgoMinutes(date: Date): number {
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
}

export function LiveOrdersPanel({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const { tables } = useTables();
  const active = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').slice(0, 10);

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col h-[600px]">
      <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-surface-container-low rounded-t-xl">
        <h4 className="font-headline text-headline-md">{t('dashboard.liveOrders')}</h4>
        {isLoading ? (
          <Skeleton className="h-6 w-16" />
        ) : (
          <span className="px-2 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm">
            {t('dashboard.activeCount', { count: active.length })}
          </span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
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
          active.map((order) => {
            const table = order.tableId ? tables.find((tb) => tb.id === order.tableId) : undefined;
            const label = order.tableLabel || t('dashboard.takeout');
            const suffix = table?.section ? ` (${table.section})` : '';
            const minutesAgo = timeAgoMinutes(order.createdAt);
            return (
              <div key={order.id} className="flex flex-col bg-surface-container-low rounded-xl p-3 gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-headline text-headline-sm font-bold ${BADGE_BG[order.status]}`}>
                      {label.replace(/\D/g, '').slice(0, 2) || '•'}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label-lg text-label-lg text-on-surface">{label}{suffix}</span>
                      <span className="text-body-sm text-on-surface-variant">
                        {t('dashboard.minutesAgo', { count: minutesAgo })}
                        {order.guestCount ? ` • ${t('dashboard.guestCountSuffix', { count: order.guestCount })}` : ''}
                      </span>
                    </div>
                  </div>
                  <span className="font-label-lg text-label-lg text-primary font-bold">{order.totalAmount.toLocaleString()}đ</span>
                </div>
                <div className="p-2 bg-surface-container-lowest rounded-lg text-body-sm text-on-surface-variant">
                  {order.items.map((i) => `${i.quantity}x ${i.dishName}`).join(' • ')}
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2 py-1 text-outline hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">print</span>
                    {t('dashboard.printKitchen')}
                  </button>
                  <Link
                    href={`/dashboard/orders/${order.id}`}
                    className="px-3 py-1 bg-surface-container-highest hover:bg-surface-variant text-on-surface rounded font-label-sm text-label-sm"
                  >
                    {t('dashboard.viewOrder')}
                  </Link>
                  {order.status !== 'ready' && (
                    <Link
                      href={`/dashboard/orders/${order.id}/edit`}
                      className="px-3 py-1 bg-surface-variant text-on-surface rounded font-label-sm text-label-sm hover:bg-surface-dim"
                    >
                      {t('dashboard.addItems')}
                    </Link>
                  )}
                  {order.status === 'ready' && (
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="px-3 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm hover:bg-primary-container"
                    >
                      {t('dashboard.pay')}
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      <Link
        href="/dashboard/tables"
        className="w-full py-2 text-center font-label-md text-label-md text-primary hover:bg-primary-fixed/20 rounded-b-xl transition-colors flex items-center justify-center gap-1"
      >
        <span>{t('dashboard.viewAllTables', { count: tables.length })}</span>
        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
      </Link>
    </div>
  );
}
