'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Order, RestaurantTable } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function TableDetailDrawer({
  table,
  order,
  freeTables,
  onClose,
  onTransfer,
  transferring,
  transferError,
}: {
  table: RestaurantTable;
  order?: Order;
  freeTables: RestaurantTable[];
  onClose: () => void;
  onTransfer: (toTable: RestaurantTable) => Promise<void>;
  transferring: boolean;
  transferError?: string | null;
}) {
  const { t } = useLanguage();
  const [showTransferPicker, setShowTransferPicker] = useState(false);
  const canTransfer = !table.groupTableIds && !!order;

  const handlePickTransfer = async (toTable: RestaurantTable) => {
    await onTransfer(toTable);
    setShowTransferPicker(false);
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-stretch justify-end z-[70]" onClick={onClose}>
      <div
        className="bg-surface-card w-full md:w-[420px] h-[85vh] md:h-full rounded-t-2xl md:rounded-none overflow-y-auto p-gutter-desktop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-headline-md">{table.label}</h2>
          <button onClick={onClose} className="text-on-surface-variant">
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-body-sm text-on-surface-variant mb-4">
          <span>{t('tables.seats', { count: table.capacity })}</span>
          {table.section && <span>· {table.section}</span>}
        </div>

        {!order ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <p className="text-text-muted">{t('tables.tableIsFree')}</p>
            <Link
              href="/dashboard/orders"
              className="px-6 py-3 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
            >
              {t('tables.openTable')}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-stack-default mb-4">
              {order.items.map((item) => (
                <div
                  key={`${item.dishId}-${item.notes || ''}`}
                  className="flex justify-between items-start border-b border-border-subtle pb-2"
                >
                  <div>
                    <p className="font-label-md text-label-md">{item.dishName} × {item.quantity}</p>
                    {item.notes && <p className="text-label-sm text-text-muted">{item.notes}</p>}
                  </div>
                  <p className="text-label-sm text-on-surface-variant">{item.totalPrice.toLocaleString()}đ</p>
                </div>
              ))}
            </div>

            <div className="border-t border-border-subtle pt-3 space-y-1 mb-4">
              {order.taxAmount !== undefined && order.subtotal !== undefined && (
                <>
                  <div className="flex justify-between text-body-md text-on-surface-variant">
                    <span>{t('orders.subtotal')}</span>
                    <span>{order.subtotal.toLocaleString()}đ</span>
                  </div>
                  <div className="flex justify-between text-body-md text-on-surface-variant">
                    <span>{t('tables.vatAmount')}</span>
                    <span>{order.taxAmount.toLocaleString()}đ</span>
                  </div>
                </>
              )}
              <div className="flex justify-between font-headline-md text-headline-md pt-1">
                <span>{t('orders.total')}</span>
                <span>{order.totalAmount.toLocaleString()}đ</span>
              </div>
            </div>

            <div className="space-y-2">
              <Link
                href={`/dashboard/orders/${order.id}/edit`}
                className="block text-center py-3 rounded-lg border border-border-subtle text-on-surface font-label-md text-label-md"
              >
                {t('tables.addMoreItems')}
              </Link>
              <Link
                href={`/dashboard/orders/${order.id}`}
                className="block text-center py-3 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
              >
                {t('tables.printAndCheckout')}
              </Link>
              {canTransfer && (
                <button
                  type="button"
                  onClick={() => setShowTransferPicker(true)}
                  className="block w-full text-center py-3 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
                >
                  {t('tables.transferTable')}
                </button>
              )}
              {transferError && <p className="text-error text-label-sm mt-2">{transferError}</p>}
            </div>
          </>
        )}

        {showTransferPicker && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[80]"
            onClick={() => setShowTransferPicker(false)}
          >
            <div
              className="bg-surface-card rounded-xl p-gutter-desktop w-full max-w-sm mx-4 max-h-[70vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-headline text-headline-sm mb-3">{t('tables.selectDestinationTable')}</h3>
              {freeTables.length === 0 ? (
                <p className="text-text-muted text-body-sm">{t('tables.noFreeTablesToTransfer')}</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {freeTables.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      disabled={transferring}
                      onClick={() => handlePickTransfer(ft)}
                      className="p-3 rounded-lg border border-border-subtle text-label-md text-label-md disabled:opacity-50"
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowTransferPicker(false)}
                className="mt-4 w-full py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
