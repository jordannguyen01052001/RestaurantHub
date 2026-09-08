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
          <div className="flex justify-between text-body-md text-on-surface mb-1">
            <span>{t('orders.dineIn')}</span>
            <span className="font-bold">{dineInPct}% ({t('reports.ordersCount', { count: dineInCount })})</span>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${dineInPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-body-md text-on-surface mb-1">
            <span>{t('orders.takeoutOption')}</span>
            <span className="font-bold">{takeoutPct}% ({t('reports.ordersCount', { count: takeoutCount })})</span>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-secondary" style={{ width: `${takeoutPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
