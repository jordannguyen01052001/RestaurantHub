'use client';

import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useTables } from '@/lib/hooks/use-tables';
import { Topbar } from '@/components/layout/topbar';
import { MetricCard } from '@/components/dashboard/metric-card';
import { LiveOrdersPanel } from '@/components/dashboard/live-orders-panel';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';

export default function DashboardPage() {
  const { orders } = useOrders();
  const { occupiedCount, totalCount } = useTables();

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
    <>
      <Topbar title="Culinary Central" searchPlaceholder="Search orders, tables, items..." />
      <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-desktop">
          <MetricCard
            label="Daily Revenue"
            value={`${dailyRevenue.toLocaleString()}đ`}
            icon="payments"
            iconBg="bg-primary-fixed"
            iconColor="text-primary"
          />
          <MetricCard
            label="Total Orders (Today)"
            value={String(todaysOrders.length)}
            icon="receipt_long"
            iconBg="bg-secondary-container"
            iconColor="text-secondary"
          />
          <MetricCard
            label="Active Tables"
            value={`${occupiedCount}/${totalCount}`}
            icon="table_restaurant"
            iconBg="bg-primary-fixed"
            iconColor="text-tertiary"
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
            <LiveOrdersPanel orders={orders} />
          </section>
          <section className="lg:col-span-7">
            <SalesTrendChart orders={todaysOrders} />
          </section>
        </div>
      </div>
    </>
  );
}
