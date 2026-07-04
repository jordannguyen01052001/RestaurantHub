'use client';

import { useEffect, useState, useCallback } from 'react';
import { MenuItem } from '../types';
import { subscribeToMenus, createMenuItem, updateMenuItem } from '../firestore';
import { useAuth } from './use-auth';

export function useMenus() {
  const { user } = useAuth();
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToMenus(user.restaurantId, (m) => {
      setMenus(m);
      setLoading(false);
    });
  }, [user?.restaurantId]);

  const addMenu = useCallback(
    (name: string, category: string, price: number, description?: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createMenuItem(user.restaurantId, name, category, price, description);
    },
    [user?.restaurantId]
  );

  const updateMenu = useCallback(
    (menuId: string, updates: Partial<MenuItem>) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return updateMenuItem(user.restaurantId, menuId, updates);
    },
    [user?.restaurantId]
  );

  return { menus, loading, addMenu, updateMenu };
}
