'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useLanguage } from '@/lib/hooks/use-language';

export function MenuTable({
  items,
  bestsellerDishIds,
  selectionMode,
  selectedIds,
  onToggleSelect,
}: {
  items: MenuItem[];
  bestsellerDishIds?: Set<string>;
  selectionMode: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}) {
  const { updateMenu, deleteMenu } = useMenus();
  const { t } = useLanguage();

  const handleDelete = (item: MenuItem) => {
    if (confirm(t('menu.deleteConfirm', { name: item.name }))) {
      deleteMenu(item.id);
    }
  };

  return (
    <div className="hidden md:block bg-surface-card border border-border-subtle rounded-xl shadow-sm overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low border-b border-border-subtle">
            {selectionMode && <th className="px-6 py-4 w-10"></th>}
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.itemDetailsCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.categoryCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted">{t('menu.priceCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-center">{t('menu.statusCol')}</th>
            <th className="px-6 py-4 font-label-md text-label-md text-text-muted text-right">{t('menu.actionsCol')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {items.map((item) => (
            <tr key={item.id} className={`hover:bg-surface-container-low transition-colors ${!item.available ? 'opacity-70' : ''}`}>
              {selectionMode && (
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => onToggleSelect(item.id)}
                    className="w-5 h-5"
                  />
                </td>
              )}
              <td className="px-6 py-4">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-surface-container-low ${!item.available ? 'grayscale' : ''}`}>
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    {bestsellerDishIds?.has(item.id) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-md bg-primary text-on-primary font-label-sm text-label-sm">
                        <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                        {t('orders.bestsellerBadge')}
                      </span>
                    )}
                    <p className="font-label-md text-label-md text-text-main">{item.name}</p>
                    <p className="font-label-sm text-label-sm text-text-muted truncate max-w-[200px]">{item.description}</p>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="bg-surface-container-highest px-3 py-1 rounded-full font-label-sm text-label-sm text-on-surface-variant">
                  {item.category}
                </span>
              </td>
              <td className="px-6 py-4 font-label-md text-label-md text-text-main">{item.price.toLocaleString()}đ</td>
              <td className="px-6 py-4">
                <div className="flex justify-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.available}
                      onChange={(e) => updateMenu(item.id, { available: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-surface-container-highest rounded-full peer-checked:bg-primary transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                  </label>
                </div>
              </td>
              <td className="px-6 py-4 text-right">
                <Link href={`/dashboard/menu/${item.id}`} className="p-2 hover:bg-surface-container-high rounded-full inline-flex text-on-surface-variant">
                  <span className="material-symbols-outlined">edit</span>
                </Link>
                <button
                  onClick={() => handleDelete(item)}
                  className="p-2 hover:bg-error-container hover:text-error rounded-full inline-flex text-on-surface-variant ml-1"
                  aria-label={t('menu.deleteAriaLabel', { name: item.name })}
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
