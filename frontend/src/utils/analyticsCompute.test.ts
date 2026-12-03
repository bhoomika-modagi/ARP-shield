import { describe, it, expect } from 'vitest';
import { computeAnalytics, resolveRange } from './analyticsCompute';
import { Device, SecurityAlert } from '../types';

const now = Date.now();
const alert = (sev: string, type: string, risk: number, minsAgo: number) =>
  ({ severity: sev, alertType: type, riskScore: risk, detectedAt: new Date(now - minsAgo * 60000).toISOString() }) as unknown as SecurityAlert;
const dev = (id: string, status: string, risk: number) => ({ id, hostname: 'h' + id, ipAddress: '10.0.0.' + id, macAddress: 'M' + id, status, riskScore: risk }) as unknown as Device;

describe('resolveRange', () => {
  it('24H is 24 hourly buckets ending after the current UTC hour', () => {
    const r = resolveRange('24H', Date.parse('2026-03-10T14:25:00Z'));
    expect(r.n).toBe(24);
    expect(new Date(r.end).toISOString()).toBe('2026-03-10T15:00:00.000Z');
  });

  it('7D is 7 UTC-midnight aligned daily buckets', () => {
    const r = resolveRange('7D', Date.parse('2026-03-10T14:25:00Z'));
    expect(r.n).toBe(7);
    expect(new Date(r.end).toISOString()).toBe('2026-03-11T00:00:00.000Z');
  });
});

describe('computeAnalytics (demo-mode counterpart of the backend calculator)', () => {
  it('counts per severity, ignores alerts outside the range and leaves empty risk buckets null', () => {
    const a = computeAnalytics(
      [alert('CRITICAL', 'GATEWAY_MAC_CHANGED', 90, 5), alert('LOW', 'UNKNOWN_DEVICE_DETECTED', 15, 5), alert('HIGH', 'DUPLICATE_IP_DETECTED', 60, 60 * 24 * 40)],
      [],
      '24H',
    );
    expect(a.alertTrend).toHaveLength(24);
    expect(a.alertTrend.reduce((s, b) => s + b.critical + b.high + b.medium + b.low, 0)).toBe(2);
    expect(a.severity.map((s) => s.name)).toEqual(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
    expect(a.eventTypes).toHaveLength(6);
    expect(a.riskTrend.filter((b) => b.avgRisk === null)).toHaveLength(23);
  });

  it('bands device risk like severity and sorts the highest-risk devices', () => {
    const a = computeAnalytics([], [dev('1', 'Trusted', 10), dev('2', 'Suspicious', 80), dev('3', 'Unknown', 30), dev('4', 'Trusted', 0)], '7D');
    expect(a.deviceRisk.distribution.map((d) => d.value)).toEqual([2, 1, 0, 1]);
    expect(a.deviceRisk.topRisk.map((d) => d.id)).toEqual(['2', '3', '1']);
  });
});
