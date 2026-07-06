'use client';

import { useEffect, useState } from 'react';
import { Order } from '../types';
import { subscribeToPaidOrders } from '../firestore';
import { useAuth } from './use-auth';

export function usePaidOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    setError(null);
    return subscribeToPaidOrders(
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

  return { orders, loading, error };
}
