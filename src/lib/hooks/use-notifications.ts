'use client';

import { useEffect, useState, useCallback } from 'react';
import { AppNotification } from '../types';
import { subscribeToNotifications, markNotificationRead } from '../firestore';
import { useAuth } from './use-auth';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToNotifications(
      user.restaurantId,
      (n) => {
        setNotifications(n);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [user?.restaurantId]);

  const markRead = useCallback(
    (notificationId: string) => {
      if (!user?.restaurantId) return Promise.resolve();
      return markNotificationRead(user.restaurantId, notificationId);
    },
    [user?.restaurantId]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return { notifications, loading, unreadCount, markRead };
}
