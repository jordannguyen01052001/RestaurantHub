'use client';

import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { AccessDenied } from '@/components/common/access-denied';

export default function SettingsPage() {
  const { canEdit } = useRestaurant();

  if (!canEdit) {
    return <AccessDenied message="Only admins can access settings." />;
  }

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Settings</h1>
      <p className="text-text-muted">
        Restaurant configuration options will live here. Looking to manage staff? Head to{' '}
        <a href="/dashboard/team" className="text-primary underline">Team</a>.
      </p>
    </div>
  );
}
