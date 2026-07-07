'use client';

import { useMemo } from 'react';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const HOUR_LABELS = [
  '12 AM', '2 AM', '4 AM', '6 AM', '8 AM', '10 AM',
  '12 PM', '2 PM', '4 PM', '6 PM', '8 PM', '10 PM',
];

export function SalesTrendChart({ orders }: { orders: Order[] }) {
  const { t } = useLanguage();
  const points = useMemo(() => {
    const hours = Array.from({ length: 12 }, (_, i) => i * 2); // full day, 0..22
    const paidToday = orders.filter((o) => o.status === 'paid');
    return hours.map((h) => {
      const revenue = paidToday
        .filter((o) => o.paidAt && o.paidAt.getHours() >= h && o.paidAt.getHours() < h + 2)
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return revenue;
    });
  }, [orders]);

  const max = Math.max(...points, 1);
  const toY = (v: number) => 180 - (v / max) * 160;
  const xStep = 400 / (points.length - 1);
  const path = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${i * xStep},${toY(v)}`).join(' ');

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop h-full min-h-[400px] flex flex-col">
      <h4 className="font-headline-md text-headline-md mb-6">{t('dashboard.salesTrendToday')}</h4>
      <div className="flex-1 relative">
        <svg className="w-full h-full text-primary" viewBox="0 0 400 200">
          <path d={`${path} V200 H0 Z`} fill="currentColor" opacity="0.1" />
          <path d={path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className="flex justify-between mt-4 text-label-sm text-on-surface-variant">
          {HOUR_LABELS.map((label) => <span key={label}>{label}</span>)}
        </div>
      </div>
    </div>
  );
}
