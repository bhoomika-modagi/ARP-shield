import React from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

interface SecurityScoreGaugeProps {
  score?: number;
  maxScore?: number;
  statusLabel?: string;
  size?: number;
}

export const SecurityScoreGauge: React.FC<SecurityScoreGaugeProps> = ({
  score = 92,
  maxScore = 100,
  statusLabel = 'Healthy Posture',
  size = 180,
}) => {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Arc angle from -120 deg to +120 deg (240 deg total arc)
  const strokeDashoffset = circumference - (score / maxScore) * circumference * (240 / 360);

  const getScoreColor = (val: number) => {
    if (val >= 85) return '#10b981'; // green
    if (val >= 70) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  const currentColor = getScoreColor(score);

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            className="text-slate-800/80 dark:text-slate-800/80 light:text-slate-200"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (120 / 360)}
            strokeLinecap="round"
          />

          {/* Value Arc */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={currentColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 6px ${currentColor}50)`,
            }}
          />
        </svg>

        {/* Inner Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-1 font-mono font-extrabold text-4xl text-slate-100 dark:text-slate-100 light:text-slate-900"
          >
            {score}
            <span className="text-xs font-normal text-slate-400">/{maxScore}</span>
          </motion.div>

          <div className="flex items-center gap-1.5 mt-1">
            {score >= 85 ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 dark:text-emerald-400 light:text-emerald-600">
              {statusLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
