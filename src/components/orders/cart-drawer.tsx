'use client';

import { useState } from 'react';
import { OrderItem, RestaurantTable, OrderType } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function CartDrawer({
  items,
  total,
  tables,
  onUpdateQuantity,
  onRemove,
  onClose,
  onSubmit,
  submitting,
}: {
  items: OrderItem[];
  total: number;
  tables: RestaurantTable[];
  onUpdateQuantity: (dishId: string, quantity: number) => void;
  onRemove: (dishId: string) => void;
  onClose: () => void;
  onSubmit: (orderType: OrderType, tableId: string | null, notes: string, guestCount?: number) => Promise<void>;
  submitting: boolean;
}) {
  const { t } = useLanguage();
  const [orderType, setOrderType] = useState<OrderType>('takeout');
  const [tableId, setTableId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [guestCount, setGuestCount] = useState('');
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

  const canSubmit = orderType === 'takeout' || (orderType === 'dine_in' && tableId !== '');

  const handleSubmit = async () => {
    const parsedGuestCount = guestCount.trim() === '' ? undefined : Number(guestCount);
    await onSubmit(orderType, orderType === 'dine_in' ? tableId : null, notes, parsedGuestCount);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-[60]">
      <div className="bg-surface-card rounded-t-2xl md:rounded-2xl shadow-2xl w-full md:max-w-lg max-h-[calc(100vh-5rem)] md:max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-card border-b border-border-subtle p-gutter-desktop flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">{t('orders.yourOrder')}</h2>
          <button onClick={onClose} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop space-y-stack-default pb-8">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOrderType('dine_in')}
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
              onClick={() => setOrderType('takeout')}
              className={`flex-1 py-3 rounded-lg font-label-md text-label-md border ${
                orderType === 'takeout'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-low text-on-surface-variant border-border-subtle'
              }`}
            >
              {t('orders.takeoutOption')}
            </button>
          </div>

          {items.map((item) => (
            <div key={item.dishId} className="flex justify-between items-center border-b border-border-subtle pb-3">
              <div className="flex-1">
                <p className="font-label-md text-label-md">{item.dishName}</p>
                <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ {t('orders.each')}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity - 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  −
                </button>
                <span className="w-6 text-center font-label-md text-label-md">{item.quantity}</span>
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity + 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  +
                </button>
                <button onClick={() => onRemove(item.dishId)} className="text-error ml-2">
                  <span className="material-symbols-outlined text-[20px]">delete</span>
                </button>
              </div>
            </div>
          ))}

          {orderType === 'dine_in' && (
            <div>
              <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.chooseTable')}</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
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

          {orderType === 'dine_in' && (
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.guestCount')}</label>
              <input
                type="number"
                min="1"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
          )}

          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">{t('orders.notes')}</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-between font-headline-md text-headline-md pt-2">
            <span>{t('orders.total')}</span>
            <span>{total.toLocaleString()}đ</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || items.length === 0 || !canSubmit}
            className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {submitting ? t('orders.placingOrder') : t('orders.placeOrder')}
          </button>
        </div>
      </div>
    </div>
  );
}
