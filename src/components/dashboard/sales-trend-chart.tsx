'use client';

import { useMemo, useState } from 'react';
import { Order } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';
import { Skeleton } from '@/components/ui/skeleton';

const HOUR_LABELS = [
  '12 AM', '2 AM', '4 AM', '6 AM', '8 AM', '10 AM',
  '12 PM', '2 PM', '4 PM', '6 PM', '8 PM', '10 PM',
];

const SKELETON_BAR_HEIGHTS = [35, 55, 40, 70, 50, 85, 60, 45, 75, 55, 40, 65];

const CHART_WIDTH = 400;
const CHART_HEIGHT = 200;
const TOP_PADDING = 20;
const BASELINE = CHART_HEIGHT - 20;

export function SalesTrendChart({ orders, isLoading }: { orders: Order[]; isLoading?: boolean }) {
  const { t } = useLanguage();
  const [hovered, setHovered] = useState<number | null>(null);

  const points = useMemo(() => {
    const hours = Array.from({ length: 12 }, (_, i) => i * 2); // full day, 0..22
    const paidToday = orders.filter((o) => o.status === 'paid');
    return hours.map((h) =>
      paidToday
        .filter((o) => o.paidAt && o.paidAt.getHours() >= h && o.paidAt.getHours() < h + 2)
        .reduce((sum, o) => sum + o.totalAmount, 0)
    );
  }, [orders]);

  const total = points.reduce((sum, v) => sum + v, 0);
  const peakIndex = points.every((v) => v === 0) ? null : points.indexOf(Math.max(...points));
  const max = Math.max(...points, 1);
  const toY = (v: number) => BASELINE - (v / max) * (BASELINE - TOP_PADDING);
  const xStep = CHART_WIDTH / (points.length - 1);
  const toX = (i: number) => i * xStep;
  const path = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(v)}`).join(' ');

  const gridLines = [0, 0.5, 1].map((frac) => ({
    y: BASELINE - frac * (BASELINE - TOP_PADDING),
    value: Math.round(max * frac),
  }));

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop h-full min-h-[400px] flex flex-col">
      <div className="flex items-baseline justify-between mb-1">
        <h4 className="font-headline-md text-headline-md">{t('dashboard.salesTrendToday')}</h4>
        {total > 0 && (
          <span className="font-label-md text-label-md text-on-surface-variant">
            {t('dashboard.salesTrendTotal', { amount: `${total.toLocaleString()}đ` })}
          </span>
        )}
      </div>
      {peakIndex !== null && (
        <div className="flex items-center gap-2 text-body-sm mb-2">
          <span className="text-on-surface-variant">{t('dashboard.peakHourLabel')}</span>
          <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
            🔥 {HOUR_LABELS[peakIndex]}–{HOUR_LABELS[(peakIndex + 1) % HOUR_LABELS.length]} ({points[peakIndex].toLocaleString()}đ)
          </span>
        </div>
      )}
      {isLoading ? (
        <div className="flex-1 flex items-end gap-2 mt-4">
          {SKELETON_BAR_HEIGHTS.map((height, i) => (
            <Skeleton key={i} className="flex-1" style={{ height: `${height}%` }} />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-body-md text-text-muted">
          {t('dashboard.salesTrendEmpty')}
        </div>
      ) : (
        <div className="flex-1 relative mt-4">
          <svg
            className="w-full h-full text-primary"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            preserveAspectRatio="none"
          >
            {gridLines.map(({ y, value }) => (
              <g key={y}>
                <line x1={0} y1={y} x2={CHART_WIDTH} y2={y} stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
                <text x={0} y={y - 4} fontSize="9" fill="currentColor" opacity="0.5">
                  {value > 0 ? `${value.toLocaleString()}đ` : '0'}
                </text>
              </g>
            ))}
            <path d={`${path} V${BASELINE} H0 Z`} fill="currentColor" opacity="0.1" />
            <path d={path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            {points.map((v, i) => (
              <g key={i}>
                <circle
                  cx={toX(i)}
                  cy={toY(v)}
                  r={hovered === i ? 6 : 4}
                  fill={v > 0 ? 'currentColor' : 'transparent'}
                  stroke="currentColor"
                  strokeWidth={v > 0 ? 0 : 1.5}
                  strokeOpacity={v > 0 ? 1 : 0.3}
                  className="transition-[r]"
                />
                <circle
                  cx={toX(i)}
                  cy={toY(v)}
                  r={12}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                />
              </g>
            ))}
          </svg>
          {hovered !== null && (
            <div
              className="absolute -translate-x-1/2 -translate-y-full bg-surface-card border border-border-subtle rounded-md px-2 py-1 shadow-md text-label-sm whitespace-nowrap pointer-events-none"
              style={{
                left: `${(toX(hovered) / CHART_WIDTH) * 100}%`,
                top: `${(toY(points[hovered]) / CHART_HEIGHT) * 100}%`,
              }}
            >
              <div className="text-on-surface-variant">
                {t('dashboard.salesTrendRange', {
                  from: HOUR_LABELS[hovered],
                  to: HOUR_LABELS[(hovered + 1) % HOUR_LABELS.length],
                })}
              </div>
              <div className="font-label-md text-label-md">{points[hovered].toLocaleString()}đ</div>
            </div>
          )}
          <div className="flex justify-between mt-4 text-label-sm text-on-surface-variant">
            {HOUR_LABELS.map((label) => <span key={label}>{label}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}
