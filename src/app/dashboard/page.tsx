'use client';

import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useTables } from '@/lib/hooks/use-tables';
import { usePaidOrders } from '@/lib/hooks/use-paid-orders';
import { useLanguage } from '@/lib/hooks/use-language';
import { MetricCard } from '@/components/dashboard/metric-card';
import { LiveOrdersPanel } from '@/components/dashboard/live-orders-panel';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';
import { BestsellersPanel } from '@/components/dashboard/bestsellers-panel';
import { DashboardGreetingBanner } from '@/components/dashboard/dashboard-greeting-banner';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function DashboardPage() {
  const { orders, loading: ordersLoading } = useOrders();
  const { orders: paidOrders, loading: paidLoading } = usePaidOrders();
  const { occupiedCount, totalCount, loading: tablesLoading } = useTables();
  const { t } = useLanguage();

  const todayStart = useMemo(() => startOfDay(new Date()), []);
  const yesterdayStart = useMemo(() => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - 1);
    return d;
  }, [todayStart]);

  const todaysOrders = useMemo(() => orders.filter((o) => o.createdAt >= todayStart), [orders, todayStart]);

  const todaysPaid = useMemo(
    () => paidOrders.filter((o) => o.paidAt && o.paidAt >= todayStart),
    [paidOrders, todayStart]
  );
  const yesterdaysPaid = useMemo(
    () => paidOrders.filter((o) => o.paidAt && o.paidAt >= yesterdayStart && o.paidAt < todayStart),
    [paidOrders, yesterdayStart, todayStart]
  );

  const todayRevenue = useMemo(() => todaysPaid.reduce((sum, o) => sum + o.totalAmount, 0), [todaysPaid]);
  const yesterdayRevenue = useMemo(() => yesterdaysPaid.reduce((sum, o) => sum + o.totalAmount, 0), [yesterdaysPaid]);
  const revenueTrendPct = yesterdayRevenue > 0 ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 : null;

  const completedCount = useMemo(() => todaysOrders.filter((o) => o.status === 'paid').length, [todaysOrders]);
  const inProgressCount = useMemo(
    () => todaysOrders.filter((o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready').length,
    [todaysOrders]
  );

  const todayAov = todaysPaid.length > 0 ? todayRevenue / todaysPaid.length : 0;
  const yesterdayAov = yesterdaysPaid.length > 0 ? yesterdayRevenue / yesterdaysPaid.length : 0;
  const aovTrendPct = yesterdayAov > 0 ? ((todayAov - yesterdayAov) / yesterdayAov) * 100 : null;

  const occupancyPct = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-6">
      <DashboardGreetingBanner occupiedCount={occupiedCount} totalCount={totalCount} />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-menu-grid">
        <MetricCard
          label={t('dashboard.dailyRevenue')}
          value={`${todayRevenue.toLocaleString()}đ`}
          icon="payments"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
          isLoading={paidLoading}
          footer={
            revenueTrendPct !== null ? (
              <p className="flex items-center gap-2 mt-2 text-label-sm">
                <span className={`px-1.5 py-0.5 rounded ${revenueTrendPct >= 0 ? 'bg-secondary-container text-secondary' : 'bg-error-container text-error'}`}>
                  {revenueTrendPct >= 0 ? '+' : ''}{revenueTrendPct.toFixed(1)}%
                </span>
                <span className="text-on-surface-variant">{t('dashboard.vsYesterday', { amount: `${yesterdayRevenue.toLocaleString()}đ` })}</span>
              </p>
            ) : undefined
          }
        />
        <MetricCard
          label={t('dashboard.totalOrdersToday')}
          value={String(todaysOrders.length)}
          icon="receipt_long"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
          isLoading={ordersLoading}
          footer={
            <div className="flex items-center justify-between mt-2 text-label-sm">
              <span className="text-on-surface">{t('dashboard.completedCount', { count: completedCount })}</span>
              <span className="text-on-surface-variant">{t('dashboard.inProgressCount', { count: inProgressCount })}</span>
            </div>
          }
        />
        <MetricCard
          label={t('dashboard.activeTables')}
          value={`${occupiedCount}/${totalCount}`}
          icon="table_restaurant"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
          isLoading={tablesLoading}
          footer={
            <div className="mt-2">
              <div className="flex justify-between text-label-sm mb-1">
                <span className="text-on-surface-variant">{t('dashboard.occupancyRate')}</span>
                <span className="text-primary font-bold">{occupancyPct}%</span>
              </div>
              <div className="w-full bg-surface-container-high rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: `${occupancyPct}%` }} />
              </div>
            </div>
          }
        />
        <MetricCard
          label={t('dashboard.averageOrderValue')}
          value={`${Math.round(todayAov).toLocaleString()}đ`}
          icon="analytics"
          iconBg="bg-surface-container-highest"
          iconColor="text-on-surface-variant"
          isLoading={paidLoading}
          footer={
            aovTrendPct !== null ? (
              <p className="flex items-center gap-2 mt-2 text-label-sm">
                <span className={`px-1.5 py-0.5 rounded ${aovTrendPct >= 0 ? 'bg-secondary-container text-secondary' : 'bg-error-container text-error'}`}>
                  {aovTrendPct >= 0 ? '+' : ''}{aovTrendPct.toFixed(1)}%
                </span>
              </p>
            ) : undefined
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

      <BestsellersPanel orders={todaysOrders} isLoading={ordersLoading} />
    </div>
  );
}
