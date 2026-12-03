import React from 'react';
import { motion } from 'motion/react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showSubtitle?: boolean;
  className?: string;
  animated?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  showSubtitle = true,
  className = '',
  animated = true,
}) => {
  const dimensions = {
    sm: { icon: 'w-8 h-8', text: 'text-sm', sub: 'text-[9px]', gap: 'gap-2.5' },
    md: { icon: 'w-10 h-10', text: 'text-base', sub: 'text-[10px]', gap: 'gap-3' },
    lg: { icon: 'w-12 h-12', text: 'text-xl', sub: 'text-xs', gap: 'gap-3.5' },
    xl: { icon: 'w-16 h-16', text: 'text-2xl', sub: 'text-xs', gap: 'gap-4' },
  }[size];

  return (
    <div className={`flex items-center ${dimensions.gap} select-none group ${className}`}>
      {/* Premium Multi-Layer Animated Cyber Shield Emblem */}
      <div className={`relative ${dimensions.icon} shrink-0 flex items-center justify-center`}>
        {/* Outer Laser Pulse Ring */}
        {animated && (
          <motion.div
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-cyan-500/30 via-blue-500/20 to-emerald-500/30 blur-md pointer-events-none"
          />
        )}

        {/* Shield Container with Metallic Glow */}
        <div className="relative w-full h-full rounded-2xl bg-gradient-to-tr from-slate-950 via-cyan-950 to-slate-900 border border-cyan-500/40 p-1.5 shadow-xl shadow-cyan-950/60 group-hover:border-cyan-400 group-hover:shadow-cyan-500/30 transition-all duration-300 flex items-center justify-center overflow-hidden">
          {/* Subtle Cyber Radar Sweep Effect */}
          {animated && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(6,182,212,0.25)_360deg)] rounded-2xl pointer-events-none"
            />
          )}

          {/* High-Tech Shield Vector Icon */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full relative z-10 text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]"
          >
            {/* Outer Shield Shell */}
            <path
              d="M12 2L3 6V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V6L12 2Z"
              fill="url(#shield-grad)"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Inner Cyber Matrix Node Lines */}
            <path
              d="M12 6V18M7 9.5L12 12L17 9.5M7 14.5L12 12L17 14.5"
              stroke="#a5f3fc"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
            {/* Center Core Node Glow */}
            <circle cx="12" cy="12" r="2.2" fill="#38bdf8" className="animate-pulse" />

            <defs>
              <linearGradient id="shield-grad" x1="3" y1="2" x2="21" y2="23" gradientUnits="userSpaceOnUse">
                <stop stopColor="#0891b2" stopOpacity="0.4" />
                <stop offset="0.5" stopColor="#0284c7" stopOpacity="0.2" />
                <stop offset="1" stopColor="#0f172a" stopOpacity="0.8" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="leading-tight">
          <div className={`font-extrabold tracking-tight ${dimensions.text} font-sans flex items-center gap-1.5`}>
            <span className="bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 bg-clip-text text-transparent">
              ARP
            </span>
            <span className="bg-gradient-to-r from-cyan-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(34,211,238,0.4)]">
              SHIELD
            </span>
            <span className="px-1.5 py-0.2 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[9px] font-mono font-black tracking-widest uppercase">
              PRO
            </span>
          </div>

          {showSubtitle && (
            <span className={`font-mono text-cyan-400/80 tracking-widest uppercase font-semibold block ${dimensions.sub}`}>
              ACTIVE NETSEC DEFENSE
            </span>
          )}
        </div>
      )}
    </div>
  );
};
