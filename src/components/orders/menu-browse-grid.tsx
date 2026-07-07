'use client';

import { MenuItem } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function MenuBrowseGrid({
  items,
  onAdd,
  emptyMessage,
}: {
  items: MenuItem[];
  onAdd: (item: MenuItem) => void;
  emptyMessage?: string;
}) {
  const { t } = useLanguage();

  if (items.length === 0) {
    return <p className="text-center text-text-muted py-12">{emptyMessage ?? t('orders.noDishesInCategory')}</p>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-stack-default md:gap-gutter-desktop">
      {items.map((dish) => (
        <div
          key={dish.id}
          className="bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col group transition-all hover:shadow-lg"
        >
          <div className="h-32 md:h-40 overflow-hidden relative bg-surface-container-low">
            {dish.image ? (
              <img
                src={dish.image}
                alt={dish.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-4xl">restaurant</span>
              </div>
            )}
            <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-label-sm font-bold text-primary">
              {dish.price.toLocaleString()}đ
            </div>
          </div>
          <div className="p-3 flex flex-col flex-1">
            <h3 className="font-label-md text-label-md text-on-surface line-clamp-1">{dish.name}</h3>
            <p className="text-label-sm text-on-surface-variant mt-1 line-clamp-2">{dish.description}</p>
            <button
              onClick={() => onAdd(dish)}
              className="mt-auto tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md flex items-center justify-center gap-2 active:scale-95 transition-transform mt-3"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>{t('orders.add')}</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
