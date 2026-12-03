import { Device, SecurityAlert } from '../types';
import { isOpenAlert } from './alertMeta';

export type NetworkHealth = 'Healthy' | 'Warning' | 'Critical';

export interface SecurityScoreResult {
  score: number;
  health: NetworkHealth;
  reasons: string[];
}

/**
 * Score = 100 minus weighted deductions for unresolved issues.
 * The backend computes the same formula from real data (Stage D); this mirrors it for mock mode.
 */
export function calculateSecurityScore(alerts: SecurityAlert[], devices: Device[]): SecurityScoreResult {
  const open = alerts.filter((a) => isOpenAlert(a.status));
  const critical = open.filter((a) => a.severity === 'CRITICAL').length;
  const high = open.filter((a) => a.severity === 'HIGH').length;
  const gateway = open.filter((a) => a.isGatewayRelated).length;
  const unknown = devices.filter((d) => d.status === 'Unknown').length;
  const suspicious = devices.filter((d) => d.status === 'Suspicious' || d.status === 'Blocked').length;
  const highRiskDevices = devices.filter((d) => d.riskScore >= 50).length;

  const deductions: [number, string][] = [
    [critical * 15, `${critical} unresolved critical alert(s)`],
    [high * 8, `${high} unresolved high alert(s)`],
    [gateway * 10, `${gateway} open gateway anomaly alert(s)`],
    [unknown * 3, `${unknown} unknown device(s)`],
    [suspicious * 5, `${suspicious} suspicious or blocked device(s)`],
    [highRiskDevices * 2, `${highRiskDevices} high-risk device(s)`],
  ];

  const total = deductions.reduce((sum, [d]) => sum + d, 0);
  const score = Math.max(0, Math.min(100, 100 - total));
  const reasons = deductions.filter(([d]) => d > 0).map(([, text]) => text);
  const health: NetworkHealth = score >= 80 ? 'Healthy' : score >= 50 ? 'Warning' : 'Critical';
  return { score, health, reasons };
}
