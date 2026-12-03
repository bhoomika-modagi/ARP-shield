import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RefreshCw, ArrowRight, ShieldAlert } from 'lucide-react';
import { AlertStatus, AlertType, SecurityAlert, SeverityLevel } from '../types';
import { alertService } from '../services/alertService';
import { toErrorMessage } from '../services/apiClient';
import { Badge } from '../components/common/Badge';
import { RiskBadge } from '../components/common/RiskBadge';
import { HostnameBadge } from '../components/common/HostnameBadge';
import { MacBadge } from '../components/common/MacBadge';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { ALERT_STATUS_LABEL, ALERT_TYPE_LABEL, isOpenAlert } from '../utils/alertMeta';
import { formatTimestamp } from '../utils/formatters';
import { useRealtime } from '../context/RealtimeContext';

const PAGE_SIZE = 8;
const SEVERITIES: ('ALL' | SeverityLevel)[] = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export const AlertsPage: React.FC = () => {
  const navigate = useNavigate();
  const { liveAlertCount } = useRealtime();
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<'ALL' | SeverityLevel>('ALL');
  const [status, setStatus] = useState<'ALL' | AlertStatus>('ALL');
  const [type, setType] = useState<'ALL' | AlertType>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAlerts(await alertService.list());
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, liveAlertCount]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      if (!a) return false;
      if (severity !== 'ALL' && a.severity !== severity) return false;
      if (status !== 'ALL' && a.status !== status) return false;
      if (type !== 'ALL' && a.alertType !== type) return false;
      const detected = a.detectedAt || '';
      if (dateFrom && detected && detected.slice(0, 10) < dateFrom) return false;
      if (!q) return true;
      const fields = [
        String(a.id ?? ''),
        a.title ?? '',
        a.deviceName ?? '',
        a.sourceIp ?? '',
        a.sourceMac ?? '',
        a.observedMac ?? '',
      ];
      return fields.some((v) => v.toLowerCase().includes(q));
    });
  }, [alerts, search, severity, status, type, dateFrom]);

  useEffect(() => setPage(1), [search, severity, status, type, dateFrom]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const open = alerts.filter((a) => isOpenAlert(a.status)).length;
  const critical = alerts.filter((a) => a.severity === 'CRITICAL' && isOpenAlert(a.status)).length;

  const select = 'px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Security Alerts</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Potential indicators raised by the detection engine. Review the evidence before drawing conclusions.
          </p>
        </div>
        <button
          onClick={load}
          className="self-start flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:bg-slate-800"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          ['OPEN ALERTS', open, 'text-cyan-400'],
          ['CRITICAL (OPEN)', critical, 'text-red-400'],
          ['TOTAL', alerts.length, 'text-slate-200'],
        ].map(([label, value, color]) => (
          <div key={label as string} className="p-4 rounded-xl bg-[#090d14] border border-slate-800/80">
            <div className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">{label}</div>
            <div className={`text-2xl font-black font-mono ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search alerts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, device, IP or MAC"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          />
        </div>
        <select aria-label="Severity" className={select} value={severity} onChange={(e) => setSeverity(e.target.value as 'ALL' | SeverityLevel)}>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s === 'ALL' ? 'All severities' : s}</option>
          ))}
        </select>
        <select aria-label="Status" className={select} value={status} onChange={(e) => setStatus(e.target.value as 'ALL' | AlertStatus)}>
          <option value="ALL">All statuses</option>
          {(Object.keys(ALERT_STATUS_LABEL) as AlertStatus[]).map((s) => (
            <option key={s} value={s}>{ALERT_STATUS_LABEL[s]}</option>
          ))}
        </select>
        <select aria-label="Alert type" className={select} value={type} onChange={(e) => setType(e.target.value as 'ALL' | AlertType)}>
          <option value="ALL">All types</option>
          {(Object.keys(ALERT_TYPE_LABEL) as AlertType[]).map((t) => (
            <option key={t} value={t}>{ALERT_TYPE_LABEL[t]}</option>
          ))}
        </select>
        <input aria-label="Detected on or after" type="date" className={select} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="w-5 h-5" />}
          title="No Security Alerts"
          message="No suspicious activity has been detected during the selected time period."
        />
      ) : (
        <div className="rounded-2xl bg-[#090d14] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                {['Alert ID', 'Time', 'Severity', 'Type', 'Device', 'IP', 'MAC', 'Status', 'Risk', ''].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr
                  key={a.id}
                  className="border-b border-slate-800/60 hover:bg-slate-800/30 cursor-pointer"
                  onClick={() => navigate(`/alerts/${a.id}`)}
                >
                  <td className="px-3 py-3 font-mono text-slate-300 whitespace-nowrap">
                    {a.id}
                    {a.isDemo && <span className="ml-1.5 text-[9px] text-amber-300">DEMO</span>}
                  </td>
                  <td className="px-3 py-3 text-slate-400 whitespace-nowrap">{formatTimestamp(a.detectedAt)}</td>
                  <td className="px-3 py-3"><Badge severity={a.severity} /></td>
                  <td className="px-3 py-3 text-slate-200">{ALERT_TYPE_LABEL[a.alertType] ?? a.alertType}</td>
                  <td className="px-3 py-3 text-slate-300">{a.deviceName || a.sourceIp || 'Device'}</td>
                  <td className="px-3 py-3">
                    <HostnameBadge
                      deviceId={String(a.deviceId || a.id)}
                      hostname={undefined}
                      ipAddress={a.sourceIp}
                      inline
                    />
                  </td>
                  <td className="px-3 py-3">
                    <MacBadge
                      mac={a.observedMac}
                      vendor={a.observedVendor}
                      isRandomized={a.isRandomizedMac}
                    />
                  </td>
                  <td className="px-3 py-3"><Badge status={a.status}>{ALERT_STATUS_LABEL[a.status] ?? a.status}</Badge></td>
                  <td className="px-3 py-3"><RiskBadge score={a.riskScore} showLabel={false} size="sm" /></td>
                  <td className="px-3 py-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/alerts/${a.id}`); }}
                      className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-bold"
                    >
                      Investigate <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-400">
            <span>{filtered.length} alert(s)</span>
            <div className="flex items-center gap-2">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 disabled:opacity-40">Prev</button>
              <span>Page {page} of {pages}</span>
              <button disabled={page === pages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
