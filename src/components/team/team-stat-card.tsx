export function TeamStatCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: number;
  icon: string;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop flex items-center gap-4 shadow-sm">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${iconBg} ${iconColor}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div>
        <p className="font-label-sm text-label-sm text-text-muted">{label}</p>
        <p className="font-metric-xl text-metric-xl text-on-surface">{value}</p>
      </div>
    </div>
  );
}
