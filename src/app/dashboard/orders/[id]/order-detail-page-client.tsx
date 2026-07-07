'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useLanguage } from '@/lib/hooks/use-language';
import { OrderDetail } from '@/components/orders/order-detail';

export function OrderDetailPageClient() {
  const params = useParams();
  const orderId = params.id as string;
  const { orders, loading } = useOrders();
  const order = useMemo(() => orders.find((o) => o.id === orderId), [orders, orderId]);
  const { t } = useLanguage();

  if (loading) return <div className="text-center py-12 text-text-muted">{t('orders.loadingOrder')}</div>;
  if (!order) return <div className="text-center py-12 text-error">{t('orders.orderNotFound')}</div>;

  return <OrderDetail order={order} />;
}
