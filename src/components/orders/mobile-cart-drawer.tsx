'use client';

import { useState } from 'react';
import { useLanguage } from '@/lib/hooks/use-language';

export function MobileCartDrawer({
  itemCount,
  total,
  children,
}: {
  itemCount: number;
  total: number;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  if (itemCount === 0) return null;

  return (
    <div className="lg:hidden fixed bottom-16 inset-x-0 z-40 px-gutter-mobile pb-2">
      <div className="bg-surface-card rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-gutter-mobile py-3 flex items-center justify-between border-b border-border-subtle shrink-0"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">shopping_bag</span>
            <span className="font-label-lg text-label-lg font-bold">{t('orders.itemsSelected', { count: itemCount })}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline-md text-headline-md text-primary font-bold">{total.toLocaleString()}đ</span>
            <span className="material-symbols-outlined">{expanded ? 'expand_more' : 'expand_less'}</span>
          </div>
        </button>
        {expanded && <div className="overflow-y-auto">{children}</div>}
      </div>
    </div>
  );
}
