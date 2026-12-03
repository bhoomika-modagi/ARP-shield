import React, { useEffect, useRef, useState } from 'react';
import {
  Laptop,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  Terminal,
  Server,
  Globe,
  Activity,
  Radio,
  Wifi,
  WifiOff,
  FileDown,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SecurityScoreGauge } from '../components/common/SecurityScoreGauge';
import { MonitoringPanel } from '../components/network/MonitoringPanel';
import { SimulationPanel } from '../components/network/SimulationPanel';
import { Badge } from '../components/common/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { dashboardService } from '../services/dashboardService';
import { reportService } from '../services/reportService';
import { formatRelativeTime } from '../utils/formatters';
import { getRiskLevel } from '../utils/riskUtils';

const healthStyle = (health: string) =>
  health === 'Healthy'
    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    : health === 'Warning'
    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    : 'bg-red-500/20 text-red-400 border-red-500/30';

const riskChip = (score: number) => {
  const level = getRiskLevel(score);
  const color =
    level === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border-red-500/30'
    : level === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    : level === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  return { label: `${level} ${score}`, color };
};

interface KpiProps {
  label: string;
  value: number | string;
  tone?: string;
  /** 0..1 share shown in the bar; omit to hide it so nothing decorative is shown as data */
  ratio?: number;
  bar?: string;
  onClick?: () => void;
}

