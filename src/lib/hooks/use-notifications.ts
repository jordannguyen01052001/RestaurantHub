'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { AppNotification } from '../types';
import { subscribeToNotifications, markNotificationRead } from '../firestore';
import { playNotificationSound } from '../sound';
import { useAuth } from './use-auth';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const latestSeenIdRef = useRef<string | null>(null);
  const isFirstLoadRef = useRef(true);

  useEffect(() => {
    // Firestore rules restrict notification reads to managers/admins — skip subscribing
    // at all for employees, who would otherwise hit a permission-denied error on every
    // page load for a feature they can't see anyway (the Topbar bell only renders for
    // canManage users).
    if (!user?.restaurantId || (user.role !== 'manager' && user.role !== 'admin')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    isFirstLoadRef.current = true;
    latestSeenIdRef.current = null;
    return subscribeToNotifications(
      user.restaurantId,
      (n) => {
        // Notifications are ordered newest-first; only chime for a genuinely new
        // latest id, and never on the initial snapshot (that would fire on every login).
        const latest = n[0] ?? null;
        const latestId = latest?.id ?? null;
        if (!isFirstLoadRef.current && latestId && latestId !== latestSeenIdRef.current && latest?.type === 'new_order') {
          playNotificationSound();
        }
        isFirstLoadRef.current = false;
        latestSeenIdRef.current = latestId;
        setNotifications(n);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [user?.restaurantId, user?.role]);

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
