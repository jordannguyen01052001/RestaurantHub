'use client';

import { useEffect, useState, useCallback } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { firestore } from '../firebase';
import { RestaurantUser, UserRole } from '../types';
import { createStaffAccount } from '../auth';
import { useAuth } from './use-auth';

export function useTeam() {
  const { user } = useAuth();
  const [staff, setStaff] = useState<RestaurantUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    setError(null);
    const unsubscribe = onSnapshot(
      collection(firestore, 'restaurants', user.restaurantId, 'users'),
      (snapshot) => {
        setStaff(
          snapshot.docs.map((d) => ({
            ...d.data(),
            createdAt: d.data().createdAt?.toDate?.() || new Date(),
          })) as RestaurantUser[]
        );
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [user?.restaurantId]);

  const addStaff = useCallback(
    async (username: string, password: string, displayName: string, role: UserRole) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createStaffAccount(username, password, displayName, role, user.restaurantId);
    },
    [user?.restaurantId]
  );

  return { staff, loading, error, addStaff };
}
