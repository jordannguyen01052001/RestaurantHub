'use client';

import { useState } from 'react';
import { MenuItem } from '@/lib/types';
import { useLanguage } from '@/lib/hooks/use-language';

export function MenuBrowseGrid({
  items,
  onAdd,
  emptyMessage,
  bestsellerDishIds,
}: {
  items: MenuItem[];
  onAdd: (item: MenuItem, notes?: string) => void;
  emptyMessage?: string;
  bestsellerDishIds?: Set<string>;
}) {
  const { t } = useLanguage();
  const [notePromptFor, setNotePromptFor] = useState<MenuItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  if (items.length === 0) {
    return <p className="text-center text-text-muted py-12">{emptyMessage ?? t('orders.noDishesInCategory')}</p>;
  }

  return (
    <>
    <div className="grid [grid-template-columns:repeat(auto-fill,minmax(160px,1fr))] gap-stack-default md:gap-gutter-desktop">
      {items.map((dish) => (
        <div
          key={dish.id}
          className="bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col group transition-all hover:shadow-lg"
        >
          <div className="relative w-full aspect-[16/10] overflow-hidden bg-surface-container-low">
            {bestsellerDishIds?.has(dish.id) && (
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-primary text-on-primary font-label-sm text-label-sm shadow-sm flex items-center gap-1 z-10">
                <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                {t('orders.bestsellerBadge')}
              </span>
            )}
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
            <div className="absolute top-2 right-2 bg-white/92 backdrop-blur px-2 py-1 rounded-full text-label-sm font-bold text-primary">
              {dish.price.toLocaleString()}đ
            </div>
          </div>
          <div className="p-3 flex flex-col flex-1">
            <h3 className="font-label-md text-label-md text-on-surface line-clamp-2">{dish.name}</h3>
            <p className="text-label-sm text-on-surface-variant mt-1 line-clamp-2">{dish.description}</p>
            <button
              onClick={() => { setNotePromptFor(dish); setNoteDraft(''); }}
              className="mt-auto w-full h-11 rounded-xl bg-primary text-on-primary font-label-md text-label-md flex items-center justify-center gap-1 active:scale-95 transition-transform mt-3"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>{t('orders.add')}</span>
            </button>
          </div>
        </div>
      ))}
    </div>
      {notePromptFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70]" onClick={() => setNotePromptFor(null)}>
          <div className="bg-surface-card rounded-xl p-gutter-desktop w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-headline text-headline-sm text-on-surface mb-2">{notePromptFor.name}</h3>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{t('orders.itemNoteLabel')}</label>
            <input
              autoFocus
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={t('orders.itemNotePlaceholder')}
              className="w-full px-3 py-2 border border-border-subtle rounded-lg mb-4"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onAdd(notePromptFor, noteDraft.trim() || undefined);
                  setNotePromptFor(null);
                }
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNotePromptFor(null)}
                className="flex-1 py-2 rounded-lg border border-border-subtle text-on-surface-variant font-label-md text-label-md"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => { onAdd(notePromptFor, noteDraft.trim() || undefined); setNotePromptFor(null); }}
                className="flex-1 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
              >
                {t('orders.add')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
