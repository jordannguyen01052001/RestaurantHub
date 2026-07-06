'use client';

import { useState, useEffect } from 'react';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { VIETQR_BANKS } from '@/lib/vietqr-banks';
import { AccessDenied } from '@/components/common/access-denied';

export default function SettingsPage() {
  const { canEdit } = useRestaurant();
  const { restaurant, loading, updateSettings } = useRestaurantSettings();

  const [bin, setBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = restaurant?.settings.bankAccount;
    if (existing) {
      setBin(existing.bin);
      setAccountNumber(existing.accountNumber);
      setAccountName(existing.accountName);
    }
  }, [restaurant]);

  if (!canEdit) {
    return <AccessDenied message="Only admins can access settings." />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bin || !accountNumber || !accountName) return;
    const bank = VIETQR_BANKS.find((b) => b.bin === bin);
    if (!bank) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings({
        bankAccount: { bin, bankShortName: bank.shortName, accountNumber, accountName },
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Settings</h1>
      <p className="text-text-muted">
        Restaurant configuration options will live here. Looking to manage staff? Head to{' '}
        <a href="/dashboard/team" className="text-primary underline">Team</a>.
      </p>

      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle max-w-md">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-4">Tài khoản nhận tiền</h2>
        {loading ? (
          <p className="text-text-muted">Đang tải...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Ngân hàng</label>
              <select
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              >
                <option value="">-- Chọn ngân hàng --</option>
                {VIETQR_BANKS.map((b) => (
                  <option key={b.bin} value={b.bin}>{b.shortName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Số tài khoản</label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Tên chủ tài khoản</label>
              <input
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
            {saved && <p className="text-status-ready text-label-sm">Đã lưu.</p>}
          </form>
        )}
      </div>
    </div>
  );
}
