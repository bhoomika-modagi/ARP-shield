import { ReportKind, SecurityReport } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { alertService } from './alertService';
import { deviceService } from './deviceService';
import { auditService } from './auditService';
import { monitoringService } from './monitoringService';
import { calculateSecurityScore } from '../utils/securityScore';
import { isOpenAlert } from '../utils/alertMeta';
import { resolveRange } from '../utils/analyticsCompute';

const KEY = 'arpshield_reports';

export type ReportRangeCode = '24H' | '7D' | '30D' | '90D' | 'CUSTOM';

export interface ReportOptions {
  type?: ReportKind;
  timeRange: ReportRangeCode;
  from?: string; // yyyy-MM-dd, for CUSTOM
  to?: string;
  severity?: string;
  alertType?: string;
}

export const REPORT_LABELS: Record<ReportKind, string> = {
  SECURITY_SUMMARY: 'Security Summary',
  ALERT_REPORT: 'Alert Report',
  DEVICE_REPORT: 'Device Report',
  THREAT_REPORT: 'Threat Report',
  NETWORK_ACTIVITY_REPORT: 'Network Activity Report',
  AUDIT_REPORT: 'Audit Report',
};

function loadMock(): SecurityReport[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return [];
}

export function normalizeReport(raw: any): SecurityReport {
  if (!raw) {
    return {
      id: `rep_${Date.now()}`,
      title: 'Security Report',
      generatedAt: new Date().toISOString(),
      timeRange: '7D',
      securityScore: 100,
      totalDevicesCount: 0,
      activeThreatsCount: 0,
      resolvedThreatsCount: 0,
      criticalIncidentsCount: 0,
      summaryText: 'No report data available.',
      topRisks: [],
      recommendations: [],
    };
  }

  let contentData: any = {};
  if (raw.content) {
    try {
      contentData = typeof raw.content === 'string' ? JSON.parse(raw.content) : raw.content;
    } catch {
      /* ignore */
    }
  }

  const kind = (raw.reportType || raw.type || contentData.reportType || contentData.type || 'SECURITY_SUMMARY') as ReportKind;
  const timeRange = (raw.timeRange || contentData.timeRange || '7D') as any;

  return {
    id: String(raw.id ?? contentData.id ?? `rep_${Date.now()}`),
    type: kind,
    title: raw.title || contentData.title || `${REPORT_LABELS[kind] || 'Security Report'} (${timeRange})`,
    generatedAt: raw.generatedAt || contentData.generatedAt || new Date().toISOString(),
    generatedBy: raw.generatedBy || contentData.generatedBy || 'SYSTEM',
    timeRange,
    securityScore: typeof contentData.securityScore === 'number' ? contentData.securityScore : typeof raw.securityScore === 'number' ? raw.securityScore : 100,
    totalDevicesCount: contentData.totalDevicesCount ?? raw.totalDevicesCount ?? 0,
    activeThreatsCount: contentData.activeThreatsCount ?? raw.activeThreatsCount ?? 0,
    resolvedThreatsCount: contentData.resolvedThreatsCount ?? raw.resolvedThreatsCount ?? 0,
    criticalIncidentsCount: contentData.criticalIncidentsCount ?? raw.criticalIncidentsCount ?? 0,
    summaryText: contentData.summaryText ?? raw.summaryText ?? 'Security assessment report generated from network observations.',
    topRisks: Array.isArray(contentData.topRisks)
      ? contentData.topRisks
      : Array.isArray(raw.topRisks)
      ? raw.topRisks
      : [],
    recommendations: Array.isArray(contentData.recommendations)
      ? contentData.recommendations
      : Array.isArray(raw.recommendations)
      ? raw.recommendations
      : ['Maintain active ARP packet monitoring and review unverified devices.'],
  };
}

