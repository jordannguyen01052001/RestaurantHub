'use client';

import { useState } from 'react';
import { useReports, ReportRange } from '@/lib/hooks/use-reports';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { usePaidOrders } from '@/lib/hooks/use-paid-orders';
import { getWeekRange, getMonthRange } from '@/lib/date-range';
import { exportOrdersToExcel } from '@/lib/excel-export';
import { MetricBentoCard } from '@/components/reports/metric-bento-card';
import { RevenueBarChart } from '@/components/reports/revenue-bar-chart';
import { PaymentDonutChart } from '@/components/reports/payment-donut-chart';
import { TransactionTable } from '@/components/reports/transaction-table';
import { AccessDenied } from '@/components/common/access-denied';

const RANGE_TITLES: Record<ReportRange, string> = {
  day: 'Revenue by Day',
  week: 'Revenue by Week',
  month: 'Revenue by Month',
};

const RANGE_TABS: Array<{ value: ReportRange; label: string }> = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

export default function ReportsPage() {
  const { canManage } = useRestaurant();
  const [range, setRange] = useState<ReportRange>('day');
  const stats = useReports(range);
  const { orders: paidOrders } = usePaidOrders();
  const [exportType, setExportType] = useState<'week' | 'month'>('week');
  const [exportValue, setExportValue] = useState('');

  const handleExport = () => {
    if (!exportValue) return;
    const { start, end } = exportType === 'week' ? getWeekRange(exportValue) : getMonthRange(exportValue);
    const filtered = paidOrders.filter((o) => o.paidAt && o.paidAt >= start && o.paidAt <= end);
    exportOrdersToExcel(filtered, `revenue-${exportValue}.xlsx`);
  };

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

      <div className="flex gap-2">
        {RANGE_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setRange(tab.value)}
            className={`px-4 py-2 rounded-full font-label-md text-label-md ${
              range === tab.value ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle flex flex-wrap items-end gap-4">
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Loại kỳ</label>
          <select
            value={exportType}
            onChange={(e) => {
              setExportType(e.target.value as 'week' | 'month');
              setExportValue('');
            }}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          >
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
          </select>
        </div>
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Chọn kỳ</label>
          <input
            type={exportType}
            value={exportValue}
            onChange={(e) => setExportValue(e.target.value)}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          />
        </div>
        <button
          onClick={handleExport}
          disabled={!exportValue}
          className="px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          Xuất Excel
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <RevenueBarChart data={stats.revenueByPeriod} title={RANGE_TITLES[range]} />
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
