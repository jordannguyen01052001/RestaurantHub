'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';
import { useLanguage } from '@/lib/hooks/use-language';

export function MenuCardGrid({ items }: { items: MenuItem[] }) {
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
    <div className="md:hidden grid [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))] gap-gutter-menu-grid">
      {items.map((item) => (
        <Link key={item.id} href={`/dashboard/menu/${item.id}`}>
          <div className={`bg-surface-card rounded-xl border border-border-subtle overflow-hidden ${!item.available ? 'opacity-70' : ''}`}>
            <div className="h-28 bg-surface-container-low relative">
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
              <button
                onClick={(e) => handleDelete(e, item)}
                className="absolute top-2 left-2 w-8 h-8 rounded-full bg-background/90 flex items-center justify-center text-error"
                aria-label={t('menu.deleteAriaLabel', { name: item.name })}
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
            <div className="p-3">
              <p className="font-headline-sm text-headline-sm line-clamp-2">{item.name}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{item.category}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
