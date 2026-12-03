import { DashboardSummary } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { alertService } from './alertService';
import { deviceService } from './deviceService';
import { monitoringService } from './monitoringService';
import { calculateSecurityScore } from '../utils/securityScore';
import { isOpenAlert } from '../utils/alertMeta';

export const dashboardService = {
  async summary(): Promise<DashboardSummary> {
    if (!env.useMockData) return unwrap<DashboardSummary>(apiClient.get('/dashboard/summary'));

    // Mock mode: derived from the same demo alerts and devices every other page uses.
    const [alerts, devices, monitoring] = await Promise.all([alertService.list(), deviceService.list(), monitoringService.status()]);
    const score = calculateSecurityScore(alerts, devices);
    const open = alerts.filter((a) => isOpenAlert(a.status));
    const gw = devices.find((d) => d.isGateway);
    return {
      securityScore: score.score,
      health: score.health,
      scoreReasons: score.reasons,
      totalDevices: devices.length,
      onlineDevices: devices.filter((d) => d.status !== 'Offline').length,
      trustedDevices: devices.filter((d) => d.status === 'Trusted').length,
      unknownDevices: devices.filter((d) => d.status === 'Unknown').length,
      suspiciousDevices: devices.filter((d) => d.status === 'Suspicious' || d.status === 'Blocked').length,
      highRiskDevices: devices.filter((d) => d.riskScore >= 50).length,
      openAlerts: open.length,
      criticalAlerts: open.filter((a) => a.severity === 'CRITICAL').length,
      arpEvents24h: monitoring?.arpPackets ?? 0,
      monitoring,
      gateway: gw
        ? { ip: gw.ipAddress, mac: gw.macAddress, hostname: gw.hostname, vendor: gw.vendor, online: gw.status !== 'Offline', trust: gw.trustStatus ?? 'TRUSTED' }
        : undefined,
      subnet: gw?.networkSegment,
      recentActivity: [...alerts]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 8)
        .map((a) => ({
          alertId: a.id,
          time: a.updatedAt,
          title: a.title,
          target: `${a.deviceName} ${a.sourceIp}`,
          severity: a.severity,
          riskScore: a.riskScore,
          status: a.status,
          demo: a.isDemo,
        })),
      generatedAt: new Date().toISOString(),
    };
  },
};
