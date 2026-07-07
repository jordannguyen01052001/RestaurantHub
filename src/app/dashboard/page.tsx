'use client';

import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useTables } from '@/lib/hooks/use-tables';
import { useLanguage } from '@/lib/hooks/use-language';
import { MetricCard } from '@/components/dashboard/metric-card';
import { LiveOrdersPanel } from '@/components/dashboard/live-orders-panel';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';

export default function DashboardPage() {
  const { orders, loading: ordersLoading } = useOrders();
  const { occupiedCount, totalCount, loading: tablesLoading } = useTables();
  const { t } = useLanguage();

  const todaysOrders = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.createdAt >= start);
  }, [orders]);

  const dailyRevenue = useMemo(
    () => todaysOrders.filter((o) => o.status === 'paid').reduce((sum, o) => sum + o.totalAmount, 0),
    [todaysOrders]
  );

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-desktop">
        <MetricCard
          label={t('dashboard.dailyRevenue')}
          value={`${dailyRevenue.toLocaleString()}đ`}
          icon="payments"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
          isLoading={ordersLoading}
        />
        <MetricCard
          label={t('dashboard.totalOrdersToday')}
          value={String(todaysOrders.length)}
          icon="receipt_long"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
          isLoading={ordersLoading}
        />
        <MetricCard
          label={t('dashboard.activeTables')}
          value={`${occupiedCount}/${totalCount}`}
          icon="table_restaurant"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
          isLoading={tablesLoading}
          footer={
            <div className="w-full bg-surface-container rounded-full h-2 mt-2">
              <div
                className="bg-primary h-2 rounded-full"
                style={{ width: totalCount ? `${(occupiedCount / totalCount) * 100}%` : '0%' }}
              />
            </div>
          }
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop">
        <section className="lg:col-span-5">
          <LiveOrdersPanel orders={orders} isLoading={ordersLoading} />
        </section>
        <section className="lg:col-span-7">
          <SalesTrendChart orders={todaysOrders} isLoading={ordersLoading} />
        </section>
      </div>
    </div>
  );
}
