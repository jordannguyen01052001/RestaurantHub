'use client';

import { useEffect, useState, useCallback } from 'react';
import { RestaurantTable } from '../types';
import { subscribeToTables, createTable, updateTableStatus, mergeTables as mergeTablesFn, transferTable as transferTableFn } from '../firestore';
import { useAuth } from './use-auth';

export function useTables() {
  const { user } = useAuth();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    setError(null);
    return subscribeToTables(
      user.restaurantId,
      (t) => {
        setTables(t);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [user?.restaurantId]);

  const addTable = useCallback(
    (label: string, capacity: number, section?: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createTable(user.restaurantId, label, capacity, section);
    },
    [user?.restaurantId]
  );

  const setTableStatus = useCallback(
    (tableId: string, status: RestaurantTable['status']) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return updateTableStatus(user.restaurantId, tableId, status);
    },
    [user?.restaurantId]
  );

  const mergeTables = useCallback(
    (selected: RestaurantTable[]) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      return mergeTablesFn(user.restaurantId, selected, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );

  const transferTable = useCallback(
    (fromTable: RestaurantTable, toTable: RestaurantTable) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      return transferTableFn(user.restaurantId, fromTable, toTable, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  return { tables, loading, error, addTable, setTableStatus, mergeTables, transferTable, occupiedCount, totalCount: tables.length };
}
