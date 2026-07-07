import { Skeleton } from '@/components/ui/skeleton';

export function MetricCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
  footer,
  isLoading,
}: {
  label: string;
  value: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  footer?: React.ReactNode;
  isLoading?: boolean;
}) {
  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="font-label-md text-label-md text-on-surface-variant">{label}</p>
          {isLoading ? (
            <Skeleton className="h-7 w-20 mt-1" />
          ) : (
            <h3 className="font-metric-xl text-metric-xl text-on-surface mt-1">{value}</h3>
          )}
        </div>
        <div className={`p-3 rounded-lg ${iconBg} ${iconColor}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
      </div>
      {isLoading ? null : footer}
    </div>
  );
}
