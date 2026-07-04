'use client';

import { useReports } from '@/lib/hooks/use-reports';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { MetricBentoCard } from '@/components/reports/metric-bento-card';
import { RevenueBarChart } from '@/components/reports/revenue-bar-chart';
import { PaymentDonutChart } from '@/components/reports/payment-donut-chart';
import { TransactionTable } from '@/components/reports/transaction-table';
import { AccessDenied } from '@/components/common/access-denied';

export default function ReportsPage() {
  const { canManage } = useRestaurant();
  const stats = useReports();

  if (!canManage) return <AccessDenied message="Reports are available to managers and admins only." />;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Analytics & Reporting</h1>
        <p className="text-body-md text-text-muted">Insightful data to drive your kitchen&apos;s efficiency.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-stack-loose">
        <MetricBentoCard
          label="Total Revenue (Today)"
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="positive"
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label="Average Order"
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="neutral"
          barColor="bg-secondary"
          barWidthPct={50}
        />
        <MetricBentoCard
          label="Active Orders"
          value={String(stats.activeOrders)}
          changeLabel="Now"
          changeTone="neutral"
          barColor="bg-tertiary"
          barWidthPct={65}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <RevenueBarChart data={stats.revenueByDay} />
        <PaymentDonutChart qrPct={stats.paymentBreakdown.qrPct} cashPct={stats.paymentBreakdown.cashPct} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h3 className="font-headline-md text-headline-md text-on-surface mb-gutter-desktop">Top Sellers</h3>
          <div className="space-y-gutter-desktop">
            {stats.topItems.length === 0 ? (
              <p className="text-text-muted text-center py-4">No sales yet today</p>
            ) : (
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{item.count} units sold</p>
                  </div>
                  <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                </div>
              ))
            )}
          </div>
        </div>
        <TransactionTable orders={stats.recentTransactions} />
      </div>
    </div>
  );
}
