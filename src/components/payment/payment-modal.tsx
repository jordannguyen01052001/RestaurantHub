'use client';

import { useState } from 'react';
import { QRCodeDisplay } from './qr-code-display';
import { CashPayment } from './cash-payment';
import { BankAccount } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function PaymentModal({
  amount,
  orderId,
  bankAccount,
  loading,
  onConfirm,
  onCancel,
}: {
  amount: number;
  orderId: string;
  bankAccount: BankAccount | null;
  loading: boolean;
  onConfirm: (method: 'qr_code' | 'cash', changeAmount?: number) => Promise<void>;
  onCancel: () => void;
}) {
  const [method, setMethod] = useState<'qr_code' | 'cash' | null>(null);
  const [busy, setBusy] = useState(false);
  const { t } = useLanguage();

  const confirm = async (changeAmount?: number) => {
    setBusy(true);
    try {
      await onConfirm(method!, changeAmount);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]">
      <div className="bg-surface-card rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-card border-b border-border-subtle p-gutter-desktop flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">{t('orders.recordPayment')}</h2>
          <button onClick={onCancel} disabled={busy} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop">
          {!method && (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setMethod('qr_code')}
                className="p-6 border-2 border-border-subtle rounded-lg hover:border-primary transition-colors"
              >
                <p className="text-2xl mb-2">📱</p>
                <p className="font-label-md text-label-md">{t('payment.qrCodeOption')}</p>
              </button>
              <button
                onClick={() => setMethod('cash')}
                className="p-6 border-2 border-border-subtle rounded-lg hover:border-secondary transition-colors"
              >
                <p className="text-2xl mb-2">💵</p>
                <p className="font-label-md text-label-md">{t('payment.cashOption')}</p>
              </button>
            </div>
          )}

          {method === 'qr_code' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← {t('common.back')}</button>
              <QRCodeDisplay amount={amount} bankAccount={bankAccount} orderId={orderId} loading={loading} />
              <button
                onClick={() => confirm()}
                disabled={busy}
                className="tap-target w-full bg-status-ready text-white rounded-lg font-label-md text-label-md disabled:opacity-50"
              >
                {busy ? t('payment.processing') : t('payment.customerPaid')}
              </button>
            </div>
          )}

          {method === 'cash' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← {t('common.back')}</button>
              <CashPayment amount={amount} onConfirm={(changeAmount) => confirm(changeAmount)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
