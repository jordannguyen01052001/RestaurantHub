'use client';

import { useState } from 'react';
import { RestaurantUser, UserRole } from '@/lib/types';
import { emailToUsername } from '@/lib/username-auth';

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-secondary-container text-on-secondary',
  manager: 'bg-surface-container-highest text-tertiary',
  employee: 'bg-surface-container-highest text-on-surface-variant',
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
  onDelete: (uid: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(member.displayName);
  const [role, setRole] = useState<UserRole>(member.role);
  const [status, setStatus] = useState(member.status);
  const [saving, setSaving] = useState(false);
  const [followUp, setFollowUp] = useState<{ success: boolean; text: string } | null>(null);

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
        setFollowUp({ success: true, text: 'Role updated and re-activated automatically.' });
      } else if (activated === false) {
        setFollowUp({
          success: false,
          text: `Automatic activation didn't run — run this manually: node scripts/set-staff-claims.js ${member.id} ${restaurantId} ${role}`,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Remove ${member.displayName}? This cannot be undone.`)) return;
    await onDelete(member.id);
    setFollowUp({
      success: false,
      text: `One more step — run this to fully revoke access: node scripts/deactivate-staff.js ${member.id}`,
    });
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
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RestaurantUser['status'])}
              className="px-3 py-2 border border-border-subtle rounded-lg text-label-md"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button
              onClick={() => setEditing(false)}
              disabled={saving}
              className="px-4 py-2 border border-border-subtle rounded-lg text-label-sm text-on-surface-variant"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-label-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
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
            <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary flex items-center justify-center font-label-sm text-label-sm font-bold flex-shrink-0">
              {initials}
            </div>
            <div>
              <p className="font-label-md text-label-md">
                {member.displayName} {isSelf && <span className="text-text-muted">(you)</span>}
              </p>
              <p className="text-label-sm text-text-muted">{member.email}</p>
            </div>
          </div>
        </td>
        <td className="px-6 py-4 text-body-md text-on-surface-variant">
          {username ? `@${username}` : <span className="text-text-muted italic">email login</span>}
        </td>
        <td className="px-6 py-4">
          <span className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full uppercase ${ROLE_STYLES[member.role]}`}>
            {member.role}
          </span>
        </td>
        <td className="px-6 py-4">
          <span className="flex items-center gap-1.5 text-label-sm text-on-surface-variant">
            <span className={`w-2 h-2 rounded-full ${member.status === 'active' ? 'bg-status-ready' : 'bg-text-muted'}`} />
            {member.status === 'active' ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td className="px-6 py-4 text-right">
          <button
            onClick={() => setEditing(true)}
            className="p-2 hover:bg-surface-container-high rounded-full inline-flex text-on-surface-variant"
            aria-label={`Edit ${member.displayName}`}
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
          </button>
          {!isSelf && (
            <button
              onClick={handleDelete}
              className="p-2 hover:bg-error-container hover:text-error rounded-full inline-flex text-on-surface-variant ml-1"
              aria-label={`Remove ${member.displayName}`}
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
