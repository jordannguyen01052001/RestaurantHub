'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from './use-auth';
import { subscribeToRestaurant, updateRestaurantSettings } from '../firestore';
import { Restaurant } from '../types';

export function useRestaurantSettings() {
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) {
      setRestaurant(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = subscribeToRestaurant(
      user.restaurantId,
      (r) => {
        setRestaurant(r);
        setLoading(false);
      },
      (err) => {
        setError(err instanceof Error ? err.message : 'Failed to load restaurant');
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [user?.restaurantId]);

  const updateSettings = useCallback(
    async (updates: Partial<Restaurant['settings']>) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      setError(null);
      try {
        await updateRestaurantSettings(user.restaurantId, updates);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update settings');
        throw err;
      }
    },
    [user?.restaurantId]
  );

  return { restaurant, loading, error, updateSettings };
}
