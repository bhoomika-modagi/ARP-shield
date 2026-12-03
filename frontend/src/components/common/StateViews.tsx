import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export const EmptyState: React.FC<{ title: string; message: string; icon?: React.ReactNode }> = ({ title, message, icon }) => (
  <div className="py-14 px-6 text-center rounded-2xl bg-[#090d14] border border-slate-800/80">
    <div className="mx-auto w-10 h-10 rounded-xl bg-slate-800/60 flex items-center justify-center text-slate-400 mb-3">
      {icon ?? <Inbox className="w-5 h-5" />}
    </div>
    <div className="text-sm font-bold text-slate-200">{title}</div>
    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div role="alert" className="py-10 px-6 text-center rounded-2xl bg-red-500/5 border border-red-500/30">
    <AlertTriangle className="w-6 h-6 text-red-400 mx-auto mb-2" />
    <div className="text-sm font-bold text-red-300">Something went wrong</div>
    <p className="text-xs text-slate-400 mt-1">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
      >
        <RefreshCw className="w-3.5 h-3.5" /> Retry
      </button>
    )}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <div className="space-y-2" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-11 rounded-lg bg-slate-800/40 animate-pulse" />
    ))}
  </div>
);
