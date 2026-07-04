import { OrderStatus } from '@/lib/types';

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-status-pending/20 text-status-pending',
  preparing: 'bg-status-preparing/20 text-status-preparing',
  ready: 'bg-status-ready/20 text-status-ready',
  paid: 'bg-status-paid/20 text-status-paid',
  cancelled: 'bg-error-container text-error',
};

const LABELS: Record<OrderStatus, string> = {
  pending: 'PENDING',
  preparing: 'PREPARING',
  ready: 'READY',
  paid: 'PAID',
  cancelled: 'CANCELLED',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`px-2 py-0.5 rounded font-label-sm text-label-sm ${STYLES[status]}`}>
      {LABELS[status]}
    </span>
  );
}
