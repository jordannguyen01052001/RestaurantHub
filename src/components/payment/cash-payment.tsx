'use client';

import { useState } from 'react';
import { useLanguage } from '@/lib/hooks/use-language';

export function CashPayment({
  amount,
  onConfirm,
}: {
  amount: number;
  onConfirm: (changeAmount: number) => void;
}) {
  const [received, setReceived] = useState(amount);
  const change = received - amount;
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-low rounded-lg p-4">
        <p className="text-label-sm text-text-muted">{t('payment.amountDue')}</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>

      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('payment.amountReceived')}</label>
        <input
          type="number"
          value={received}
          onChange={(e) => setReceived(parseInt(e.target.value) || 0)}
          className="mt-1 w-full px-4 py-3 text-body-lg border-2 border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>

      <div className={`rounded-lg p-4 ${change >= 0 ? 'bg-status-ready/10' : 'bg-error-container'}`}>
        <p className={`text-label-sm ${change >= 0 ? 'text-status-ready' : 'text-error'}`}>{t('payment.change')}</p>
        <p className="font-headline-lg text-headline-lg">{change.toLocaleString()}đ</p>
      </div>

      <button
        onClick={() => onConfirm(change)}
        disabled={change < 0}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
      >
        {t('payment.confirmPayment')}
      </button>
    </div>
  );
}
