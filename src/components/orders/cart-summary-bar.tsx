'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function CartSummaryBar({
  itemCount,
  total,
  onViewCart,
}: {
  itemCount: number;
  total: number;
  onViewCart: () => void;
}) {
  const { t } = useLanguage();
  const visible = itemCount > 0;

  return (
    <div
      className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-lg z-40 transition-transform duration-300 ${
        visible ? 'translate-y-0' : 'translate-y-32'
      }`}
    >
      <div className="bg-secondary text-on-secondary p-4 rounded-2xl shadow-2xl flex justify-between items-center">
        <div className="flex flex-col">
          <span className="font-label-sm text-label-sm opacity-80 uppercase tracking-wider">
            {t('orders.itemsSelected', { count: itemCount })}
          </span>
          <span className="font-headline-md text-headline-md">{total.toLocaleString()}đ</span>
        </div>
        <button
          onClick={onViewCart}
          className="tap-target bg-on-secondary text-secondary px-8 rounded-xl font-bold flex items-center gap-2 active:scale-95 transition-transform"
        >
          <span>{t('orders.viewCart')}</span>
          <span className="material-symbols-outlined">shopping_cart_checkout</span>
        </button>
      </div>
    </div>
  );
}
