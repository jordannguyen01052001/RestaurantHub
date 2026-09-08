'use client';

import { OrderItem, RestaurantTable, OrderType } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function CartPanel({
  items,
  total,
  taxAmount,
  vatRatePercent,
  tables,
  orderType,
  onOrderTypeChange,
  tableId,
  onTableIdChange,
  guestCount,
  onGuestCountChange,
  notes,
  onNotesChange,
  onUpdateQuantity,
  onRemove,
  onSubmit,
  submitting,
}: {
  items: OrderItem[];
  total: number;
  taxAmount?: number;
  vatRatePercent?: number;
  tables: RestaurantTable[];
  orderType: OrderType;
  onOrderTypeChange: (type: OrderType) => void;
  tableId: string;
  onTableIdChange: (id: string) => void;
  guestCount: string;
  onGuestCountChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  onUpdateQuantity: (dishId: string, quantity: number, notes?: string) => void;
  onRemove: (dishId: string, notes?: string) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const { t } = useLanguage();
  const grandTotal = taxAmount !== undefined ? total + taxAmount : total;
  const freeTables = (() => {
    const seenGroups = new Set<string>();
    const options: RestaurantTable[] = [];
    for (const table of tables) {
      if (table.currentOrderId) continue;
      if (table.groupTableIds && table.groupTableIds.length > 1) {
        const groupKey = [...table.groupTableIds].sort().join(',');
        if (seenGroups.has(groupKey)) continue;
        seenGroups.add(groupKey);
      }
      options.push(table);
    }
    return options;
  })();
  const selectedTable = tableId ? tables.find((t) => t.id === tableId) : undefined;
  const canSubmit = orderType === 'takeout' || (orderType === 'dine_in' && tableId !== '');

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col cart-print-area">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h2 className="font-headline text-headline-md">{t('orders.yourOrder')}</h2>
      </div>

      <div className="p-gutter-desktop space-y-stack-default">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOrderTypeChange('dine_in')}
            className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
              orderType === 'dine_in'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
            }`}
          >
            {t('orders.dineIn')}
          </button>
          <button
            type="button"
            onClick={() => onOrderTypeChange('takeout')}
            className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
              orderType === 'takeout'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
            }`}
          >
            {t('orders.takeoutOption')}
          </button>
        </div>

        {orderType === 'dine_in' && (
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.chooseTable')}</label>
            <select
              value={tableId}
              onChange={(e) => onTableIdChange(e.target.value)}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option value="">{t('orders.selectTablePlaceholder')}</option>
              {freeTables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.groupTableIds && table.groupTableIds.length > 1
                    ? table.groupTableIds.map((id) => tables.find((t) => t.id === id)?.label).filter(Boolean).join(' + ')
                    : table.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {orderType === 'dine_in' && selectedTable && (
          <div className="flex items-center gap-2 px-3 py-2 bg-surface-container-low rounded-lg text-body-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary">table_restaurant</span>
            <span className="font-medium text-on-surface">{selectedTable.label}</span>
            {selectedTable.section && <span>({selectedTable.section})</span>}
          </div>
        )}

        {orderType === 'dine_in' && (
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.guestCount')}</label>
            <input
              type="number"
              min="1"
              value={guestCount}
              onChange={(e) => onGuestCountChange(e.target.value)}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg"
            />
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-outline">
            <span className="material-symbols-outlined text-[48px] mb-2">shopping_bag</span>
            <span className="font-body-md text-body-md">{t('orders.emptyCart')}</span>
          </div>
        ) : (
          items.map((item) => (
            <div key={`${item.dishId}-${item.notes || ''}`} className="flex flex-col gap-1.5 border-b border-border-subtle pb-3">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="font-label-md text-label-md">{item.dishName}</p>
                  <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUpdateQuantity(item.dishId, item.quantity - 1, item.notes)}
                    className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
                  <button
                    onClick={() => onUpdateQuantity(item.dishId, item.quantity + 1, item.notes)}
                    className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                  >
                    +
                  </button>
                  <button onClick={() => onRemove(item.dishId, item.notes)} className="text-error ml-2">
                    <span className="material-symbols-outlined text-[20px]">delete</span>
                  </button>
                </div>
              </div>
              {item.notes && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-highest text-on-surface-variant text-body-sm w-fit">
                  <span className="material-symbols-outlined text-[14px]">edit_note</span>
                  <span className="truncate max-w-[200px]">{item.notes}</span>
                </div>
              )}
            </div>
          ))
        )}

        <div>
          <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.notes')}</label>
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            rows={2}
            className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="border-t border-border-subtle pt-3 space-y-1">
          <div className="flex justify-between text-body-md text-on-surface-variant">
            <span>{t('orders.subtotal')}</span>
            <span>{total.toLocaleString()}đ</span>
          </div>
          {taxAmount !== undefined && (
            <div className="flex justify-between text-body-md text-on-surface-variant">
              <span>{t('orders.vatLabel', { rate: vatRatePercent ?? 0 })}</span>
              <span>{taxAmount.toLocaleString()}đ</span>
            </div>
          )}
          <div className="flex justify-between font-headline-md text-headline-md pt-1">
            <span>{t('orders.total')}</span>
            <span>{grandTotal.toLocaleString()}đ</span>
          </div>
        </div>

        <button
          onClick={onSubmit}
          disabled={submitting || items.length === 0 || !canSubmit}
          className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {submitting ? t('orders.placingOrder') : t('orders.placeOrder')}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">print</span>
          {t('orders.printPreview')}
        </button>
      </div>
    </div>
  );
}
