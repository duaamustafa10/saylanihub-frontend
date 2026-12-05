import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { chatApi, notificationsApi } from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, token } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [latestToast, setLatestToast] = useState(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await notificationsApi.getAll();
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // Ignore transient errors
    }
  }, [user]);

  const fetchUnreadMessages = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await chatApi.getConversations();
      const total = (data.conversations || []).reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setUnreadMessages(total);
    } catch {
      // Ignore transient errors
    }
  }, [user]);

  useEffect(() => {
    if (!user || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setNotifications([]);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setOnlineUserIds([]);
      return;
    }

    fetchNotifications();
    fetchUnreadMessages();

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const socket = io(socketUrl, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('presence:update', ({ onlineUserIds: ids }) => {
      if (Array.isArray(ids)) {
        setOnlineUserIds(ids);
      }
    });

    socket.on('notification:new', (notif) => {
      if (!notif || !notif._id) return;
      setNotifications((prev) => {
        if (prev.some((n) => String(n._id) === String(notif._id))) return prev;
        return [notif, ...prev];
      });
      setUnreadNotifications((prev) => prev + 1);
      setLatestToast(notif);
    });

    socket.on('chat:message', () => {
      fetchUnreadMessages();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, token, fetchNotifications, fetchUnreadMessages]);

  useEffect(() => {
    if (!latestToast) return;
    const timer = setTimeout(() => setLatestToast(null), 4500);
    return () => clearTimeout(timer);
  }, [latestToast]);

  const markNotificationRead = async (id) => {
    await notificationsApi.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (String(n._id) === String(id) ? { ...n, isRead: true } : n))
    );
    setUnreadNotifications((prev) => Math.max(0, prev - 1));
  };

  const markAllNotificationsRead = async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
  };

  const deleteNotification = async (id) => {
    const target = notifications.find((n) => String(n._id) === String(id));
    await notificationsApi.remove(id);
    setNotifications((prev) => prev.filter((n) => String(n._id) !== String(id)));
    if (target && !target.isRead) {
      setUnreadNotifications((prev) => Math.max(0, prev - 1));
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        connected,
        onlineUserIds,
        notifications,
        unreadNotifications,
        unreadMessages,
        latestToast,
        dismissToast: () => setLatestToast(null),
        fetchNotifications,
        fetchUnreadMessages,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}
