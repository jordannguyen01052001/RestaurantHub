'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useMenus } from '@/lib/hooks/use-menus';
import { DishForm } from '@/components/menu/dish-form';
import { useLanguage } from '@/lib/hooks/use-language';

export function EditDishPageClient() {
  const params = useParams();
  const dishId = params.id as string;
  const { menus, updateMenu } = useMenus();
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const { t } = useLanguage();

  const dish = useMemo(() => menus.find((m) => m.id === dishId), [menus, dishId]);

  const handleUpdate = async (data: { name: string; category: string; price: number; description: string; image: string }) => {
    setUpdating(true);
    try {
      await updateMenu(dishId, data);
      router.push('/dashboard/menu');
    } finally {
      setUpdating(false);
    }
  };

  if (!dish) return <div className="text-center py-12 text-error">{t('menu.dishNotFound')}</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop max-w-2xl space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">{t('menu.editDish')}</h1>
      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
        <DishForm
          initialData={dish}
          onSubmit={handleUpdate}
          onCancel={() => router.push('/dashboard/menu')}
          loading={updating}
        />
      </div>
    </div>
  );
}
