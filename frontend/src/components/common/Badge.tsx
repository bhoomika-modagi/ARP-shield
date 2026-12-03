import React from 'react';
import { getStatusColorClass, getSeverityColor } from '../../utils/riskUtils';
import { DeviceStatus, AlertStatus, SeverityLevel } from '../../types';

interface BadgeProps {
  status?: DeviceStatus | AlertStatus;
  severity?: SeverityLevel;
  children?: React.ReactNode;
  className?: string;
  showDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({ status, severity, children, className = '', showDot = true }) => {
  if (severity) {
    const style = getSeverityColor(severity);
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border ${style.badge} ${className}`}
      >
        {children || severity}
      </span>
    );
  }

  if (status) {
    const style = getStatusColorClass(status);
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style.badge} ${className}`}
      >
        {showDot && <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />}
        {children || status}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 ${className}`}
    >
      {children}
    </span>
  );
};
