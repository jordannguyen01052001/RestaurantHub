'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Order, OrderStatus } from '@/lib/types';
import { useOrders } from '@/lib/hooks/use-orders';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { OrderStatusBadge } from './order-status-badge';
import { PaymentModal } from '@/components/payment/payment-modal';

// Confirming an order skips 'preparing' entirely and jumps straight to 'ready' — staff
// serve the food and the only remaining step is payment. 'preparing' is kept in the
// OrderStatus type/styling for any pre-existing data, but new orders never pass through it.
const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pending: 'ready',
  preparing: 'ready',
  ready: null,
  paid: null,
  cancelled: null,
};

const ADVANCE_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: 'Confirm',
  preparing: 'Mark as ready',
};

export function OrderDetail({ order }: { order: Order }) {
  const { updateStatus, recordPayment } = useOrders();
  const { canManage } = useRestaurant();
  const { restaurant, loading: restaurantLoading } = useRestaurantSettings();
  const [showPayment, setShowPayment] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const handleAdvance = async () => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setBusy(true);
    try {
      await updateStatus(order.id, next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop max-w-2xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface font-label-md text-label-md"
      >
        <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        Back
      </button>

      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-headline-lg text-headline-lg">{order.tableLabel || 'Takeout Order'}</h1>
          <p className="text-label-sm text-text-muted">#{order.id.slice(-8)} · {order.createdAt.toLocaleString('vi-VN')}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl p-gutter-desktop">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between border-b border-border-subtle py-2 last:border-0">
            <div>
              <p className="font-label-md text-label-md">{item.dishName}</p>
              <p className="text-label-sm text-text-muted">x{item.quantity}</p>
            </div>
            <p className="font-label-md text-label-md">{item.totalPrice.toLocaleString()}đ</p>
          </div>
        ))}
        <div className="flex justify-between font-headline-md text-headline-md pt-4 mt-2 border-t border-border-subtle">
          <span>Total</span>
          <span>{order.totalAmount.toLocaleString()}đ</span>
        </div>
      </div>

      {order.notes && (
        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4">
          <p className="font-label-sm text-label-sm text-status-pending mb-1">Notes</p>
          <p className="text-body-md">{order.notes}</p>
        </div>
      )}

      {canManage && order.status !== 'paid' && order.status !== 'cancelled' && (
        <div className="space-y-3">
          {NEXT_STATUS[order.status] && (
            <button
              onClick={handleAdvance}
              disabled={busy}
              className="tap-target w-full bg-secondary text-on-secondary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {ADVANCE_LABEL[order.status] || `Mark as ${NEXT_STATUS[order.status]}`}
            </button>
          )}
          {order.status === 'ready' && (
            <button
              onClick={() => setShowPayment(true)}
              className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md"
            >
              Record Payment
            </button>
          )}
        </div>
      )}

      {showPayment && (
        <PaymentModal
          amount={order.totalAmount}
          orderId={order.id}
          bankAccount={restaurant?.settings.bankAccount ?? null}
          loading={restaurantLoading}
          onConfirm={async (method, changeAmount) => {
            await recordPayment(order.id, order.totalAmount, method, changeAmount);
            setShowPayment(false);
          }}
          onCancel={() => setShowPayment(false)}
        />
      )}
    </div>
  );
}
