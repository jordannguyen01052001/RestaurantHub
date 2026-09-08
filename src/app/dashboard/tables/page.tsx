'use client';

import { useState, useMemo, useEffect } from 'react';
import { useTables } from '@/lib/hooks/use-tables';
import { useOrders } from '@/lib/hooks/use-orders';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { TableGrid, formatDuration } from '@/components/tables/table-grid';
import { TableDetailDrawer } from '@/components/tables/table-detail-drawer';
import { CategoryTabs } from '@/components/orders/category-tabs';
import { MetricCard } from '@/components/dashboard/metric-card';
import { useLanguage } from '@/lib/hooks/use-language';
import { RestaurantTable } from '@/lib/types';

export default function TablesPage() {
  const { canManage } = useRestaurant();
  const { tables, loading, error, addTable, setTableStatus, mergeTables, transferTable, occupiedCount, totalCount } = useTables();
  const { orders } = useOrders();
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [adding, setAdding] = useState(false);
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const [detailTableId, setDetailTableId] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [areaFilter, setAreaFilter] = useState('All');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label) return;
    setAdding(true);
    try {
      await addTable(label, capacity);
      setLabel('');
    } finally {
      setAdding(false);
    }
  };

  const exitMergeMode = () => {
    setMergeMode(false);
    setSelectedIds([]);
    setMergeError(null);
  };

  const handleToggleSelect = (tableId: string) => {
    setMergeError(null);
    setSelectedIds((prev) => (prev.includes(tableId) ? prev.filter((id) => id !== tableId) : [...prev, tableId]));
  };

  const handleConfirmMerge = async () => {
    const selected = tables.filter((tb) => selectedIds.includes(tb.id));
    if (selected.some((tb) => tb.groupTableIds)) {
      setMergeError(t('tables.mergeErrorAlreadyGrouped'));
      return;
    }
    if (selected.filter((tb) => tb.currentOrderId).length > 1) {
      setMergeError(t('tables.mergeErrorMultipleOrders'));
      return;
    }
    setMerging(true);
    try {
      await mergeTables(selected);
      exitMergeMode();
    } finally {
      setMerging(false);
    }
  };

  const handleTransfer = async (toTable: RestaurantTable) => {
    if (!detailTable) return;
    if (detailTable.groupTableIds) {
      setTransferError(t('tables.transferErrorGrouped'));
      return;
    }
    if (toTable.status !== 'free' || toTable.groupTableIds) {
      setTransferError(t('tables.transferErrorDestinationTaken'));
      return;
    }
    if (!detailTable.currentOrderId) {
      setTransferError(t('tables.transferErrorNoOrder'));
      return;
    }
    setTransferring(true);
    setTransferError(null);
    try {
      await transferTable(detailTable, toTable);
      setDetailTableId(null);
    } catch (err) {
      setTransferError(err instanceof Error ? err.message : t('tables.transferErrorGeneric'));
    } finally {
      setTransferring(false);
    }
  };

  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tb of tables) {
      if (!tb.section) continue;
      counts.set(tb.section, (counts.get(tb.section) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [tables]);

  const filteredTables = useMemo(
    () => (areaFilter === 'All' ? tables : tables.filter((tb) => tb.section === areaFilter)),
    [tables, areaFilter]
  );

  const detailTable = detailTableId ? tables.find((tb) => tb.id === detailTableId) ?? null : null;

  const legendCounts = useMemo(
    () => ({
      free: filteredTables.filter((tb) => tb.status === 'free').length,
      occupied: filteredTables.filter((tb) => tb.status === 'occupied').length,
      reserved: filteredTables.filter((tb) => tb.status === 'reserved').length,
    }),
    [filteredTables]
  );

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const occupancyPercent = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0;

  const activeDineInOrders = useMemo(
    () => orders.filter((o) => o.orderType === 'dine_in' && o.status !== 'paid' && o.status !== 'cancelled'),
    [orders]
  );
  const guestsPresent = activeDineInOrders.reduce((sum, o) => sum + (o.guestCount ?? 0), 0);
  const revenueSoFar = activeDineInOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const avgOccupiedMs = useMemo(() => {
    const occupied = tables.filter((tb) => tb.status === 'occupied' && tb.occupiedSince);
    if (occupied.length === 0) return null;
    return occupied.reduce((sum, tb) => sum + (now - tb.occupiedSince!.getTime()), 0) / occupied.length;
  }, [tables, now]);

  if (loading) return <div className="text-center py-12 text-text-muted">{t('tables.loadingTables')}</div>;
  if (error) return <div className="text-center py-12 text-error">{t('tables.failedToLoad', { error })}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="font-headline-lg text-headline-lg">{t('tables.title')}</h1>
        {!mergeMode ? (
          <button
            onClick={() => setMergeMode(true)}
            className="px-4 py-2 rounded-full font-label-md text-label-md bg-surface-container-low text-on-surface-variant"
          >
            {t('tables.mergeMode')}
          </button>
        ) : (
          <button
            onClick={exitMergeMode}
            className="px-4 py-2 rounded-full font-label-md text-label-md bg-surface-container-low text-on-surface-variant"
          >
            {t('tables.mergeCancel')}
          </button>
        )}
      </div>

      {!mergeMode && areaCounts.length > 0 && (
        <CategoryTabs
          categories={areaCounts}
          active={areaFilter}
          onChange={setAreaFilter}
          allLabel={t('tables.allAreas')}
          allCount={tables.length}
        />
      )}

      {!mergeMode && (
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
            {t('tables.statusFree')}: {legendCounts.free}
          </span>
          <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
            {t('tables.statusOccupied')}: {legendCounts.occupied}
          </span>
          <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
            {t('tables.statusReserved')}: {legendCounts.reserved}
          </span>
        </div>
      )}

      {!mergeMode && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label={t('tables.occupancyRate')}
            value={`${occupancyPercent}%`}
            icon="donut_large"
            iconBg="bg-primary-fixed"
            iconColor="text-primary"
          />
          <MetricCard
            label={t('tables.guestsPresent')}
            value={String(guestsPresent)}
            icon="groups"
            iconBg="bg-secondary-container"
            iconColor="text-secondary"
          />
          <MetricCard
            label={t('tables.revenueSoFar')}
            value={`${revenueSoFar.toLocaleString()}đ`}
            icon="payments"
            iconBg="bg-primary-fixed"
            iconColor="text-tertiary"
          />
          <MetricCard
            label={t('tables.avgTimePerTable')}
            value={avgOccupiedMs !== null ? formatDuration(avgOccupiedMs) : '—'}
            icon="schedule"
            iconBg="bg-surface-container-highest"
            iconColor="text-on-surface-variant"
          />
        </div>
      )}

      {canManage && !mergeMode && (
        <form onSubmit={handleAdd} className="flex gap-2 flex-wrap items-end bg-surface-card p-4 rounded-xl border border-border-subtle">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.tableLabel')}</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t('tables.tableLabelPlaceholder')}
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant">{t('tables.capacity')}</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(parseInt(e.target.value) || 1)}
              min={1}
              className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg w-20"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {t('tables.addTable')}
          </button>
        </form>
      )}

      {mergeError && <p className="text-error text-label-md">{mergeError}</p>}

      <TableGrid
        tables={mergeMode ? tables : filteredTables}
        canManage={canManage}
        onSetStatus={setTableStatus}
        selectionMode={mergeMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onOpenDetail={(table) => setDetailTableId(table.id)}
      />

      {mergeMode && selectedIds.length >= 2 && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-border-subtle p-gutter-desktop flex justify-center z-50">
          <button
            onClick={handleConfirmMerge}
            disabled={merging}
            className="tap-target w-full max-w-md bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {t('tables.mergeConfirm', { count: selectedIds.length })}
          </button>
        </div>
      )}

      {detailTable && (
        <TableDetailDrawer
          table={detailTable}
          order={orders.find((o) => o.id === detailTable.currentOrderId)}
          freeTables={tables.filter((tb) => tb.status === 'free' && !tb.groupTableIds && tb.id !== detailTable.id)}
          onClose={() => setDetailTableId(null)}
          onTransfer={handleTransfer}
          transferring={transferring}
          transferError={transferError}
        />
      )}
    </div>
  );
}
