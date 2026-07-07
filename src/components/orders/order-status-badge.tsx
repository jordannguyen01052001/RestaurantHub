'use client';

import { OrderStatus } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-status-pending/20 text-status-pending',
  preparing: 'bg-status-preparing/20 text-status-preparing',
  ready: 'bg-status-ready/20 text-status-ready',
  paid: 'bg-status-paid/20 text-status-paid',
  cancelled: 'bg-error-container text-error',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useLanguage();
  return (
    <span className={`px-2 py-0.5 rounded font-label-sm text-label-sm ${STYLES[status]}`}>
      {t(`status.${status}`)}
    </span>
  );
}
