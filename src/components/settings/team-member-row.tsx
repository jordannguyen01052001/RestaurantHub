'use client';

import { useState } from 'react';
import { RestaurantUser, UserRole } from '@/lib/types';

export function TeamMemberRow({
  member,
  restaurantId,
  isSelf,
  onUpdate,
  onDelete,
}: {
  member: RestaurantUser;
  restaurantId: string;
  isSelf: boolean;
  onUpdate: (uid: string, updates: Partial<Pick<RestaurantUser, 'displayName' | 'role'>>) => Promise<void>;
  onDelete: (uid: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(member.displayName);
  const [role, setRole] = useState<UserRole>(member.role);
  const [saving, setSaving] = useState(false);
  const [roleChangeCommand, setRoleChangeCommand] = useState('');
  const [deactivateCommand, setDeactivateCommand] = useState('');

  const handleSave = async () => {
    setSaving(true);
    try {
      const roleChanged = role !== member.role;
      await onUpdate(member.id, { displayName, role });
      setEditing(false);
      if (roleChanged) {
        setRoleChangeCommand(`node scripts/set-staff-claims.js ${member.id} ${restaurantId} ${role}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Remove ${member.displayName} from the team? This cannot be undone.`)) return;
    await onDelete(member.id);
    setDeactivateCommand(`node scripts/deactivate-staff.js ${member.id}`);
  };

  if (deactivateCommand) {
    return (
      <div className="px-6 py-4 bg-error-container/30">
        <p className="font-label-sm text-label-sm text-error mb-2">
          {member.displayName} removed from Team. One more step — run this to fully revoke access:
        </p>
        <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
          {deactivateCommand}
        </code>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="px-6 py-4 space-y-3">
        <div className="flex gap-2">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="flex-1 px-3 py-2 border border-border-subtle rounded-lg text-label-md"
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
        </div>
        <div className="flex gap-2">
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
      </div>
    );
  }

  return (
    <div className="px-6 py-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="font-label-md text-label-md">
            {member.displayName} {isSelf && <span className="text-text-muted">(you)</span>}
          </p>
          <p className="text-label-sm text-text-muted">{member.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant uppercase">
            {member.role}
          </span>
          <button
            onClick={() => setEditing(true)}
            className="p-2 hover:bg-surface-container-high rounded-full text-on-surface-variant"
            aria-label={`Edit ${member.displayName}`}
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
          </button>
          {!isSelf && (
            <button
              onClick={handleDelete}
              className="p-2 hover:bg-error-container hover:text-error rounded-full text-on-surface-variant"
              aria-label={`Remove ${member.displayName}`}
            >
              <span className="material-symbols-outlined text-[20px]">delete</span>
            </button>
          )}
        </div>
      </div>
      {roleChangeCommand && (
        <div className="mt-3 p-3 bg-status-pending/10 border border-status-pending/30 rounded-lg">
          <p className="font-label-sm text-label-sm text-status-pending mb-2">
            Role changed — run this so it actually takes effect (the staff member must also
            log out and back in):
          </p>
          <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
            {roleChangeCommand}
          </code>
        </div>
      )}
    </div>
  );
}
