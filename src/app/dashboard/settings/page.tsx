'use client';

import { useState } from 'react';
import { useTeam } from '@/lib/hooks/use-team';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { UserRole } from '@/lib/types';
import { isValidUsername } from '@/lib/username-auth';

export default function SettingsPage() {
  const { canEdit, restaurantId } = useRestaurant();
  const { staff, loading, error, addStaff } = useTeam();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [activationCommand, setActivationCommand] = useState('');

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setActivationCommand('');

    if (!isValidUsername(username)) {
      setFormError('Username must be 3-30 characters: lowercase letters, numbers, "_" or "." only.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (!displayName) {
      setFormError('Please enter a display name.');
      return;
    }

    setCreating(true);
    try {
      const { uid } = await addStaff(username, password, displayName, role);
      setActivationCommand(`node scripts/set-staff-claims.js ${uid} ${restaurantId} ${role}`);
      setUsername('');
      setPassword('');
      setDisplayName('');
      setRole('employee');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create staff account');
    } finally {
      setCreating(false);
    }
  };

  if (!canEdit) {
    return (
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <p className="text-error">Only admins can manage the team.</p>
      </div>
    );
  }

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <h1 className="font-headline-lg text-headline-lg">Team</h1>

      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
        <h2 className="font-headline-md text-headline-md mb-4">Add Staff</h2>
        <form onSubmit={handleAddStaff} className="space-y-stack-loose max-w-md">
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Username *</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. an.nguyen"
              required
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Display Name *</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Role *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          {formError && <p className="text-error text-label-sm">{formError}</p>}
          <button
            type="submit"
            disabled={creating}
            className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'Add Staff'}
          </button>
        </form>

        {activationCommand && (
          <div className="mt-4 p-4 bg-status-pending/10 border border-status-pending/30 rounded-lg">
            <p className="font-label-sm text-label-sm text-status-pending mb-2">
              Account created — one more step. Run this command to activate it:
            </p>
            <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
              {activationCommand}
            </code>
            <p className="text-label-sm text-text-muted mt-2">
              Until then, this account cannot log in and read data (Firestore rules require
              this activation step — see FIRESTORE_RULES.md).
            </p>
          </div>
        )}
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl overflow-hidden">
        <div className="p-gutter-desktop border-b border-border-subtle">
          <h2 className="font-headline-md text-headline-md">Current Team</h2>
        </div>
        {loading ? (
          <div className="text-center py-8 text-text-muted">Loading team...</div>
        ) : error ? (
          <div className="text-center py-8 text-error">Failed to load team: {error}</div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {staff.length === 0 ? (
              <p className="text-center py-8 text-text-muted">No staff yet</p>
            ) : (
              staff.map((member) => (
                <div key={member.id} className="flex justify-between items-center px-6 py-4">
                  <div>
                    <p className="font-label-md text-label-md">{member.displayName}</p>
                    <p className="text-label-sm text-text-muted">{member.email}</p>
                  </div>
                  <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant uppercase">
                    {member.role}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
