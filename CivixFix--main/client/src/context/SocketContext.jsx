import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { API_ORIGIN } from '../services/api';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [latestToast, setLatestToast] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('civicfix_token') || '';
    const socketInstance = io(API_ORIGIN, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: { token }
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('[SocketClient] Connected:', socketInstance.id);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (socket && user) {
      const userId = user._id || user.id;
      if (userId) {
        socket.emit('join_user_room', userId);
      }

      if (String(user.role).toLowerCase() === 'admin') {
        socket.emit('join_admin_room');
      }

      const handleNewNotification = (notif) => {
        setUnreadNotificationsCount((prev) => prev + 1);
        setLatestToast(notif);
      };

      socket.on('notification:new', handleNewNotification);
      return () => {
        socket.off('notification:new', handleNewNotification);
      };
    }
  }, [socket, user]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        unreadNotificationsCount,
        setUnreadNotificationsCount,
        latestToast,
        setLatestToast
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
