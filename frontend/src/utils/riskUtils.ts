import { RiskLevel, SeverityLevel, DeviceStatus, AlertStatus } from '../types';

export function getRiskLevel(score: number): RiskLevel {
  // Same bands as the backend (Severity.fromScore): 0-24 LOW, 25-49 MEDIUM, 50-74 HIGH, 75-100 CRITICAL
  if (score >= 75) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 25) return 'MEDIUM';
  return 'LOW';
}

export function getRiskColorClass(levelOrScore: RiskLevel | number): {
  bg: string;
  text: string;
  border: string;
  badge: string;
  dot: string;
} {
  const level = typeof levelOrScore === 'number' ? getRiskLevel(levelOrScore) : levelOrScore;

  switch (level) {
    case 'CRITICAL':
      return {
        bg: 'bg-red-500/10',
        text: 'text-red-400 dark:text-red-400 light:text-red-700',
        border: 'border-red-500/30',
        badge: 'bg-red-500/15 text-red-400 border-red-500/30',
        dot: 'bg-red-500',
      };
    case 'HIGH':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-400 dark:text-amber-400 light:text-amber-700',
        border: 'border-amber-500/30',
        badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        dot: 'bg-amber-500',
      };
    case 'MEDIUM':
      return {
        bg: 'bg-yellow-500/10',
        text: 'text-yellow-400 dark:text-yellow-400 light:text-yellow-700',
        border: 'border-yellow-500/30',
        badge: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
        dot: 'bg-yellow-500',
      };
    case 'LOW':
    default:
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-400 dark:text-emerald-400 light:text-emerald-700',
        border: 'border-emerald-500/30',
        badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        dot: 'bg-emerald-500',
      };
  }
}

export function getStatusColorClass(status: DeviceStatus | AlertStatus): {
  badge: string;
  dot: string;
  text: string;
} {
  switch (status) {
    case 'Trusted':
    case 'RESOLVED':
      return {
        badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        dot: 'bg-emerald-500',
        text: 'text-emerald-400',
      };
    case 'Suspicious':
    case 'Blocked':
    case 'NEW':
    case 'INVESTIGATING':
      return {
        badge: 'bg-red-500/15 text-red-400 border-red-500/30 animate-pulse',
        dot: 'bg-red-500',
        text: 'text-red-400',
      };
    case 'ACKNOWLEDGED':
      return {
        badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        dot: 'bg-amber-500',
        text: 'text-amber-400',
      };
    case 'DISMISSED':
      return {
        badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
        dot: 'bg-slate-500',
        text: 'text-slate-400',
      };
    case 'Offline':
    case 'Unknown':
    default:
      return {
        badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
        dot: 'bg-slate-400',
        text: 'text-slate-400',
      };
  }
}

export function getSeverityColor(severity: SeverityLevel): {
  badge: string;
  border: string;
  text: string;
} {
  switch (severity) {
    case 'CRITICAL':
      return { badge: 'bg-red-500/20 text-red-400 border-red-500/40', border: 'border-red-500/50', text: 'text-red-400' };
    case 'HIGH':
      return { badge: 'bg-amber-500/20 text-amber-400 border-amber-500/40', border: 'border-amber-500/50', text: 'text-amber-400' };
    case 'MEDIUM':
      return { badge: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40', border: 'border-yellow-500/50', text: 'text-yellow-400' };
    case 'LOW':
      return { badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40', border: 'border-cyan-500/50', text: 'text-cyan-400' };
    case 'INFO':
    default:
      return { badge: 'bg-blue-500/20 text-blue-400 border-blue-500/40', border: 'border-blue-500/50', text: 'text-blue-400' };
  }
}