const Kpi: React.FC<KpiProps> = ({ label, value, tone = 'text-slate-100', ratio, bar = 'bg-cyan-400', onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-left p-4 rounded-xl bg-[#090d14] border border-slate-800/80 hover:border-cyan-500/40 transition-all space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
  >
    <div className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">{label}</div>
    <div className={`text-2xl font-black font-mono ${tone}`}>{value}</div>
    {ratio !== undefined && (
      <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden" aria-hidden="true">
        <div className={`h-full ${bar}`} style={{ width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%` }} />
      </div>
    )}
  </button>
);

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { liveAlertCount, wsState, monitoring } = useRealtime();
  const { data, loading, error, reload } = useAsync(() => dashboardService.summary(), []);
  const [exportingPdf, setExportingPdf] = useState(false);

  // A pushed alert changes the score, KPIs and activity list: reload without a spinner flash.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    reload();
  }, [liveAlertCount, monitoring.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await reportService.downloadPdf('7D');
      addToast('success', 'Threat Report Exported', 'Downloaded PDF threat summary report successfully.');
    } catch (err: any) {
      addToast('error', 'Export Failed', err?.message || 'Could not download PDF report.');
    } finally {
      setExportingPdf(false);
    }
  };

  const header = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Security Command Center</h1>
        <p className="text-xs text-slate-400 mt-0.5">Live view of your monitored network, computed from observed ARP activity.</p>
      </div>
      <div className="flex items-center gap-2 self-start sm:self-auto">
        <button
          onClick={handleDownloadPdf}
          disabled={exportingPdf}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors disabled:opacity-60 shadow-sm"
          title="Download Automated Threat Summary PDF Report"
        >
          <FileDown className={`w-3.5 h-3.5 text-cyan-400 ${exportingPdf ? 'animate-bounce' : ''}`} />
          <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF'}</span>
        </button>
        <button
          onClick={reload}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs disabled:opacity-60 shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );

  if (loading && !data) {
    return (
      <div className="space-y-6">
        {header}
        <TableSkeleton rows={6} />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState message={error ?? 'No data was returned.'} onRetry={reload} />
      </div>
    );
  }

  const d = data;
  const total = Math.max(1, d.totalDevices);

  return (
    <div className="space-y-6 text-slate-100">
      {header}

      <MonitoringPanel />

      {/* Security score */}
      <div className="p-6 rounded-xl bg-[#090d14] border border-slate-800/80 shadow-xl grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="flex flex-col items-center justify-center md:items-start">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase">Security Score</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${healthStyle(d.health)}`}>• {d.health}</span>
          </div>
          <SecurityScoreGauge score={d.securityScore} maxScore={100} size={150} statusLabel={`${d.health} Posture`} />
        </div>
        <div className="md:col-span-2 p-4 rounded-lg bg-slate-950/80 border border-slate-800/80 text-xs">
          <div className="text-slate-500 text-[10px] uppercase font-semibold font-mono mb-2">
            Security Score: {d.securityScore} / 100 • Network health: {d.health}
          </div>
          {d.scoreReasons.length === 0 ? (
            <p className="text-emerald-400">No unresolved issues are reducing the score.</p>
          ) : (
            <ul className="space-y-1 text-slate-300 list-disc list-inside">
              {d.scoreReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          <p className="text-[10px] text-slate-500 mt-3">The score is a prioritisation aid computed from unresolved alerts and device states, not a guarantee of safety.</p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="Total devices" value={d.totalDevices} onClick={() => navigate('/devices')} />
        <Kpi label="Online devices" value={d.onlineDevices} bar="bg-emerald-400" ratio={d.onlineDevices / total} onClick={() => navigate('/devices')} />
        <Kpi label="Unknown devices" value={d.unknownDevices} tone="text-amber-400" bar="bg-amber-400" ratio={d.unknownDevices / total} onClick={() => navigate('/devices?status=Unknown')} />
        <Kpi label="Active threats" value={d.openAlerts} tone="text-red-400" onClick={() => navigate('/alerts')} />
        <Kpi label="Critical alerts" value={d.criticalAlerts} tone="text-red-400" onClick={() => navigate('/alerts')} />
        <Kpi label="High-risk devices" value={d.highRiskDevices} tone="text-orange-400" bar="bg-orange-400" ratio={d.highRiskDevices / total} onClick={() => navigate('/devices')} />
        <Kpi label="ARP events (24h)" value={d.arpEvents24h} onClick={() => navigate('/events')} />
        <Kpi label="Monitoring" value={d.monitoring.state} tone={d.monitoring.state === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400'} />
      </div>

      {/* Recent security events (live: reloads when the WebSocket pushes an alert) */}
      <div className="p-5 rounded-xl bg-[#090d14] border border-slate-800/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">Recent Security Events</h3>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border flex items-center gap-1 ${
                wsState === 'CONNECTED'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}
            >
              {wsState === 'CONNECTED' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {wsState === 'CONNECTED' ? 'Live' : 'Real-time connection unavailable'}
            </span>
          </div>
          <button onClick={() => navigate('/alerts')} className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            <span>All alerts</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {d.recentActivity.length === 0 ? (
          <EmptyState
            icon={<Activity className="w-5 h-5" />}
            title="No Security Alerts"
            message="No suspicious activity has been detected yet. Start monitoring to analyse ARP traffic."
          />
        ) : (
          <div className="space-y-2 font-mono text-xs">
            {d.recentActivity.map((a) => {
              const chip = riskChip(a.riskScore);
              return (
                <div
                  key={`${a.alertId}-${a.time}`}
                  className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/60 flex items-center justify-between gap-4 hover:bg-slate-900 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-slate-500 text-[11px] shrink-0">{formatRelativeTime(a.time)}</span>
                    <span className="font-bold text-slate-200 truncate">{a.title}</span>
                    <span className="text-slate-400 text-[11px] hidden sm:inline truncate">{a.target}</span>
                    {a.demo && <span className="text-[9px] text-amber-300 shrink-0">DEMO</span>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge status={a.status} />
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${chip.color}`}>{chip.label}</span>
                    <button onClick={() => navigate(`/alerts/${a.alertId}`)} className="text-cyan-400 hover:text-cyan-300 font-bold">
                      View
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Network overview from the real inventory */}
      <div className="p-5 rounded-xl bg-[#090d14] border border-slate-800/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-sm font-bold text-slate-100">Network Overview</h3>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">
              {d.subnet ? `Segment ${d.subnet}` : 'Segment not identified yet'} • {d.trustedDevices} trusted / {d.totalDevices} observed
            </p>
          </div>
          <button onClick={() => navigate('/network')} className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            <span>Network View</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {d.gateway ? (
          <div className="p-4 rounded-lg bg-slate-950/80 border border-slate-800/80 flex flex-wrap items-center gap-4 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-900 border border-cyan-500/40 text-center space-y-1">
              <Globe className="w-5 h-5 text-cyan-400 mx-auto" />
              <div className="text-[10px] text-slate-400">Gateway</div>
              <div className="font-bold text-slate-200">{d.gateway.ip}</div>
            </div>
            <div className="space-y-1 text-slate-300">
              <div>MAC <span className="text-slate-100">{d.gateway.mac}</span></div>
              <div>{d.gateway.vendor}{d.gateway.hostname ? ` • ${d.gateway.hostname}` : ''}</div>
              <div className="flex items-center gap-2">
                <Radio className={`w-3 h-3 ${d.gateway.online ? 'text-emerald-400' : 'text-slate-500'}`} />
                {d.gateway.online ? 'online' : 'offline'} • trust {d.gateway.trust.toLowerCase()}
                {d.gateway.trust !== 'TRUSTED' && (
                  <span className="text-amber-300 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> verify and mark Trusted to baseline it</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-lg bg-slate-950/80 border border-slate-800/80 text-xs text-slate-400 flex items-center gap-3">
            <Server className="w-5 h-5 text-slate-500" />
            No gateway has been identified. Set GATEWAY_IP on the backend and start monitoring to enable the gateway rule.
          </div>
        )}

        <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1"><Laptop className="w-3 h-3" /> {d.onlineDevices} online</span>
          <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-400" /> {d.trustedDevices} trusted</span>
          <span className="flex items-center gap-1"><ShieldAlert className="w-3 h-3 text-amber-400" /> {d.suspiciousDevices} suspicious or blocked</span>
        </div>
      </div>

      <SimulationPanel />
    </div>
  );
};
