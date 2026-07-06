import { Order, OrderType } from './types';

export function getOrderType(order: Pick<Order, 'orderType' | 'tableId'>): OrderType {
  return order.orderType ?? (order.tableId ? 'dine_in' : 'takeout');
}

export function getOrderTypeLabel(order: Pick<Order, 'orderType' | 'tableId'>): string {
  return getOrderType(order) === 'dine_in' ? 'Dine-in' : 'Takeout';
}
