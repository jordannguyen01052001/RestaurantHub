'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function OrderTypeSplitPanel({
  dineInCount,
  takeoutCount,
  dineInPct,
  takeoutPct,
}: {
  dineInCount: number;
  takeoutCount: number;
  dineInPct: number;
  takeoutPct: number;
}) {
  const { t } = useLanguage();

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{t('reports.orderTypeSplit')}</h3>
      <div className="space-y-stack-default">
        <div>
          <div className="flex justify-between items-start text-body-md text-on-surface mb-1">
            <span>{t('orders.dineIn')}</span>
            <div className="text-right">
              <span className="font-bold">{t('reports.revenueSharePct', { pct: dineInPct })}</span>
              <p className="text-xs text-text-muted">{t('reports.ordersCount', { count: dineInCount })}</p>
            </div>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${dineInPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between items-start text-body-md text-on-surface mb-1">
            <span>{t('orders.takeoutOption')}</span>
            <div className="text-right">
              <span className="font-bold">{t('reports.revenueSharePct', { pct: takeoutPct })}</span>
              <p className="text-xs text-text-muted">{t('reports.ordersCount', { count: takeoutCount })}</p>
            </div>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-secondary" style={{ width: `${takeoutPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
