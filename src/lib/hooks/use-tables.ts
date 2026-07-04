'use client';

import { useEffect, useState, useCallback } from 'react';
import { RestaurantTable } from '../types';
import { subscribeToTables, createTable } from '../firestore';
import { useAuth } from './use-auth';

export function useTables() {
  const { user } = useAuth();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToTables(user.restaurantId, (t) => {
      setTables(t);
      setLoading(false);
    });
  }, [user?.restaurantId]);

  const addTable = useCallback(
    (label: string, capacity: number, section?: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createTable(user.restaurantId, label, capacity, section);
    },
    [user?.restaurantId]
  );

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  return { tables, loading, addTable, occupiedCount, totalCount: tables.length };
}
