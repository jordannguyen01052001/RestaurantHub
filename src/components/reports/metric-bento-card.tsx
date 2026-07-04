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
    <div className="bg-surface-card p-stack-loose rounded-xl border border-border-subtle hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <p className="text-label-md font-label-md text-text-muted">{label}</p>
        <span className={`px-2 py-1 text-xs font-bold rounded-lg ${toneClass}`}>{changeLabel}</span>
      </div>
      <p className="font-metric-xl text-metric-xl text-on-surface">{value}</p>
      <div className="mt-4 w-full h-1 bg-surface-container rounded-full overflow-hidden">
        <div className={`h-full ${barColor}`} style={{ width: `${barWidthPct}%` }} />
      </div>
    </div>
  );
}
