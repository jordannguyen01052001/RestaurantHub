'use client';

import { useState } from 'react';
import { RestaurantUser, UserRole } from '@/lib/types';
import { emailToUsername } from '@/lib/username-auth';
import { useLanguage } from '@/lib/hooks/use-language';

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-primary-container text-on-primary-container',
  manager: 'bg-secondary-container text-on-secondary-container',
  employee: 'bg-surface-container-high text-on-surface-variant',
};

export function TeamTableRow({
  member,
  restaurantId,
  isSelf,
  onUpdate,
  onDelete,
}: {
  member: RestaurantUser;
  restaurantId: string;
  isSelf: boolean;
  onUpdate: (
    uid: string,
    updates: Partial<Pick<RestaurantUser, 'displayName' | 'role' | 'status'>>
  ) => Promise<{ activated: boolean | null }>;
  onDelete: (member: RestaurantUser) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(member.displayName);
  const [role, setRole] = useState<UserRole>(member.role);
  const [status, setStatus] = useState(member.status);
  const [saving, setSaving] = useState(false);
  const [followUp, setFollowUp] = useState<{ success: boolean; text: string } | null>(null);
  const { t } = useLanguage();

  const username = emailToUsername(member.email);
  const initials = member.displayName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSave = async () => {
    setSaving(true);
    try {
      const { activated } = await onUpdate(member.id, { displayName, role, status });
      setEditing(false);
      if (activated === true) {
        setFollowUp({ success: true, text: t('team.roleUpdatedReactivated') });
      } else if (activated === false) {
        setFollowUp({
          success: false,
          text: t('team.activationDidntRun', { command: `node scripts/set-staff-claims.js ${member.id} ${restaurantId} ${role}` }),
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!confirm(t('team.removeConfirm', { name: member.displayName }))) return;
    onDelete(member);
  };

  if (editing) {
    return (
      <tr className="border-b border-border-subtle">
        <td colSpan={5} className="px-6 py-4">
          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md flex-1 min-w-[160px]"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md"
            >
              <option value="employee">{t('dashboard.roleEmployee')}</option>
              <option value="manager">{t('dashboard.roleManager')}</option>
              <option value="admin">{t('dashboard.roleAdmin')}</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RestaurantUser['status'])}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md"
            >
              <option value="active">{t('team.statusActive')}</option>
              <option value="inactive">{t('team.statusInactive')}</option>
            </select>
            <button
              onClick={() => setEditing(false)}
              disabled={saving}
              className="px-4 py-2 border border-border-subtle rounded-lg text-label-sm text-on-surface-variant"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-label-sm disabled:opacity-50"
            >
              {saving ? t('menu.saving') : t('common.save')}
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <>
      <tr className="border-b border-border-subtle hover:bg-surface-container-low transition-colors">
        <td className="px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-label-sm text-label-sm font-bold flex-shrink-0">
              {initials}
            </div>
            <div>
              <p className="font-label-md text-label-md">
                {member.displayName} {isSelf && <span className="text-text-muted">{t('team.you')}</span>}
              </p>
              <p className="text-label-sm text-text-muted">{member.email}</p>
            </div>
          </div>
        </td>
        <td className="px-6 py-4 text-body-md text-on-surface-variant">
          {username ? `@${username}` : <span className="text-text-muted italic">{t('team.emailLogin')}</span>}
        </td>
        <td className="px-6 py-4">
          <span className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full uppercase ${ROLE_STYLES[member.role]}`}>
            {t(`dashboard.role${member.role.charAt(0).toUpperCase()}${member.role.slice(1)}`)}
          </span>
        </td>
        <td className="px-6 py-4">
          <span
            className={`font-label-sm text-label-sm px-2.5 py-1 rounded-full ${
              member.status === 'active'
                ? 'bg-[#EDF7EE] text-[#2F6E4A]'
                : 'bg-[#FEF7EA] text-[#D9931E]'
            }`}
          >
            {member.status === 'active' ? t('team.statusActive') : t('team.statusInactive')}
          </span>
        </td>
        <td className="px-6 py-4 text-right">
          <button
            onClick={() => setEditing(true)}
            className="p-2 hover:bg-surface-container-high rounded-full inline-flex text-on-surface-variant"
            aria-label={t('team.editAriaLabel', { name: member.displayName })}
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
          </button>
          {!isSelf && (
            <button
              onClick={handleDelete}
              className="p-2 hover:bg-error-container hover:text-error rounded-full inline-flex text-on-surface-variant ml-1"
              aria-label={t('team.removeAriaLabel', { name: member.displayName })}
            >
              <span className="material-symbols-outlined text-[20px]">delete</span>
            </button>
          )}
        </td>
      </tr>
      {followUp && (
        <tr className={`border-b border-border-subtle ${followUp.success ? 'bg-status-ready/10' : 'bg-status-pending/10'}`}>
          <td colSpan={5} className="px-6 py-3">
            <p className={`font-label-sm text-label-sm ${followUp.success ? 'text-status-ready' : 'text-status-pending'}`}>
              {followUp.text}
            </p>
          </td>
        </tr>
      )}
    </>
  );
}
