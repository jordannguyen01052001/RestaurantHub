'use client';

import { BankAccount } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function QRCodeDisplay({
  amount,
  bankAccount,
  orderId,
  loading,
}: {
  amount: number;
  bankAccount: BankAccount | null;
  orderId: string;
  loading: boolean;
}) {
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (!bankAccount) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">
          {t('payment.notConfigured')}
        </p>
        <a href="/dashboard/settings" className="text-primary underline font-label-md text-label-md">
          {t('payment.goToSettings')}
        </a>
      </div>
    );
  }

  const addInfo = `Thanh toan don ${orderId.slice(-6).toUpperCase()}`;
  const qrCodeUrl =
    `https://img.vietqr.io/image/${bankAccount.bin}-${bankAccount.accountNumber}-compact2.png` +
    `?amount=${amount}&addInfo=${encodeURIComponent(addInfo)}&accountName=${encodeURIComponent(bankAccount.accountName)}`;

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="bg-white p-4 rounded-lg border-2 border-border-subtle">
        <img src={qrCodeUrl} alt="Payment QR code" className="w-56 h-56" />
      </div>
      <div className="text-center">
        <p className="text-label-sm text-text-muted">{t('payment.amountToPay')}</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>
      <p className="text-label-sm text-text-muted text-center">
        {bankAccount.bankShortName} · {bankAccount.accountNumber} · {bankAccount.accountName}
      </p>
    </div>
  );
}
