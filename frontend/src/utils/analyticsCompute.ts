import { AnalyticsData, AnalyticsRangeCode, Device, SecurityAlert } from '../types';

const HOUR = 3_600_000;
const DAY = 86_400_000;
const COUNTS: Record<AnalyticsRangeCode, number> = { '24H': 24, '7D': 7, '30D': 30, '90D': 90 };
const ALERT_TYPES = [
  'IP_MAC_MAPPING_CHANGED',
  'GATEWAY_MAC_CHANGED',
  'DUPLICATE_IP_DETECTED',
  'UNKNOWN_DEVICE_DETECTED',
  'ARP_FREQUENCY_ANOMALY',
  'RAPID_MAPPING_CHANGE',
] as const;

export function resolveRange(code: AnalyticsRangeCode, now = Date.now()) {
  const step = code === '24H' ? HOUR : DAY;
  const n = COUNTS[code];
  const end = (Math.floor(now / step) + 1) * step; // aligned to UTC hours/days, like the backend
  return { start: end - n * step, end, step, n };
}

function label(t: number, step: number) {
  const d = new Date(t);
  return step === HOUR ? `${String(d.getUTCHours()).padStart(2, '0')}:00` : d.toISOString().slice(5, 10);
}

/**
 * Mock-mode counterpart of the backend AnalyticsCalculator. It derives every series from the alerts and
 * devices it is given, so the demo charts always agree with the demo data. Empty buckets stay null (a gap).
 */
export function computeAnalytics(alerts: SecurityAlert[] = [], devices: Device[] = [], code: AnalyticsRangeCode): AnalyticsData {
  const safeAlerts = Array.isArray(alerts) ? alerts : [];
  const safeDevices = Array.isArray(devices) ? devices : [];
  const { start, end, step, n } = resolveRange(code);
  const inRange = safeAlerts
    .map((a) => ({ a, t: new Date(a?.detectedAt || Date.now()).getTime() }))
    .filter(({ t }) => t >= start && t < end);

  const trend = Array.from({ length: n }, (_, i) => {
    const s = start + i * step;
    return { start: new Date(s).toISOString(), label: label(s, step), critical: 0, high: 0, medium: 0, low: 0 };
  });
  const risk = Array.from({ length: n }, (_, i) => {
    const s = start + i * step;
    return { start: new Date(s).toISOString(), label: label(s, step), sum: 0, max: 0, alerts: 0 };
  });
  const sev: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const types: Record<string, number> = Object.fromEntries(ALERT_TYPES.map((t) => [t, 0]));

  for (const { a, t } of inRange) {
    const i = Math.floor((t - start) / step);
    const key = a.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low';
    if (key in trend[i]) trend[i][key]++;
    risk[i].sum += a.riskScore;
    risk[i].max = Math.max(risk[i].max, a.riskScore);
    risk[i].alerts++;
    if (a.severity in sev) sev[a.severity]++;
    types[a.alertType] = (types[a.alertType] ?? 0) + 1;
  }

  const bands = [0, 0, 0, 0];
  safeDevices.forEach((d) => {
    const v = Math.max(0, Math.min(100, d?.riskScore ?? 0));
    bands[v >= 75 ? 3 : v >= 50 ? 2 : v >= 25 ? 1 : 0]++;
  });

  return {
    alertTrend: trend,
    severity: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((name) => ({ name, value: sev[name] })),
    eventTypes: ALERT_TYPES.map((name) => ({ name, value: types[name] })),
    riskTrend: risk.map((r) => ({
      start: r.start,
      label: r.label,
      avgRisk: r.alerts ? Math.round(r.sum / r.alerts) : null,
      maxRisk: r.alerts ? r.max : null,
      alerts: r.alerts,
    })),
    deviceRisk: {
      distribution: ['0-24', '25-49', '50-74', '75-100'].map((name, i) => ({ name, value: bands[i] })),
      topRisk: [...safeDevices]
        .filter((d) => (d?.riskScore ?? 0) > 0)
        .sort((a, b) => (b?.riskScore ?? 0) - (a?.riskScore ?? 0))
        .slice(0, 10)
        .map((d) => ({
          id: d?.id ?? '',
          hostname: d?.hostname ?? '',
          ip: d?.ipAddress ?? '',
          mac: d?.macAddress ?? '',
          trust: d?.status ?? 'TRUSTED',
          riskScore: d?.riskScore ?? 0,
        })),
    },
  };
}
