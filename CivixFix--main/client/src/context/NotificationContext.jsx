import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { notificationService } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [latestToast, setLatestToast] = useState(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationService.getUnreadCount();
      setUnreadCount(res.data?.count || 0);
    } catch (err) {
      console.warn('[Notification Unread Count Error]', err.message);
    }
  }, [user]);

  const fetchNotifications = useCallback(async (params = { page: 1, limit: 20 }) => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await notificationService.getNotifications(params);
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.warn('[Notification Fetch Error]', err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAsRead = async (id) => {
    try {
      const res = await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(res.data?.unreadCount ?? Math.max(0, unreadCount - 1));
    } catch (err) {
      console.error('[Mark As Read Error]', err.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('[Mark All Read Error]', err.message);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      fetchNotifications();

      const socket = connectSocket();

      socket.on('notification:new', (notif) => {
        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((prev) => prev + 1);
        setLatestToast(notif);

        // Hide toast after 4 seconds
        setTimeout(() => {
          setLatestToast((curr) => (curr?.id === notif.id || curr?._id === notif._id ? null : curr));
        }, 4000);
      });

      socket.on('reconnect', () => {
        fetchUnreadCount();
      });

      return () => {
        socket.off('notification:new');
        socket.off('reconnect');
        disconnectSocket();
      };
    } else {
      setNotifications([]);
      setUnreadCount(0);
      disconnectSocket();
    }
  }, [user, fetchUnreadCount, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        latestToast,
        setLatestToast,
        fetchNotifications,
        fetchUnreadCount,
        markAsRead,
        markAllAsRead
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
