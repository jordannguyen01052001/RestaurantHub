'use client';

import { BankAccount } from '@/lib/types';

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
  if (loading) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">Đang tải...</p>
      </div>
    );
  }

  if (!bankAccount) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">
          Nhà hàng chưa cấu hình tài khoản nhận tiền.
        </p>
        <a href="/dashboard/settings" className="text-primary underline font-label-md text-label-md">
          Đi tới Cài đặt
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
        <p className="text-label-sm text-text-muted">Amount to pay</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>
      <p className="text-label-sm text-text-muted text-center">
        {bankAccount.bankShortName} · {bankAccount.accountNumber} · {bankAccount.accountName}
      </p>
    </div>
  );
}
