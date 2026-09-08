'use client';

import { useState, useMemo } from 'react';
import { useTeam } from '@/lib/hooks/use-team';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';
import { RestaurantUser } from '@/lib/types';
import { AccessDenied } from '@/components/common/access-denied';
import { TeamStatCard } from '@/components/team/team-stat-card';
import { TeamTableRow } from '@/components/team/team-table-row';
import { AddEmployeeModal } from '@/components/team/add-employee-modal';

const PAGE_SIZE = 10;

export default function TeamPage() {
  const { canEdit, restaurantId } = useRestaurant();
  const { user } = useAuth();
  const { staff, loading, error, addStaff, updateStaff, removeStaff } = useTeam();
  const { t } = useLanguage();
  const [showAddModal, setShowAddModal] = useState(false);
  const [page, setPage] = useState(0);
  const [deleteResult, setDeleteResult] = useState<{ name: string; fullyDeleted: boolean; uid: string } | null>(null);

  const handleDeleteMember = async (member: RestaurantUser) => {
    setDeleteResult(null);
    const { fullyDeleted } = await removeStaff(member.id);
    setDeleteResult({ name: member.displayName, fullyDeleted, uid: member.id });
  };

  const totalStaff = staff.length;
  const totalAdmins = useMemo(() => staff.filter((s) => s.role === 'admin').length, [staff]);
  const totalManagers = useMemo(() => staff.filter((s) => s.role === 'manager').length, [staff]);
  const totalActive = useMemo(() => staff.filter((s) => s.status === 'active').length, [staff]);

  const pageCount = Math.max(1, Math.ceil(staff.length / PAGE_SIZE));
  const paginated = staff.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const handleAddEmployee = async (
    username: string,
    password: string,
    displayName: string,
    role: Parameters<typeof addStaff>[3]
  ) => {
    const { uid, activated } = await addStaff(username, password, displayName, role);
    return { activated, command: `node scripts/set-staff-claims.js ${uid} ${restaurantId} ${role}` };
  };

  if (!canEdit) {
    return <AccessDenied message="Team management is available to admins only." />;
  }

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-mobile">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-text-main">{t('team.title')}</h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t('team.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg flex items-center gap-base whitespace-nowrap"
        >
          <span className="material-symbols-outlined">person_add</span>
          {t('team.addNewEmployee')}
        </button>
      </header>

      {deleteResult && (
        <div
          className={`p-4 rounded-lg border flex justify-between items-start gap-4 ${
            deleteResult.fullyDeleted
              ? 'bg-status-ready/10 border-status-ready/30'
              : 'bg-status-pending/10 border-status-pending/30'
          }`}
        >
          <div>
            {deleteResult.fullyDeleted ? (
              <p className="font-label-sm text-label-sm text-status-ready">
                {t('team.fullyRemoved', { name: deleteResult.name })}
              </p>
            ) : (
              <>
                <p className="font-label-sm text-label-sm text-status-pending mb-2">
                  {t('team.dataRemovedNoDeactivate', { name: deleteResult.name })}
                </p>
                <code className="block bg-surface-container-highest px-3 py-2 rounded text-label-sm select-all">
                  node scripts/deactivate-staff.js {deleteResult.uid}
                </code>
              </>
            )}
          </div>
          <button
            onClick={() => setDeleteResult(null)}
            className="text-on-surface-variant text-xl leading-none flex-shrink-0"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-mobile md:gap-gutter-desktop">
        <TeamStatCard label={t('team.totalStaff')} value={totalStaff} icon="groups" iconBg="bg-primary-fixed" iconColor="text-primary" />
        <TeamStatCard label={t('team.admins')} value={totalAdmins} icon="shield" iconBg="bg-secondary-container" iconColor="text-on-secondary-container" />
        <TeamStatCard label={t('team.managers')} value={totalManagers} icon="verified" iconBg="bg-surface-container-highest" iconColor="text-tertiary" />
        <TeamStatCard label={t('team.activeNow')} value={totalActive} icon="check_circle" iconBg="bg-status-ready/20" iconColor="text-status-ready" />
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-text-muted">{t('team.loadingTeam')}</div>
        ) : error ? (
          <div className="text-center py-12 text-error">{t('team.failedToLoadTeam', { error })}</div>
        ) : staff.length === 0 ? (
          <p className="text-center py-12 text-text-muted">{t('team.noStaffYet')}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-border-subtle">
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.employeeCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.usernameCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('team.roleCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.statusCol')}</th>
                    <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-right">{t('menu.actionsCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((member) => (
                    <TeamTableRow
                      key={member.id}
                      member={member}
                      restaurantId={restaurantId!}
                      isSelf={member.id === user?.uid}
                      onUpdate={updateStaff}
                      onDelete={handleDeleteMember}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 bg-surface-container-low border-t border-border-subtle flex justify-between items-center">
              <p className="font-label-sm text-label-sm text-text-muted">
                {t('team.showingCount', { shown: Math.min(paginated.length, PAGE_SIZE), total: staff.length })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-high disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px]">chevron_left</span>
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={page >= pageCount - 1}
                  className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-high disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px]">chevron_right</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {showAddModal && (
        <AddEmployeeModal onSubmit={handleAddEmployee} onClose={() => setShowAddModal(false)} />
      )}
    </div>
  );
}
