import React from 'react';
import { FlaskConical, WifiOff } from 'lucide-react';
import { env } from '../../config/env';
import { useRealtime } from '../../context/RealtimeContext';

export const DemoBanner: React.FC = () => {
  const { wsState } = useRealtime();
  return (
    <>
      {env.useMockData && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-[11px] font-mono px-4 py-1.5 flex items-center justify-center gap-2">
          <FlaskConical className="w-3.5 h-3.5" />
          <span>DEMO MODE: all data shown is simulated and is not produced by real network detection.</span>
        </div>
      )}
      {!env.useMockData && wsState === 'UNAVAILABLE' && (
        <div role="status" className="bg-red-500/10 border-b border-red-500/30 text-red-300 text-[11px] font-mono px-4 py-1.5 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Real-time connection unavailable. Retrying...</span>
        </div>
      )}
    </>
  );
};
