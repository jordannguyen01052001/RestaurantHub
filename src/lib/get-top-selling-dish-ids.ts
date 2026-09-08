import { Order } from '@/lib/types';

export function getTopSellingDishIds(orders: Order[], limit: number): Set<string> {
  const quantityByDish = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items) {
      quantityByDish.set(item.dishId, (quantityByDish.get(item.dishId) || 0) + item.quantity);
    }
  }
  return new Set(
    Array.from(quantityByDish.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([dishId]) => dishId)
  );
}
