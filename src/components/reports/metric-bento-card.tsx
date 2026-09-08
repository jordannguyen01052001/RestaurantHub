export function MetricBentoCard({
  label,
  value,
  changeLabel,
  changeTone,
  barColor,
  barWidthPct,
}: {
  label: string;
  value: string;
  changeLabel: string;
  changeTone: 'positive' | 'negative' | 'neutral';
  barColor: string;
  barWidthPct: number;
}) {
  const toneClass =
    changeTone === 'positive'
      ? 'bg-status-ready/10 text-status-ready'
      : changeTone === 'negative'
      ? 'bg-error-container text-error'
      : 'bg-surface-container-highest text-on-surface-variant';

  return (
    <div className="bg-surface-card rounded-lg border border-border-subtle p-gutter-desktop flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <p className="text-label-md text-on-surface-variant uppercase tracking-wide">{label}</p>
        <span className={`px-2 py-1 text-xs font-bold rounded-lg ${toneClass}`}>{changeLabel}</span>
      </div>
      <p
        className="font-headline text-[32px] font-extrabold leading-[38px] text-on-surface tracking-tight mt-1"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </p>
      <div className="mt-4 w-full h-1 bg-surface-container rounded-full overflow-hidden">
        <div className={`h-full ${barColor}`} style={{ width: `${barWidthPct}%` }} />
      </div>
    </div>
  );
}
