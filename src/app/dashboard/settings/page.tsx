'use client';

import { useState, useEffect } from 'react';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { VIETQR_BANKS } from '@/lib/vietqr-banks';
import { AccessDenied } from '@/components/common/access-denied';
import { useLanguage } from '@/lib/hooks/use-language';

export default function SettingsPage() {
  const { canEdit } = useRestaurant();
  const { restaurant, loading, updateSettings } = useRestaurantSettings();
  const { t } = useLanguage();

  const [bin, setBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [savingHours, setSavingHours] = useState(false);
  const [savedHours, setSavedHours] = useState(false);

  const [vatRatePercent, setVatRatePercent] = useState('');
  const [savingVat, setSavingVat] = useState(false);
  const [savedVat, setSavedVat] = useState(false);

  useEffect(() => {
    const existing = restaurant?.settings.bankAccount;
    if (existing) {
      setBin(existing.bin);
      setAccountNumber(existing.accountNumber);
      setAccountName(existing.accountName);
    }
    if (restaurant?.settings.openTime) setOpenTime(restaurant.settings.openTime);
    if (restaurant?.settings.closeTime) setCloseTime(restaurant.settings.closeTime);
    if (restaurant?.settings.vatRatePercent !== undefined) setVatRatePercent(String(restaurant.settings.vatRatePercent));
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

  const handleSaveHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openTime || !closeTime) return;
    setSavingHours(true);
    setSavedHours(false);
    try {
      await updateSettings({ openTime, closeTime });
      setSavedHours(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingHours(false);
    }
  };

  const handleSaveVat = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = vatRatePercent.trim() === '' ? undefined : Number(vatRatePercent);
    if (parsed !== undefined && (Number.isNaN(parsed) || parsed < 0 || parsed > 100)) return;
    setSavingVat(true);
    setSavedVat(false);
    try {
      await updateSettings({ vatRatePercent: parsed });
      setSavedVat(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingVat(false);
    }
  };

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">{t('nav.settings')}</h1>
      <p className="text-text-muted">
        {t('settings.configTextPrefix')}{' '}
        <a href="/dashboard/team" className="text-primary underline">{t('nav.team')}</a>{t('settings.configTextSuffix')}
      </p>

      <div className="bg-surface-card border border-border-subtle rounded-lg p-6 max-w-md">
        <h2 className="font-headline text-headline-md font-semibold text-on-surface mb-4">{t('settings.bankAccountSection')}</h2>
        {loading ? (
          <p className="text-text-muted">{t('common.loading')}</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.bank')}</label>
              <select
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              >
                <option value="">{t('settings.selectBankPlaceholder')}</option>
                {VIETQR_BANKS.map((b) => (
                  <option key={b.bin} value={b.bin}>{b.shortName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.accountNumber')}</label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.accountHolderName')}</label>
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
              {saving ? t('menu.saving') : t('common.save')}
            </button>
            {saved && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
          </form>
        )}
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-lg p-6 max-w-md">
        <h2 className="font-headline text-headline-md font-semibold text-on-surface mb-4">{t('settings.operatingHoursSection')}</h2>
        <form onSubmit={handleSaveHours} className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.openTime')}</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div className="flex-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.closeTime')}</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingHours}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {savingHours ? t('menu.saving') : t('common.save')}
          </button>
          {savedHours && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
        </form>
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-lg p-6 max-w-md">
        <h2 className="font-headline text-headline-md font-semibold text-on-surface mb-4">{t('settings.vatSection')}</h2>
        <form onSubmit={handleSaveVat} className="space-y-4">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('settings.vatRatePercent')}</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={vatRatePercent}
              onChange={(e) => setVatRatePercent(e.target.value)}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg"
            />
            <p className="text-body-sm text-on-surface-variant mt-1">{t('settings.vatRateHint')}</p>
          </div>
          <button
            type="submit"
            disabled={savingVat}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {savingVat ? t('menu.saving') : t('common.save')}
          </button>
          {savedVat && <p className="text-status-ready text-label-sm">{t('settings.saved')}</p>}
        </form>
      </div>
    </div>
  );
}
