'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function PaymentDonutChart({ qrPct, cashPct }: { qrPct: number; cashPct: number }) {
  const { t } = useLanguage();
  const circumference = 2 * Math.PI * 80;
  const qrDash = (qrPct / 100) * circumference;

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle flex flex-col">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-default">{t('reports.paymentMethods')}</h3>
      <div className="flex-1 flex items-center justify-center relative my-4">
        <svg className="w-48 h-48 transform -rotate-90">
          <circle className="text-surface-container" cx="96" cy="96" fill="transparent" r="80" stroke="currentColor" strokeWidth="24" />
          <circle
            className="text-primary"
            cx="96" cy="96" fill="transparent" r="80" stroke="currentColor" strokeWidth="24"
            strokeDasharray={`${qrDash} ${circumference}`}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <p className="font-display-lg text-display-lg text-on-surface leading-none">{qrPct}%</p>
          <p className="text-xs text-text-muted">{t('reports.digital')}</p>
        </div>
      </div>
      <div className="space-y-stack-default mt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary"></div>
            <span className="text-label-md font-label-md">{t('reports.qrOnline')}</span>
          </div>
          <span className="text-label-md font-bold">{qrPct}%</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-secondary"></div>
            <span className="text-label-md font-label-md">{t('payment.cashOption')}</span>
          </div>
          <span className="text-label-md font-bold">{cashPct}%</span>
        </div>
      </div>
    </div>
  );
}