function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  if (/^[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    str = '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function generateClientCsv(kind: ReportKind, timeRange: ReportRangeCode, activeReport?: SecurityReport | null): Promise<string> {
  const lines: string[] = [];

  if (kind === 'ALERT_REPORT' || kind === 'THREAT_REPORT') {
    lines.push('ID,TITLE,ALERT_TYPE,SEVERITY,RISK_SCORE,STATUS,SOURCE_IP,SOURCE_MAC,OBSERVED_MAC,EXPECTED_MAC,GATEWAY_RELATED,DETECTION_RULE,DETECTED_AT');
    const alerts = await alertService.list();
    for (const a of alerts) {
      lines.push([
        escapeCsv(a.id),
        escapeCsv(a.title),
        escapeCsv(a.alertType),
        escapeCsv(a.severity),
        escapeCsv(a.riskScore),
        escapeCsv(a.status),
        escapeCsv(a.sourceIp),
        escapeCsv(a.sourceMac),
        escapeCsv(a.observedMac),
        escapeCsv(a.expectedMac),
        escapeCsv(a.isGatewayRelated ? 'YES' : 'NO'),
        escapeCsv(a.detectionRule),
        escapeCsv(a.detectedAt),
      ].join(','));
    }
  } else if (kind === 'DEVICE_REPORT') {
    lines.push('ID,IP_ADDRESS,MAC_ADDRESS,HOSTNAME,VENDOR,DEVICE_TYPE,TRUST_STATUS,RISK_SCORE,IS_GATEWAY,ONLINE,FIRST_SEEN,LAST_SEEN');
    const devices = await deviceService.list();
    for (const d of devices) {
      lines.push([
        escapeCsv(d.id),
        escapeCsv(d.ipAddress),
        escapeCsv(d.macAddress),
        escapeCsv(d.hostname),
        escapeCsv(d.vendor),
        escapeCsv(d.type),
        escapeCsv(d.status),
        escapeCsv(d.riskScore),
        escapeCsv(d.isGateway ? 'YES' : 'NO'),
        escapeCsv(d.online ? 'ONLINE' : 'OFFLINE'),
        escapeCsv(d.firstSeen),
        escapeCsv(d.lastSeen),
      ].join(','));
    }
  } else if (kind === 'AUDIT_REPORT') {
    lines.push('ID,TIMESTAMP,USERNAME,ACTION,RESOURCE,IP_ADDRESS,DETAILS');
    const logs = await auditService.list();
    for (const l of logs) {
      lines.push([
        escapeCsv(l.id),
        escapeCsv(l.timestamp),
        escapeCsv(l.username),
        escapeCsv(l.action),
        escapeCsv(l.resource),
        escapeCsv(l.ipAddress),
        escapeCsv(l.details),
      ].join(','));
    }
  } else {
    // SECURITY_SUMMARY or fallback
    lines.push('METRIC,VALUE');
    lines.push(`Report Title,${escapeCsv(activeReport?.title ?? 'Security Assessment Report')}`);
    lines.push(`Time Window,${escapeCsv(timeRange)}`);
    lines.push(`Generated At,${escapeCsv(activeReport?.generatedAt ?? new Date().toISOString())}`);
    lines.push(`Generated By,${escapeCsv(activeReport?.generatedBy ?? 'SYSTEM')}`);
    lines.push(`Security Score,${escapeCsv((activeReport?.securityScore ?? 100) + '/100')}`);
    lines.push(`Total Devices,${escapeCsv(activeReport?.totalDevicesCount ?? 0)}`);
    lines.push(`Unresolved Alerts,${escapeCsv(activeReport?.activeThreatsCount ?? 0)}`);
    lines.push(`Resolved (Period),${escapeCsv(activeReport?.resolvedThreatsCount ?? 0)}`);
    lines.push(`Critical Incidents,${escapeCsv(activeReport?.criticalIncidentsCount ?? 0)}`);
    lines.push(`Summary,${escapeCsv(activeReport?.summaryText ?? '')}`);
    if (activeReport?.topRisks && activeReport.topRisks.length > 0) {
      lines.push(`Top Open Risks,${escapeCsv(activeReport.topRisks.join(' | '))}`);
    }
    if (activeReport?.recommendations && activeReport.recommendations.length > 0) {
      lines.push(`Recommendations,${escapeCsv(activeReport.recommendations.join(' | '))}`);
    }
    lines.push('');
    lines.push('--- UNDERLYING ACTIVE ALERTS ---');
    lines.push('ID,TITLE,SEVERITY,RISK_SCORE,STATUS,SOURCE_IP,OBSERVED_MAC');
    const alerts = await alertService.list();
    for (const a of alerts) {
      lines.push([
        escapeCsv(a.id),
        escapeCsv(a.title),
        escapeCsv(a.severity),
        escapeCsv(a.riskScore),
        escapeCsv(a.status),
        escapeCsv(a.sourceIp),
        escapeCsv(a.observedMac),
      ].join(','));
    }
  }

  return lines.join('\n');
}

export const reportService = {
  async list(): Promise<SecurityReport[]> {
    if (env.useMockData) return loadMock();
    try {
      const raw = await unwrap<any[]>(apiClient.get('/reports'));
      return Array.isArray(raw) ? raw.map(normalizeReport) : [];
    } catch (e) {
      console.warn('Backend /reports endpoint error:', e);
      return loadMock();
    }
  },

  async generate(opts: ReportOptions, actor: string): Promise<SecurityReport> {
    if (!env.useMockData) {
      const res = await unwrap<any>(apiClient.post('/reports/generate', opts));
      return normalizeReport(res);
    }

    // Mock mode: computed from the demo alerts and devices, never from constants.
    const [alerts, devices, monitoring] = await Promise.all([alertService.list(), deviceService.list(), monitoringService.status()]);
    const code = opts.timeRange === 'CUSTOM' ? '30D' : opts.timeRange;
    const r = resolveRange(code);
    const score = calculateSecurityScore(alerts, devices);
    const open = alerts.filter((a) => isOpenAlert(a.status));
    const resolved = alerts.filter((a) => a.status === 'RESOLVED' && new Date(a.updatedAt).getTime() >= r.start).length;
    const critical = alerts.filter((a) => a.severity === 'CRITICAL' && new Date(a.detectedAt).getTime() >= r.start).length;
    const unknown = devices.filter((d) => d.status === 'Unknown').length;
    const recs: string[] = [];
    if (open.some((a) => a.isGatewayRelated)) recs.push("Verify the gateway's real MAC address on the router itself, then compare it with the observed MAC.");
    if (open.some((a) => a.severity === 'CRITICAL')) recs.push('Investigate the open critical alert(s) first; they carry the highest risk scores.');
    if (unknown > 0) recs.push(`Review the ${unknown} unknown device(s) and mark legitimate ones Trusted so they become the baseline.`);
    if (monitoring.state !== 'ACTIVE') recs.push('Monitoring is stopped: no new ARP activity is being analysed until it is started.');
    if (recs.length === 0) recs.push('No unresolved issues were found. Keep monitoring running and review new devices as they appear.');

    const kind = opts.type ?? 'SECURITY_SUMMARY';
    const report: SecurityReport = {
      id: `rep_${Date.now()}`,
      type: kind,
      generatedBy: actor,
      title: `${REPORT_LABELS[kind]} (${code})`,
      generatedAt: new Date().toISOString(),
      timeRange: code,
      securityScore: score.score,
      totalDevicesCount: devices.length,
      activeThreatsCount: open.length,
      resolvedThreatsCount: resolved,
      criticalIncidentsCount: critical,
      summaryText: `Report for ${code}: ${devices.length} device(s) tracked; ${open.length} unresolved alert(s) now; ${resolved} resolved and ${critical} critical alert(s) raised in the period. Security score ${score.score}/100 (${score.health}). Scores are prioritisation aids, not proof of an attack.`,
      topRisks: [...open]
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 5)
        .map((a) => `${a.title} on ${a.sourceIp} (observed MAC ${a.observedMac}, risk ${a.riskScore}, ${a.severity}, ${a.status})`),
      recommendations: recs,
    };
    localStorage.setItem(KEY, JSON.stringify([report, ...loadMock()].slice(0, 50)));
    return report;
  },

  /** Downloads a CSV file. Supports backend-driven export with seamless client-side generation and mock fallback. */
  async exportCsv(opts: ReportOptions, activeReport?: SecurityReport | null): Promise<void> {
    const reportType = opts.type ?? activeReport?.type ?? 'SECURITY_SUMMARY';
    const timeRange = opts.timeRange ?? activeReport?.timeRange ?? '7D';
    const baseFilename = `arpshield-${reportType.toLowerCase().replace(/_/g, '-')}-${timeRange.toLowerCase()}.csv`;

    if (!env.useMockData) {
      try {
        const res = await apiClient.post('/reports/export', { ...opts, type: reportType, timeRange }, { responseType: 'blob' });
        const disposition: string = (res.headers && (res.headers['content-disposition'] || (res.headers as any).get?.('content-disposition'))) ?? '';
        const match = /filename="?([^";]+)"?/.exec(disposition);
        downloadBlob(res.data as Blob, match?.[1] ?? baseFilename);
        return;
      } catch (e) {
        console.warn('Backend CSV export endpoint failed or unavailable, falling back to local records:', e);
      }
    }

    // Client-side / mock CSV generation
    const csvContent = await generateClientCsv(reportType, timeRange, activeReport);
    downloadBlob(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), baseFilename);
  },

  /** Downloads an automated Threat Summary PDF report generated server-side. */
  async downloadPdf(timeRange: string = '7D'): Promise<void> {
    if (env.useMockData) {
      window.print();
      return;
    }
    const res = await apiClient.get('/reports/pdf', {
      params: { timeRange },
      responseType: 'blob',
    });
    const disposition: string = res.headers['content-disposition'] ?? '';
    const match = /filename="?([^";]+)"?/.exec(disposition);
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = match?.[1] ?? `arpshield-threat-summary-${timeRange.toLowerCase()}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
