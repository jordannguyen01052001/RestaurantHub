'use client';

import { Order } from '@/lib/types';
import { getOrderType } from '@/lib/order-type';
import { useLanguage } from '@/lib/hooks/use-language';

export function TransactionTable({ orders }: { orders: Order[] }) {
  const { t } = useLanguage();

  return (
    <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h3 className="font-headline-md text-headline-md text-on-surface">{t('reports.transactionHistory')}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.idCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.tableCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.typeCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">{t('reports.methodCol')}</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase text-right">{t('reports.amountCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-desktop py-4 font-label-md text-label-md">#{o.id.slice(-6).toUpperCase()}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.tableLabel || t('dashboard.takeout')}</td>
                <td className="px-gutter-desktop py-4 text-body-md">
                  {getOrderType(o) === 'dine_in' ? t('orders.dineIn') : t('orders.takeoutOption')}
                </td>
                <td className="px-gutter-desktop py-4 text-body-md">
                  {o.paymentMethod === 'qr_code' ? t('payment.qrCodeOption') : t('payment.cashOption')}
                </td>
                <td className="px-gutter-desktop py-4 font-bold text-right">{o.totalAmount.toLocaleString()}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
