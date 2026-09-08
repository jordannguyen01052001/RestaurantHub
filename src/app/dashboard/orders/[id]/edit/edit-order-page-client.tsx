'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useOrders } from '@/lib/hooks/use-orders';
import { useLanguage } from '@/lib/hooks/use-language';
import { OrderItemsEditor } from '@/components/orders/order-items-editor';

export function EditOrderPageClient() {
  const params = useParams();
  const orderId = params.id as string;
  const router = useRouter();
  const { t } = useLanguage();
  const { orders, loading, updateItems } = useOrders();
  const order = useMemo(() => orders.find((o) => o.id === orderId), [orders, orderId]);

  if (loading) return <div className="text-center py-12 text-text-muted">{t('orders.loadingOrder')}</div>;
  if (!order) return <div className="text-center py-12 text-error">{t('orders.orderNotFound')}</div>;
  if (order.status === 'paid' || order.status === 'cancelled') {
    router.replace(`/dashboard/orders/${orderId}`);
    return null;
  }

  return (
    <OrderItemsEditor
      order={order}
      onSave={async (items, total, subtotal, taxAmount) => {
        await updateItems(orderId, items, total, subtotal, taxAmount);
        router.push(`/dashboard/orders/${orderId}`);
      }}
      onCancel={() => router.push(`/dashboard/orders/${orderId}`)}
    />
  );
}
