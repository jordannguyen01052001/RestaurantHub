'use client';

import { useAuth } from './use-auth';

export function useRestaurant() {
  const { user } = useAuth();
  return {
    restaurantId: user?.restaurantId || null,
    role: user?.role || null,
    canManage: user?.role === 'manager' || user?.role === 'admin',
    canEdit: user?.role === 'admin',
  };
}
