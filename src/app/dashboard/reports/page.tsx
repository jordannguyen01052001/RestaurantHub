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
import { PeakHoursPanel } from '@/components/reports/peak-hours-panel';
import { OrderTypeSplitPanel } from '@/components/reports/order-type-split-panel';
import { TransactionTable } from '@/components/reports/transaction-table';
import { AccessDenied } from '@/components/common/access-denied';
import { useLanguage } from '@/lib/hooks/use-language';

function getDeltaProps(
  deltaPct: number | null,
  neutralLabel: string
): { changeLabel: string; changeTone: 'positive' | 'negative' | 'neutral' } {
  if (deltaPct === null) return { changeLabel: neutralLabel, changeTone: 'neutral' };
  return {
    changeLabel: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`,
    changeTone: deltaPct > 0 ? 'positive' : deltaPct < 0 ? 'negative' : 'neutral',
  };
}

export default function ReportsPage() {
  const { canManage } = useRestaurant();
  const [range, setRange] = useState<ReportRange>('day');
  const stats = useReports(range);
  const { orders: paidOrders } = usePaidOrders();
  const [exportType, setExportType] = useState<'week' | 'month'>('week');
  const [exportValue, setExportValue] = useState('');
  const { t } = useLanguage();

  const RANGE_TITLES: Record<ReportRange, string> = {
    day: t('reports.revenueByDay'),
    week: t('reports.revenueByWeek'),
    month: t('reports.revenueByMonth'),
  };

  const RANGE_TABS: Array<{ value: ReportRange; label: string }> = [
    { value: 'day', label: t('reports.rangeDay') },
    { value: 'week', label: t('reports.rangeWeek') },
    { value: 'month', label: t('reports.rangeMonth') },
  ];

  const REVENUE_LABELS: Record<ReportRange, string> = {
    day: t('reports.totalRevenueToday'),
    week: t('reports.totalRevenueWeek'),
    month: t('reports.totalRevenueMonth'),
  };

  const revenueDelta = getDeltaProps(stats.revenueDeltaPct, t('reports.noPriorPeriodData'));
  const averageOrderDelta = getDeltaProps(stats.averageOrderDeltaPct, t('reports.noPriorPeriodData'));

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
        <h1 className="font-headline-lg text-headline-lg text-on-surface">{t('reports.pageTitle')}</h1>
        <p className="text-body-md text-text-muted">{t('reports.pageSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-stack-loose">
        <MetricBentoCard
          label={REVENUE_LABELS[range]}
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel={revenueDelta.changeLabel}
          changeTone={revenueDelta.changeTone}
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label={t('reports.averageOrder')}
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel={averageOrderDelta.changeLabel}
          changeTone={averageOrderDelta.changeTone}
          barColor="bg-secondary"
          barWidthPct={50}
        />
        <MetricBentoCard
          label={t('reports.activeOrders')}
          value={String(stats.activeOrders)}
          changeLabel={t('reports.now')}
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
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('reports.periodType')}</label>
          <select
            value={exportType}
            onChange={(e) => {
              setExportType(e.target.value as 'week' | 'month');
              setExportValue('');
            }}
            className="px-3 py-2 border border-border-subtle rounded-lg"
          >
            <option value="week">{t('reports.rangeWeek')}</option>
            <option value="month">{t('reports.rangeMonth')}</option>
          </select>
        </div>
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('reports.selectPeriod')}</label>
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
          {t('reports.exportExcel')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <RevenueBarChart data={stats.revenueByPeriod} title={RANGE_TITLES[range]} />
        <PaymentDonutChart qrPct={stats.paymentBreakdown.qrPct} cashPct={stats.paymentBreakdown.cashPct} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-loose">
        <PeakHoursPanel peakHours={stats.peakHours} />
        <OrderTypeSplitPanel
          dineInCount={stats.orderTypeSplit.dineInCount}
          takeoutCount={stats.orderTypeSplit.takeoutCount}
          dineInPct={stats.orderTypeSplit.dineInPct}
          takeoutPct={stats.orderTypeSplit.takeoutPct}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h3 className="font-headline-md text-headline-md text-on-surface mb-gutter-desktop">{t('reports.topSellers')}</h3>
          <div className="space-y-gutter-desktop">
            {stats.topItems.length === 0 ? (
              <p className="text-text-muted text-center py-4">{t('reports.noSalesInPeriod')}</p>
            ) : (
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{t('reports.unitsSold', { count: item.count })}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                    {item.pctOfRevenue !== null && (
                      <p className="text-xs text-text-muted">{item.pctOfRevenue}%</p>
                    )}
                  </div>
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
