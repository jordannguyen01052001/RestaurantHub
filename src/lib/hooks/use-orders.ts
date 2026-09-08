'use client';

import { useEffect, useState, useCallback } from 'react';
import { Order, OrderItem } from '../types';
import { subscribeToOrders, createOrder, updateOrderStatus, updateOrderItems, createTransaction } from '../firestore';
import { useAuth } from './use-auth';

export function useOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    setError(null);
    return subscribeToOrders(
      user.restaurantId,
      (o) => {
        setOrders(o);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [user?.restaurantId]);

  const createNewOrder = useCallback(
    async (
      items: OrderItem[],
      totalAmount: number,
      orderType: Order['orderType'],
      tableId: string | null,
      tableLabel: string | null,
      tableIds: string[] | null,
      notes?: string,
      guestCount?: number,
      subtotal?: number,
      taxAmount?: number
    ) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, orderType, tableId, tableLabel, tableIds, notes, guestCount, subtotal, taxAmount);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );

  const updateStatus = useCallback(
    async (orderId: string, status: Order['status']) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await updateOrderStatus(user.restaurantId, orderId, status, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );

  const recordPayment = useCallback(
    async (orderId: string, amount: number, paymentMethod: string, changeAmount?: number) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await createTransaction(user.restaurantId, orderId, amount, paymentMethod, user.uid, changeAmount);
    },
    [user?.uid, user?.restaurantId]
  );

  const updateItems = useCallback(
    async (orderId: string, items: OrderItem[], totalAmount: number, subtotal?: number, taxAmount?: number) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await updateOrderItems(user.restaurantId, orderId, items, totalAmount, user.uid, subtotal, taxAmount);
    },
    [user?.uid, user?.restaurantId]
  );

  return { orders, loading, error, createNewOrder, updateStatus, recordPayment, updateItems };
}
