'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RestaurantTable } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const WARNING_THRESHOLD_MS = 60 * 60 * 1000;

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'bg-status-ready/10 border-status-ready text-status-ready',
  occupied: 'bg-status-pending/10 border-status-pending text-status-pending',
  reserved: 'bg-secondary/10 border-secondary text-secondary',
};

const OVERDUE_STYLE = 'bg-status-overdue/10 border-status-overdue text-status-overdue';

const STATUS_KEY: Record<RestaurantTable['status'], 'statusFree' | 'statusOccupied' | 'statusReserved'> = {
  free: 'statusFree',
  occupied: 'statusOccupied',
  reserved: 'statusReserved',
};

function formatDuration(elapsedMs: number): string {
  const totalMinutes = Math.floor(elapsedMs / 60000);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function TableGrid({
  tables,
  canManage,
  onSetStatus,
}: {
  tables: RestaurantTable[];
  canManage: boolean;
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
}) {
  const [now, setNow] = useState(() => Date.now());
  const { t } = useLanguage();

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">{t('tables.noTablesConfigured')}</p>;
  }

  const handleFree = (table: RestaurantTable) => {
    if (!confirm(t('tables.freeConfirm', { label: table.label }))) return;
    onSetStatus(table.id, 'free');
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => {
        const elapsedMs =
          table.status === 'occupied' && table.occupiedSince
            ? Math.max(0, now - table.occupiedSince.getTime())
            : null;
        const isOverdue = elapsedMs !== null && elapsedMs >= WARNING_THRESHOLD_MS;
        const style = isOverdue ? OVERDUE_STYLE : STATUS_STYLES[table.status];

        return (
          <div key={table.id} className={`border-2 rounded-xl p-4 text-center ${style}`}>
            <p className="font-headline-md text-headline-md">{table.label}</p>
            <p className="font-label-sm text-label-sm uppercase mt-1">{t(`tables.${STATUS_KEY[table.status]}`)}</p>
            <p className="text-label-sm mt-1">{t('tables.seats', { count: table.capacity })}</p>
            {elapsedMs !== null && <p className="text-label-sm mt-1">{formatDuration(elapsedMs)}</p>}
            {table.currentOrderId && (
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
            )}
            {canManage && table.status !== 'free' && (
              <button
                onClick={() => handleFree(table)}
                className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
              >
                {t('tables.freeTable')}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
