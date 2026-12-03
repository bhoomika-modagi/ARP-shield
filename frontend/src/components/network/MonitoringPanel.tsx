import React, { useEffect, useState } from 'react';
import { Play, Square, Radio, FlaskConical } from 'lucide-react';
import { useRealtime } from '../../context/RealtimeContext';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { monitoringService } from '../../services/monitoringService';
import { toErrorMessage } from '../../services/apiClient';
import { can } from '../../utils/permissions';
import { formatRelativeTime } from '../../utils/formatters';

function duration(startedAt?: string, now = Date.now()): string {
  if (!startedAt) return '-';
  const s = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

export const MonitoringPanel: React.FC = () => {
  const { monitoring, startMonitoring, stopMonitoring, wsState } = useRealtime();
  const { user } = useAuth();
  const [now, setNow] = useState(Date.now());
  const active = monitoring.state === 'ACTIVE';
  const canControl = can(user?.role, 'monitoring:control');
  const { addToast } = useToast();
  const canAuthorize = can(user?.role, 'users:manage'); // administrators authorize interfaces
  const ifaces = useAsync(() => (canControl ? monitoringService.interfaces() : Promise.resolve([])), [canControl]);
  const [selected, setSelected] = useState('');
  const options = ifaces.data ?? [];
  const chosen = options.find((i) => i.name === selected) ?? options.find((i) => i.authorized) ?? options[0];

  const authorizeChosen = async () => {
    if (!chosen) return;
    try {
      await monitoringService.authorizeInterface(chosen.name, true);
      addToast('success', 'Interface authorized', `${chosen.name} may now be monitored.`);
      ifaces.reload();
    } catch (e) {
      addToast('error', 'Could not authorize interface', toErrorMessage(e));
    }
  };

  /** Creates ONE alert labelled DEMO EVENT. It never comes from real capture and never touches the network. */
  const simulate = async () => {
    try {
      await monitoringService.demoEvent();
    } catch (e) {
      addToast('error', 'Could not create demo event', toErrorMessage(e));
    }
  };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const stat = (label: string, value: React.ReactNode) => (
    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</div>
      <div className="text-sm font-bold font-mono text-slate-100 mt-0.5">{value}</div>
    </div>
  );

  return (
    <section aria-label="Monitoring control" className="p-5 rounded-2xl bg-[#090d14] border border-slate-800/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Radio className={`w-5 h-5 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
          <div>
            <div className="text-sm font-bold text-slate-100">
              Monitoring Status:{' '}
              <span className={active ? 'text-emerald-400' : 'text-slate-400'}>{monitoring.state}</span>
              {monitoring.isDemo && <span className="ml-2 text-[10px] text-amber-300 font-mono">DEMO</span>}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              Interface: {monitoring.interfaceName} • Live feed: {wsState.toLowerCase()}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {canControl && !active && options.length > 0 && (
          <select
            aria-label="Network interface to monitor"
            value={chosen?.name ?? ''}
            onChange={(e) => setSelected(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 max-w-[14rem]"
          >
            {options.map((i) => (
              <option key={i.name} value={i.name}>
                {i.name} {i.authorized ? '(authorized)' : '(not authorized)'}
              </option>
            ))}
          </select>
        )}
        {canControl && !active && chosen && !chosen.authorized && canAuthorize && (
          <button onClick={authorizeChosen} className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold">
            Authorize {chosen.name}
          </button>
        )}
        {canControl && monitoring.demoAvailable && (
          <button
            onClick={simulate}
            title="Creates one synthetic alert labelled DEMO EVENT. No traffic is generated."
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <FlaskConical className="w-4 h-4" /> Simulate demo event
          </button>
        )}
        {canControl ? (
          active ? (
            <button
              onClick={stopMonitoring}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
            >
              <Square className="w-4 h-4" /> STOP MONITORING
            </button>
          ) : (
            <button
              onClick={() => startMonitoring(chosen?.name)}
              disabled={!!chosen && !chosen.authorized}
              title={chosen && !chosen.authorized ? 'An administrator must authorize this interface first' : undefined}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4" /> START MONITORING
            </button>
          )
        ) : (
          <span className="text-[11px] text-slate-500">Your role cannot control monitoring.</span>
        )}
        </div>
      </div>
      {canControl && !active && ifaces.error && (
        <p role="status" className="text-[11px] text-amber-300">
          Interface list unavailable: {ifaces.error} Live capture needs libpcap/Npcap and capture privileges on the server (see the README).
        </p>
      )}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stat('Packets Processed', monitoring.packetsProcessed.toLocaleString())}
        {stat('ARP Packets', monitoring.arpPackets.toLocaleString())}
        {stat('Events Detected', monitoring.eventsDetected.toLocaleString())}
        {stat('Last Packet', monitoring.lastPacketAt ? formatRelativeTime(monitoring.lastPacketAt) : '-')}
        {stat('Duration', active ? duration(monitoring.startedAt, now) : '-')}
      </div>
    </section>
  );
};
