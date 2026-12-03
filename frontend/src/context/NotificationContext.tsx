import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NotificationItem } from '../types';
import { notificationService } from '../services/notificationService';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  toggleRead: (id: string) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshNotifications = useCallback(async () => {
    try {
      setNotifications(await notificationService.list());
    } catch {
      /* keep the previous list; the next refresh will retry */
    }
  }, []);

  // Notifications are per user, so load them when someone logs in and drop them on logout.
  useEffect(() => {
    if (isAuthenticated) void refreshNotifications();
    else setNotifications([]);
  }, [isAuthenticated, refreshNotifications]);

  const run = async (action: () => Promise<NotificationItem[]>) => {
    try {
      setNotifications(await action());
    } catch {
      await refreshNotifications();
    }
  };

  const markAsRead = (id: string) => run(() => notificationService.setRead(id, true));
  const toggleRead = (id: string) => {
    const current = notifications.find((n) => n.id === id);
    return run(() => notificationService.setRead(id, current ? !current.read : true));
  };
  const deleteNotification = (id: string) => run(() => notificationService.remove(id));
  const markAllAsRead = () => run(() => notificationService.markAllRead());
  const clearAll = () => run(() => notificationService.clearAll());

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markAsRead, toggleRead, deleteNotification, markAllAsRead, clearAll, refreshNotifications }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
};
