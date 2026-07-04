'use client';

export function QRCodeDisplay({ amount }: { amount: number }) {
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=momo://pay?amount=${amount}`;

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="bg-white p-4 rounded-lg border-2 border-border-subtle">
        <img src={qrCodeUrl} alt="Payment QR code" className="w-56 h-56" />
      </div>
      <div className="text-center">
        <p className="text-label-sm text-text-muted">Amount to pay</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>
      <p className="text-label-sm text-text-muted text-center">Customer scans with MoMo, QRPAY, or bank app</p>
    </div>
  );
}
