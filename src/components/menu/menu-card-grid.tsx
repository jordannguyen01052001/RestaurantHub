'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useLanguage } from '@/lib/hooks/use-language';

export function MenuCardGrid({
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
  const { deleteMenu } = useMenus();
  const { t } = useLanguage();

  const handleDelete = (e: React.MouseEvent, item: MenuItem) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm(t('menu.deleteConfirm', { name: item.name }))) {
      deleteMenu(item.id);
    }
  };

  return (
    <div className="md:hidden grid [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))] gap-gutter-menu-grid">
      {items.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        const cardInner = (
          <div
            className={`bg-surface-card rounded-xl border border-border-subtle overflow-hidden ${!item.available ? 'opacity-70' : ''} ${isSelected ? 'ring-4 ring-primary' : ''}`}
          >
            <div className="h-28 bg-surface-container-low relative">
              {bestsellerDishIds?.has(item.id) && (
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-primary text-on-primary font-label-sm text-label-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                  {t('orders.bestsellerBadge')}
                </span>
              )}
              {item.image && (
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute top-2 right-2 bg-background/90 px-2 py-1 rounded text-label-sm font-bold text-primary">
                {item.price.toLocaleString()}đ
              </div>
              {selectionMode ? (
                <input
                  type="checkbox"
                  checked={isSelected}
                  readOnly
                  className="absolute bottom-2 right-2 w-5 h-5"
                />
              ) : (
                <button
                  onClick={(e) => handleDelete(e, item)}
                  className="absolute top-2 left-2 w-8 h-8 rounded-full bg-background/90 flex items-center justify-center text-error"
                  aria-label={t('menu.deleteAriaLabel', { name: item.name })}
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              )}
            </div>
            <div className="p-3">
              <p className="font-headline text-headline-sm line-clamp-2">{item.name}</p>
              <p className="text-body-sm text-on-surface-variant line-clamp-2">{item.category}</p>
            </div>
          </div>
        );

        return selectionMode ? (
          <div key={item.id} onClick={() => onToggleSelect(item.id)} className="cursor-pointer">
            {cardInner}
          </div>
        ) : (
          <Link key={item.id} href={`/dashboard/menu/${item.id}`}>
            {cardInner}
          </Link>
        );
      })}
    </div>
  );
}
