'use client';

import { Order } from '@/lib/types';
import { getOrderTypeLabel } from '@/lib/order-type';

export function TransactionTable({ orders }: { orders: Order[] }) {
  return (
    <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h3 className="font-headline-md text-headline-md text-on-surface">Transaction History</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">ID</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Table</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Type</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Method</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-desktop py-4 font-label-md text-label-md">#{o.id.slice(-6).toUpperCase()}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.tableLabel || 'Takeout'}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{getOrderTypeLabel(o)}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.paymentMethod === 'qr_code' ? 'QR Code' : 'Cash'}</td>
                <td className="px-gutter-desktop py-4 font-bold text-right">{o.totalAmount.toLocaleString()}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
