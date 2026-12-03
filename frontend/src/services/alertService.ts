import { AlertStatus, SecurityAlert } from '../types';
import { initialAlerts } from '../data/mockAlerts';
import { env } from '../config/env';
import { ALERT_TRANSITIONS } from '../utils/alertMeta';
import { apiClient, unwrap } from './apiClient';
import { auditService } from './auditService';

const KEY = 'arpshield_alerts';

function load(): SecurityAlert[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  localStorage.setItem(KEY, JSON.stringify(initialAlerts));
  return initialAlerts;
}

function save(alerts: SecurityAlert[]) {
  localStorage.setItem(KEY, JSON.stringify(alerts));
}

type Action = 'acknowledge' | 'investigate' | 'resolve' | 'dismiss';

const ACTION_META: Record<Action, { to: AlertStatus; audit: string; label: string }> = {
  acknowledge: { to: 'ACKNOWLEDGED', audit: 'ALERT_ACKNOWLEDGED', label: 'Alert acknowledged' },
  investigate: { to: 'INVESTIGATING', audit: 'ALERT_INVESTIGATION_STARTED', label: 'Investigation started' },
  resolve: { to: 'RESOLVED', audit: 'ALERT_RESOLVED', label: 'Alert resolved' },
  dismiss: { to: 'DISMISSED', audit: 'ALERT_DISMISSED', label: 'Alert dismissed' },
};

export function normalizeAlert(raw: any): SecurityAlert {
  if (!raw) return raw;
  const detectedAt = raw.detectedAt || raw.createdAt || raw.lastOccurrenceAt || new Date().toISOString();
  const rawEv = raw.evidence;
  return {
    ...raw,
    id: String(raw.id),
    title: raw.title ?? 'Security Alert',
    alertType: raw.alertType,
    severity: raw.severity,
    status: raw.status,
    riskScore: typeof raw.riskScore === 'number' ? raw.riskScore : 0,
    detectedAt,
    updatedAt: raw.updatedAt || detectedAt,
    deviceId: String(raw.deviceId || raw.device?.id || raw.sourceMac || ''),
    deviceName: raw.deviceName || raw.device?.hostname || raw.sourceIp || 'Device',
    sourceIp: raw.sourceIp ?? '',
    sourceMac: raw.sourceMac ?? '',
    expectedMac: raw.expectedMac ?? '',
    observedMac: raw.observedMac ?? raw.sourceMac ?? '',
    expectedVendor: raw.expectedVendor ?? '',
    observedVendor: raw.observedVendor ?? '',
    isGatewayRelated: Boolean(raw.isGatewayRelated ?? raw.gatewayRelated),
    detectionRule: raw.detectionRule ?? '',
    description: raw.description ?? '',
    evidence: {
      previousMac: rawEv?.previousMac,
      arpEventCount: rawEv?.arpEventCount ?? 0,
      framesPerMinute: rawEv?.framesPerMinute ?? 0,
      relatedIps: Array.isArray(rawEv?.relatedIps)
        ? rawEv.relatedIps
        : typeof rawEv?.relatedIps === 'string' && rawEv.relatedIps
        ? rawEv.relatedIps.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [],
      correlatedIndicators: Array.isArray(rawEv?.correlatedIndicators)
        ? rawEv.correlatedIndicators
        : typeof rawEv?.correlatedIndicators === 'string' && rawEv.correlatedIndicators
        ? rawEv.correlatedIndicators.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [],
    },
    timeline: Array.isArray(raw.timeline)
      ? raw.timeline.map((t: any) => ({
          time: t.time || t.occurredAt || detectedAt,
          label: t.label || '',
          actor: t.actor,
        }))
      : [],
    isDemo: Boolean(raw.isDemo ?? raw.demo),
  };
}

export const alertService = {
  async list(): Promise<SecurityAlert[]> {
    if (env.useMockData) return [...load()].sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));
    const rawAlerts = await unwrap<any[]>(apiClient.get('/alerts'));
    return Array.isArray(rawAlerts) ? rawAlerts.map(normalizeAlert) : [];
  },

  async getById(id: string): Promise<SecurityAlert | null> {
    if (env.useMockData) return load().find((a) => a.id === id) ?? null;
    const raw = await unwrap<any>(apiClient.get(`/alerts/${id}`));
    return raw ? normalizeAlert(raw) : null;
  },

  /** Adds a (demo) alert pushed over the mock WebSocket so lists stay in sync. */
  addMock(alert: SecurityAlert) {
    if (!env.useMockData) return;
    save([alert, ...load()]);
  },

  async transition(id: string, action: Action, username: string): Promise<SecurityAlert> {
    if (!env.useMockData) {
      return unwrap<SecurityAlert>(apiClient.patch(`/alerts/${id}/${action}`));
    }
    const alerts = load();
    const current = alerts.find((a) => a.id === id);
    if (!current) throw new Error('Security alert was not found.');
    const meta = ACTION_META[action];
    if (!ALERT_TRANSITIONS[current.status].includes(meta.to)) {
      throw new Error(`Cannot move an alert from ${current.status} to ${meta.to}.`);
    }
    const now = new Date().toISOString();
    const updated: SecurityAlert = {
      ...current,
      status: meta.to,
      updatedAt: now,
      timeline: [...current.timeline, { time: now, label: meta.label, actor: username }],
    };
    save(alerts.map((a) => (a.id === id ? updated : a)));
    auditService.recordMock(username, meta.audit, `Alert ${id}`, `Status ${current.status} -> ${meta.to}`);
    return updated;
  },

  acknowledge: (id: string, user: string) => alertService.transition(id, 'acknowledge', user),
  investigate: (id: string, user: string) => alertService.transition(id, 'investigate', user),
  resolve: (id: string, user: string) => alertService.transition(id, 'resolve', user),
  dismiss: (id: string, user: string) => alertService.transition(id, 'dismiss', user),
};
