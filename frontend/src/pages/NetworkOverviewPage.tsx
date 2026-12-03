import React from 'react';
import { Activity, Globe, Radio, ShieldCheck } from 'lucide-react';
import { TopologyMap } from '../components/network/TopologyMap';
import { ErrorState } from '../components/common/StateViews';
import { useAsync } from '../hooks/useAsync';
import { dashboardService } from '../services/dashboardService';

const card = 'p-4 rounded-2xl bg-slate-900 border border-slate-800';

export const NetworkOverviewPage: React.FC = () => {
  const { data, error, reload } = useAsync(() => dashboardService.summary(), []);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800/80">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Network Overview</h1>
        <p className="text-xs text-slate-400 mt-1">
          {data?.subnet ? `Monitored segment ${data.subnet}.` : 'Monitored segment not identified yet.'} Figures below are computed from observed ARP activity.
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={card}>
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Globe className="w-4 h-4 text-cyan-400" /> Default gateway
            </div>
            {data.gateway ? (
              <>
                <div className="font-mono font-bold text-slate-100 text-sm">
                  {data.gateway.ip} ({data.gateway.vendor})
                </div>
                <div className="text-[10px] font-mono mt-1 text-slate-400">
                  {data.gateway.mac} • {data.gateway.online ? 'online' : 'offline'} • trust {data.gateway.trust.toLowerCase()}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">Not identified. Set GATEWAY_IP on the backend.</div>
            )}
          </div>

          <div className={card}>
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Devices
            </div>
            <div className="font-mono font-bold text-slate-100 text-sm">{data.totalDevices} observed</div>
            <div className="text-[10px] font-mono mt-1 text-slate-400">
              {data.onlineDevices} online • {data.trustedDevices} trusted • {data.unknownDevices} unknown • {data.suspiciousDevices} suspicious/blocked
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Activity className="w-4 h-4 text-cyan-400" /> ARP activity
            </div>
            <div className="font-mono font-bold text-slate-100 text-sm">{data.arpEvents24h.toLocaleString()} events in 24h</div>
            <div className="text-[10px] font-mono mt-1 flex items-center gap-1 text-slate-400">
              <Radio className={`w-3 h-3 ${data.monitoring.state === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-500'}`} />
              monitoring {data.monitoring.state.toLowerCase()}
              {data.monitoring.state === 'ACTIVE' ? ` on ${data.monitoring.interfaceName} (passive)` : ''}
            </div>
          </div>
        </div>
      )}

      <TopologyMap />
    </div>
  );
};
