export interface BankAccount {
  bin: string; // VietQR bank BIN code, e.g. "970436" for Vietcombank
  bankShortName: string; // e.g. "Vietcombank" — display only
  accountNumber: string;
  accountName: string; // account holder name, as registered with the bank
}

export interface Restaurant {
  id: string;
  name: string;
  owner: string;
  createdAt: Date;
  updatedAt: Date;
  settings: {
    currency: 'VND' | 'USD';
    timezone: string;
    language: 'vi' | 'en';
    bankAccount: BankAccount | null;
    openTime?: string;
    closeTime?: string;
    vatRatePercent?: number;
  };
}
