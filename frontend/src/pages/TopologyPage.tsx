import React, { useMemo } from 'react';
import { TopologyMap } from '../components/network/TopologyMap';
import { useAsync } from '../hooks/useAsync';
import { topologyService } from '../services/topologyService';
import { layoutTopology } from '../utils/topologyLayout';
import { useRealtime } from '../context/RealtimeContext';

export const TopologyPage: React.FC = () => {
  const { liveAlertCount } = useRealtime();
  const { data } = useAsync(() => topologyService.get(), [liveAlertCount]);
  const counts = useMemo(() => (data ? layoutTopology(data).counts : null), [data]);

  const chip = (label: string, value: number | undefined, cls: string) => (
    <span className={`px-2.5 py-1 rounded-lg border font-semibold ${cls}`}>
      • {label} {value ?? '-'}
    </span>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Network View</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Devices observed on the monitored segment. Red dashed lines connect a device to the device an open alert says it may be impersonating.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {chip('Trusted', counts?.trusted, 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400')}
          {chip('Unknown', counts?.unknown, 'bg-amber-500/10 border-amber-500/20 text-amber-400')}
          {chip('Suspicious', counts?.suspicious, 'bg-red-500/10 border-red-500/20 text-red-400')}
          {chip('Offline', counts?.offline, 'bg-slate-800 border-slate-700 text-slate-400')}
        </div>
      </div>

      <TopologyMap />
    </div>
  );
};
