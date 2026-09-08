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
    <div className="bg-surface-card rounded-lg border border-border-subtle p-gutter-desktop flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-label-md text-on-surface-variant uppercase tracking-wide">{label}</p>
          {isLoading ? (
            <Skeleton className="h-9 w-24 mt-1" />
          ) : (
            <p
              className="font-headline text-[32px] font-extrabold leading-[38px] text-on-surface tracking-tight"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {value}
            </p>
          )}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBg} ${iconColor}`}>
          <span className="material-symbols-outlined text-[22px]">{icon}</span>
        </div>
      </div>
      {isLoading ? null : footer}
    </div>
  );
}
