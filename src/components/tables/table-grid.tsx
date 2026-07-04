'use client';

import Link from 'next/link';
import { RestaurantTable } from '@/lib/types';

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'bg-status-ready/10 border-status-ready text-status-ready',
  occupied: 'bg-status-pending/10 border-status-pending text-status-pending',
  reserved: 'bg-secondary/10 border-secondary text-secondary',
};

export function TableGrid({
  tables,
  onSetStatus,
}: {
  tables: RestaurantTable[];
  onSetStatus: (tableId: string, status: RestaurantTable['status']) => Promise<void>;
}) {
  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">No tables configured yet</p>;
  }

  const handleFree = (table: RestaurantTable) => {
    if (!confirm(`Mark ${table.label} as free? Use this if a customer left without a formal checkout.`)) return;
    onSetStatus(table.id, 'free');
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => (
        <div
          key={table.id}
          className={`border-2 rounded-xl p-4 text-center ${STATUS_STYLES[table.status]}`}
        >
          <p className="font-headline-md text-headline-md">{table.label}</p>
          <p className="font-label-sm text-label-sm uppercase mt-1">{table.status}</p>
          <p className="text-label-sm mt-1">{table.capacity} seats</p>
          {table.currentOrderId && (
            <Link
              href={`/dashboard/orders/${table.currentOrderId}`}
              className="mt-2 inline-block text-label-sm underline"
            >
              View order
            </Link>
          )}
          {table.status !== 'free' && (
            <button
              onClick={() => handleFree(table)}
              className="mt-2 block w-full text-label-sm underline text-on-surface-variant"
            >
              Free Table
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
