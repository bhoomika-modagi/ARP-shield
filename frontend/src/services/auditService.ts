import { AuditLogEntry } from '../types';
import { initialAuditLogs } from '../data/mockAdmin';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';

const KEY = 'arpshield_audit_logs';

function load(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  localStorage.setItem(KEY, JSON.stringify(initialAuditLogs));
  return initialAuditLogs;
}

export const auditService = {
  async list(): Promise<AuditLogEntry[]> {
    if (env.useMockData) {
      return [...load()].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    }
    return unwrap<AuditLogEntry[]>(apiClient.get('/audit-logs'));
  },

  /**
   * Mock mode only. With the real backend, audit entries are written server-side
   * by the service that performs the action, so the client can never forge them.
   */
  recordMock(username: string, action: string, resource: string, details: string) {
    if (!env.useMockData) return;
    const entry: AuditLogEntry = {
      id: `aud_${Date.now()}`,
      timestamp: new Date().toISOString(),
      username,
      action,
      resource,
      ipAddress: '127.0.0.1',
      details,
    };
    localStorage.setItem(KEY, JSON.stringify([entry, ...load()]));
  },
};
