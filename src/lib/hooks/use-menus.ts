'use client';

import { useEffect, useState, useCallback } from 'react';
import { MenuItem } from '../types';
import { subscribeToMenus, createMenuItem, updateMenuItem, deleteMenuItem } from '../firestore';
import { useAuth } from './use-auth';

export function useMenus() {
  const { user } = useAuth();
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    setError(null);
    return subscribeToMenus(
      user.restaurantId,
      (m) => {
        setMenus(m);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [user?.restaurantId]);

  const addMenu = useCallback(
    (name: string, category: string, price: number, description?: string, image?: string, available = true) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createMenuItem(user.restaurantId, name, category, price, description, image, available);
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

  const deleteMenu = useCallback(
    (menuId: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return deleteMenuItem(user.restaurantId, menuId);
    },
    [user?.restaurantId]
  );

  return { menus, loading, error, addMenu, updateMenu, deleteMenu };
}
