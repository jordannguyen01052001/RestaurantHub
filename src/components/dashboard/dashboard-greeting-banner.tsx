'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

function greetingKeyForHour(hour: number): 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening' {
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

export function DashboardGreetingBanner({
  occupiedCount,
  totalCount,
}: {
  occupiedCount: number;
  totalCount: number;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const roleKey = user?.role === 'admin' ? 'roleAdmin' : user?.role === 'manager' ? 'roleManager' : 'roleEmployee';
  const greetingKey = greetingKeyForHour(new Date().getHours());

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-card p-6 rounded-xl border border-border-subtle">
      <div className="flex flex-col gap-1">
        <span className="font-headline text-headline-lg text-on-surface">
          {t(`dashboard.${greetingKey}`, { role: t(`dashboard.${roleKey}`) })}
        </span>
        <p className="text-body-md text-on-surface-variant">
          {t('dashboard.occupancySentence', { occupied: occupiedCount, total: totalCount })}
        </p>
      </div>
      <Link
        href="/dashboard/reports"
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md transition-all"
      >
        <span className="material-symbols-outlined text-[18px]">bar_chart</span>
        <span>{t('dashboard.viewReports')}</span>
      </Link>
    </div>
  );
}
