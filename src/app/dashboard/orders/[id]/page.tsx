'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { OrderDetail } from '@/components/orders/order-detail';

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;
  const { orders, loading } = useOrders();
  const order = useMemo(() => orders.find((o) => o.id === orderId), [orders, orderId]);

  if (loading) return <div className="text-center py-12 text-text-muted">Loading order...</div>;
  if (!order) return <div className="text-center py-12 text-error">Order not found</div>;

  return <OrderDetail order={order} />;
}
