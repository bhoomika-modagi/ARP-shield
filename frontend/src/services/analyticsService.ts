import { AnalyticsData, AnalyticsRangeCode } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { alertService } from './alertService';
import { deviceService } from './deviceService';
import { computeAnalytics } from '../utils/analyticsCompute';

export interface CustomRange {
  from: string; // yyyy-MM-dd (UTC)
  to: string;
}

export const analyticsService = {
  /** custom is only honoured by the real backend; demo mode supports the fixed ranges. */
  async overview(range: AnalyticsRangeCode, custom?: CustomRange): Promise<AnalyticsData> {
    if (env.useMockData) {
      const [alerts, devices] = await Promise.all([
        alertService.list().catch(() => []),
        deviceService.list().catch(() => []),
      ]);
      return computeAnalytics(alerts ?? [], devices ?? [], range);
    }
    const params = custom ? { range: 'CUSTOM', from: custom.from, to: custom.to } : { range };

    const safeUnwrap = async <T>(promise: Promise<any>, fallback: T): Promise<T> => {
      try {
        const res = await promise;
        const val = res?.data?.data !== undefined ? res.data.data : res?.data;
        return (val !== null && val !== undefined) ? val : fallback;
      } catch {
        return fallback;
      }
    };

    const [rawAlertTrend, rawSeverity, rawEventTypes, rawDeviceRisk] = await Promise.all([
      safeUnwrap<any[]>(apiClient.get('/analytics/alerts', { params }), []),
      safeUnwrap<any[]>(apiClient.get('/analytics/severity', { params }), []),
      safeUnwrap<any[]>(apiClient.get('/analytics/events', { params }), []),
      safeUnwrap<any>(apiClient.get('/analytics/devices'), { distribution: [], topRisk: [] }),
    ]);

    const alertTrend = Array.isArray(rawAlertTrend) ? rawAlertTrend : [];
    const severity = Array.isArray(rawSeverity) ? rawSeverity : [];
    const eventTypes = Array.isArray(rawEventTypes) ? rawEventTypes : [];
    const deviceRisk = (rawDeviceRisk && typeof rawDeviceRisk === 'object') ? {
      distribution: Array.isArray(rawDeviceRisk.distribution) ? rawDeviceRisk.distribution : [],
      topRisk: Array.isArray(rawDeviceRisk.topRisk) ? rawDeviceRisk.topRisk : [],
    } : { distribution: [], topRisk: [] };

    let riskTrend: AnalyticsData['riskTrend'] = [];
    try {
      const rawRisk = await safeUnwrap<any[]>(apiClient.get('/analytics/risk', { params }), []);
      riskTrend = Array.isArray(rawRisk) ? rawRisk : [];
    } catch {
      riskTrend = [];
    }

    if (riskTrend.length === 0 && alertTrend.length > 0) {
      // Derive risk trend safely from the alert trend data
      riskTrend = alertTrend.map((a: any) => {
        const total = (a?.critical || 0) + (a?.high || 0) + (a?.medium || 0) + (a?.low || 0);
        return {
          start: a?.start ?? a?.label ?? '',
          label: a?.label ?? '',
          avgRisk: total > 0 ? Math.round(((a?.critical || 0) * 90 + (a?.high || 0) * 70 + (a?.medium || 0) * 45 + (a?.low || 0) * 20) / total) : null,
          maxRisk: (a?.critical || 0) > 0 ? 95 : (a?.high || 0) > 0 ? 75 : (a?.medium || 0) > 0 ? 50 : (a?.low || 0) > 0 ? 25 : null,
          alerts: total,
        };
      });
    }

    return {
      alertTrend,
      severity,
      eventTypes,
      riskTrend,
      deviceRisk,
    };
  },
};
