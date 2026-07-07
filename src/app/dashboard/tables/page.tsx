'use client';

import { useState } from 'react';
import { useTables } from '@/lib/hooks/use-tables';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { TableGrid } from '@/components/tables/table-grid';
import { useLanguage } from '@/lib/hooks/use-language';

export default function TablesPage() {
  const { canManage } = useRestaurant();
  const { tables, loading, error, addTable, setTableStatus } = useTables();
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [adding, setAdding] = useState(false);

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

  if (loading) return <div className="text-center py-12 text-text-muted">{t('tables.loadingTables')}</div>;
  if (error) return <div className="text-center py-12 text-error">{t('tables.failedToLoad', { error })}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">{t('tables.title')}</h1>

      {canManage && (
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

      <TableGrid tables={tables} canManage={canManage} onSetStatus={setTableStatus} />
    </div>
  );
}
