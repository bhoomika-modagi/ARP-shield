import { NotificationItem } from '../types';
import { initialNotifications } from '../data/mockData';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';

const STORAGE_KEY = 'arpshield_notifications';

function load(): NotificationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialNotifications));
  return initialNotifications;
}

function save(list: NotificationItem[]): NotificationItem[] {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}

/**
 * Real mode: notifications are created and stored by the backend (per user); every call returns the
 * refreshed list so the UI never drifts from the server. Mock mode keeps them in localStorage.
 */
export const notificationService = {
  async list(): Promise<NotificationItem[]> {
    if (env.useMockData) return load();
    return unwrap<NotificationItem[]>(apiClient.get('/notifications'));
  },

  async setRead(id: string, read: boolean): Promise<NotificationItem[]> {
    if (env.useMockData) return save(load().map((n) => (n.id === id ? { ...n, read } : n)));
    await apiClient.patch(`/notifications/${encodeURIComponent(id)}/${read ? 'read' : 'unread'}`);
    return this.list();
  },

  async remove(id: string): Promise<NotificationItem[]> {
    if (env.useMockData) return save(load().filter((n) => n.id !== id));
    await apiClient.delete(`/notifications/${encodeURIComponent(id)}`);
    return this.list();
  },

  async markAllRead(): Promise<NotificationItem[]> {
    if (env.useMockData) return save(load().map((n) => ({ ...n, read: true })));
    await apiClient.post('/notifications/read-all');
    return this.list();
  },

  async clearAll(): Promise<NotificationItem[]> {
    if (env.useMockData) return save([]);
    await apiClient.delete('/notifications');
    return [];
  },

  /** Mock mode only. With the backend, notifications are created server-side when an alert is raised. */
  addMock(item: NotificationItem) {
    if (!env.useMockData) return;
    save([item, ...load()]);
  },
};
