'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RestaurantTable } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const WARNING_THRESHOLD_MS = 60 * 60 * 1000;

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'border-secondary bg-secondary-container/40 text-on-secondary-container',
  occupied: 'border-primary-fixed bg-primary-fixed/60 text-on-primary-fixed',
  reserved: 'border-dashed border-outline-variant bg-surface-container-high text-on-surface-variant',
};

const OVERDUE_STYLE = 'bg-status-overdue/10 border-status-overdue text-status-overdue';

const STATUS_KEY: Record<RestaurantTable['status'], 'statusFree' | 'statusOccupied' | 'statusReserved'> = {
  free: 'statusFree',
  occupied: 'statusOccupied',
  reserved: 'statusReserved',
};

export function formatDuration(elapsedMs: number): string {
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
  selectionMode,
  selectedIds,
  onToggleSelect,
  onOpenDetail,
}: {
  tables: RestaurantTable[];
  canManage: boolean;
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (tableId: string) => void;
  onOpenDetail?: (table: RestaurantTable) => void;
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
    <div className="grid [grid-template-columns:repeat(auto-fill,minmax(140px,1fr))] gap-4">
      {tables.map((table) => {
        const elapsedMs =
          table.status === 'occupied' && table.occupiedSince
            ? Math.max(0, now - table.occupiedSince.getTime())
            : null;
        const isOverdue = elapsedMs !== null && elapsedMs >= WARNING_THRESHOLD_MS;
        const style = isOverdue ? OVERDUE_STYLE : STATUS_STYLES[table.status];
        const isSelected = selectedIds.includes(table.id);
        const groupLabels =
          table.groupTableIds && table.groupTableIds.length > 1
            ? table.groupTableIds
                .filter((id) => id !== table.id)
                .map((id) => tables.find((t) => t.id === id)?.label)
                .filter((label): label is string => Boolean(label))
            : [];

        return (
          <div
            key={table.id}
            onClick={
              selectionMode
                ? () => onToggleSelect(table.id)
                : onOpenDetail
                  ? () => onOpenDetail(table)
                  : undefined
            }
            className={`relative border-2 rounded-xl p-4 text-center min-w-table-card-min-size min-h-table-card-min-size shadow-sm hover:shadow-md transition-shadow ${style} ${
              selectionMode || onOpenDetail ? 'cursor-pointer' : ''
            } ${isSelected ? 'ring-4 ring-primary' : ''}`}
          >
            {selectionMode && (
              <input
                type="checkbox"
                checked={isSelected}
                readOnly
                className="absolute top-2 left-2 w-5 h-5"
              />
            )}
            <p className="font-headline-lg text-headline-lg">{table.label}</p>
            <span className="inline-block px-2 py-0.5 rounded-full bg-surface-card/70 font-label-sm text-label-sm uppercase mt-1">
              {t(`tables.${STATUS_KEY[table.status]}`)}
            </span>
            <p className="text-label-sm mt-1">{t('tables.seats', { count: table.capacity })}</p>
            {elapsedMs !== null && <p className="text-label-sm mt-1">{formatDuration(elapsedMs)}</p>}
            {groupLabels.length > 0 && (
              <p className="text-label-sm mt-1 italic">{t('tables.mergedBadge', { labels: groupLabels.join(', ') })}</p>
            )}
            {!selectionMode && table.currentOrderId && (
              <Link
                href={`/dashboard/orders/${table.currentOrderId}`}
                onClick={(e) => e.stopPropagation()}
                className="mt-2 inline-block text-label-sm underline"
              >
                {t('tables.viewOrder')}
              </Link>
            )}
            {!selectionMode && canManage && table.status !== 'free' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleFree(table);
                }}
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
