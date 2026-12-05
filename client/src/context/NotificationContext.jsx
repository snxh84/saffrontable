import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { get, post, patch } from '../api/client';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnread(0);
      return;
    }
    setLoading(true);
    try {
      const data = await get('/notifications?limit=20');
      setNotifications(Array.isArray(data) ? data : data.notifications || []);
      const un = await get('/notifications?unreadOnly=true&limit=1');
      setUnread(un?.meta?.total ?? un?.unreadCount ?? 0);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    load();
    if (!isAuthenticated) return undefined;
    const id = setInterval(load, 60000); // refresh every minute
    return () => clearInterval(id);
  }, [isAuthenticated, load]);

  const markRead = useCallback(async (id) => {
    setNotifications((n) => n.map((x) => (x._id === id ? { ...x, read: true } : x)));
    setUnread((u) => Math.max(0, u - 1));
    try {
      await patch(`/notifications/${id}/read`);
    } catch {
      /* optimistic is fine */
    }
  }, []);

  const markAllRead = useCallback(async () => {
    setNotifications((n) => n.map((x) => ({ ...x, read: true })));
    setUnread(0);
    try {
      await post('/notifications/read-all');
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, unread, loading, reload: load, markRead, markAllRead }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};
