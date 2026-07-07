'use client';

import { useState } from 'react';
import { UserRole } from '@/lib/types';
import { isValidUsername } from '@/lib/username-auth';
import { useLanguage } from '@/lib/hooks/use-language';

export function AddEmployeeModal({
  onSubmit,
  onClose,
}: {
  onSubmit: (
    username: string,
    password: string,
    displayName: string,
    role: UserRole
  ) => Promise<{ activated: boolean; command: string }>;
  onClose: () => void;
}) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('employee');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ activated: boolean; command: string } | null>(null);
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!displayName) {
      setError(t('team.pleaseEnterFullName'));
      return;
    }
    if (!isValidUsername(username)) {
      setError(t('team.usernameValidation'));
      return;
    }
    if (password.length < 8) {
      setError(t('team.passwordValidation'));
      return;
    }

    setSaving(true);
    try {
      setResult(await onSubmit(username, password, displayName, role));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('team.failedToCreateEmployee'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]">
      <div className="bg-surface-card rounded-xl shadow-2xl max-w-md w-full">
        <div className="p-gutter-desktop border-b border-border-subtle flex justify-between items-center">
          <div>
            <h2 className="font-headline-md text-headline-md">
              {result ? t('team.employeeAdded') : t('team.addNewEmployee')}
            </h2>
          </div>
          <button onClick={onClose} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop">
          {result ? (
            <div className="space-y-4">
              {result.activated ? (
                <p className="text-body-md text-on-surface">
                  {t('team.activatedMessage')}
                </p>
              ) : (
                <>
                  <p className="text-body-md text-on-surface">
                    {t('team.notActivatedMessage')}
                  </p>
                  <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
                    {result.command}
                  </code>
                  <p className="text-label-sm text-text-muted">
                    {t('team.untilThenNote')}
                  </p>
                </>
              )}
              <button
                onClick={onClose}
                className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md"
              >
                {t('team.done')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-stack-loose">
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('team.fullName')}</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('team.fullNamePlaceholder')}
                  required
                  className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">Username</label>
                <div className="mt-1 relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">@</span>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    placeholder="jdoe_admin"
                    required
                    className="w-full pl-8 pr-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.password')}</label>
                <div className="mt-1 relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    className="w-full px-4 py-3 pr-12 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                <p className="text-label-sm text-text-muted mt-1">{t('team.passwordHint')}</p>
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant">{t('team.accessRole')}</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  <option value="employee">{t('team.roleEmployeeOption')}</option>
                  <option value="manager">{t('dashboard.roleManager')}</option>
                  <option value="admin">{t('dashboard.roleAdmin')}</option>
                </select>
              </div>

              {error && <p className="text-error text-label-sm">{error}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="tap-target flex-1 border border-border-subtle text-on-surface-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-low disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="tap-target flex-1 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
                >
                  {saving ? t('menu.saving') : t('team.saveEmployee')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
