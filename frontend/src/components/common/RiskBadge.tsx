import React from 'react';
import { getRiskColorClass, getRiskLevel } from '../../utils/riskUtils';

interface RiskBadgeProps {
  score: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ score, showLabel = true, size = 'md', className = '' }) => {
  const level = getRiskLevel(score);
  const style = getRiskColorClass(level);

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm font-semibold',
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-lg border font-mono font-medium ${style.badge} ${sizeClasses[size]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      <span>{score}/100</span>
      {showLabel && <span className="opacity-80 font-sans tracking-wide">({level})</span>}
    </div>
  );
};
