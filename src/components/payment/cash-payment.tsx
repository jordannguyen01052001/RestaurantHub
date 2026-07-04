'use client';

import { useState } from 'react';

export function CashPayment({
  amount,
  onConfirm,
}: {
  amount: number;
  onConfirm: (changeAmount: number) => void;
}) {
  const [received, setReceived] = useState(amount);
  const change = received - amount;

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-low rounded-lg p-4">
        <p className="text-label-sm text-text-muted">Amount Due</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>

      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Amount Received (đ)</label>
        <input
          type="number"
          value={received}
          onChange={(e) => setReceived(parseInt(e.target.value) || 0)}
          className="mt-1 w-full px-4 py-3 text-body-lg border-2 border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>

      <div className={`rounded-lg p-4 ${change >= 0 ? 'bg-status-ready/10' : 'bg-error-container'}`}>
        <p className={`text-label-sm ${change >= 0 ? 'text-status-ready' : 'text-error'}`}>Change</p>
        <p className="font-headline-lg text-headline-lg">{change.toLocaleString()}đ</p>
      </div>

      <button
        onClick={() => onConfirm(change)}
        disabled={change < 0}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
      >
        Confirm Payment
      </button>
    </div>
  );
}
