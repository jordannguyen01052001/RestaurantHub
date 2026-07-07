'use client';

import { useMenus } from '@/lib/hooks/use-menus';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useLanguage } from '@/lib/hooks/use-language';
import { AccessDenied } from '@/components/common/access-denied';

export default function InventoryPage() {
  const { canManage } = useRestaurant();
  const { menus, loading } = useMenus();
  const { t } = useLanguage();

  if (!canManage) return <AccessDenied message="Inventory is available to managers and admins only." />;
  if (loading) return <div className="text-center py-12 text-text-muted">{t('common.loading')}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">{t('nav.inventory')}</h1>
      <p className="text-text-muted">
        {t('inventory.descriptionPrefix')}{' '}
        <a href="/dashboard/menu" className="text-primary underline">{t('menu.title')}</a>{' '}
        {t('inventory.descriptionSuffix')}
      </p>
      <div className="bg-surface-card border border-border-subtle rounded-xl divide-y divide-border-subtle">
        {menus.map((m) => (
          <div key={m.id} className="flex justify-between items-center px-6 py-4">
            <span className="font-label-md text-label-md">{m.name}</span>
            <span className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full ${m.available ? 'bg-status-ready/20 text-status-ready' : 'bg-error-container text-error'}`}>
              {m.available ? t('inventory.available') : t('inventory.unavailable')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
