'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function PeakHoursPanel({
  peakHours,
}: {
  peakHours: Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; count: number; pct: number }>;
}) {
  const { t } = useLanguage();
  const HOUR_LABELS: Record<string, string> = {
    earlyMorning: t('reports.hourEarlyMorning'),
    lunch: t('reports.hourLunch'),
    afternoon: t('reports.hourAfternoon'),
    dinner: t('reports.hourDinner'),
  };

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{t('reports.peakHours')}</h3>
      <div className="space-y-stack-default">
        {peakHours.map((bucket) => (
          <div key={bucket.key}>
            <div className="flex justify-between text-body-md text-on-surface mb-1">
              <span>{HOUR_LABELS[bucket.key]}</span>
              <span className="font-bold">{bucket.pct}% ({t('reports.ordersCount', { count: bucket.count })})</span>
            </div>
            <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${bucket.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
