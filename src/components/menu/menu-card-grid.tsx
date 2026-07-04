'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';

export function MenuCardGrid({ items }: { items: MenuItem[] }) {
  return (
    <div className="md:hidden grid grid-cols-2 gap-stack-default">
      {items.map((item) => (
        <Link key={item.id} href={`/dashboard/menu/${item.id}`}>
          <div className={`bg-surface-card rounded-xl border border-border-subtle overflow-hidden ${!item.available ? 'opacity-70' : ''}`}>
            <div className="h-28 bg-surface-container-low relative">
              {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
              <div className="absolute top-2 right-2 bg-background/90 px-2 py-1 rounded text-label-sm font-bold text-primary">
                {item.price.toLocaleString()}đ
              </div>
            </div>
            <div className="p-3">
              <p className="font-label-md text-label-md line-clamp-1">{item.name}</p>
              <p className="text-label-sm text-text-muted">{item.category}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
