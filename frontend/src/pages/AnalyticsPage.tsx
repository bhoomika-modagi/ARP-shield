import React, { useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { AnalyticsData, AnalyticsRangeCode, AlertType } from '../types';
import { env } from '../config/env';
import { useAsync } from '../hooks/useAsync';
import { analyticsService, CustomRange } from '../services/analyticsService';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { ALERT_TYPE_LABEL } from '../utils/alertMeta';

const SEV_COLORS: Record<string, string> = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#f59e0b', LOW: '#22c55e' };
const BAND_COLORS = ['#22c55e', '#f59e0b', '#f97316', '#ef4444'];
const AXIS = { fontSize: 10, fill: '#94a3b8' };
const TOOLTIP = { backgroundColor: '#0b0f17', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11 };

const RANGES: { code: AnalyticsRangeCode; label: string; hint: string }[] = [
  { code: '24H', label: '24H', hint: 'Daily (hourly buckets)' },
  { code: '7D', label: '7D', hint: 'Weekly' },
  { code: '30D', label: '30D', hint: 'Monthly' },
  { code: '90D', label: '90D', hint: 'Quarter' },
];

const Card: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="p-5 rounded-xl bg-[#090d14] border border-slate-800/80 shadow-xl space-y-3">
    <div>
      <h3 className="text-sm font-bold text-slate-100">{title}</h3>
      {note && <p className="text-[11px] text-slate-500 mt-0.5">{note}</p>}
    </div>
    <div className="h-64">{children}</div>
  </section>
);

export const AnalyticsPage: React.FC = () => {
  const [range, setRange] = useState<AnalyticsRangeCode>('7D');
  const [custom, setCustom] = useState<CustomRange | null>(null);
  const [draft, setDraft] = useState<CustomRange>({ from: '', to: '' });

  const { data, loading, error, reload } = useAsync(
    () => analyticsService.overview(range, custom ?? undefined),
    [range, custom?.from, custom?.to],
  );

  const safeData: AnalyticsData = (data && !Array.isArray(data) && typeof data === 'object') ? data : {
    alertTrend: [],
    severity: [],
    eventTypes: [],
    riskTrend: [],
    deviceRisk: { distribution: [], topRisk: [] },
  };

  const safeSeverity = Array.isArray(safeData.severity) ? safeData.severity : [];
  const safeEventTypes = Array.isArray(safeData.eventTypes) ? safeData.eventTypes : [];
  const safeAlertTrend = Array.isArray(safeData.alertTrend) ? safeData.alertTrend : [];
  const safeRiskTrend = Array.isArray(safeData.riskTrend) ? safeData.riskTrend : [];
  const safeDistribution = Array.isArray(safeData.deviceRisk?.distribution) ? safeData.deviceRisk.distribution : [];
  const safeTopRisk = Array.isArray(safeData.deviceRisk?.topRisk) ? safeData.deviceRisk.topRisk : [];

  const totalAlerts = safeSeverity.reduce((s, c) => s + (c?.value || 0), 0);
  const totalTrendAlerts = safeAlertTrend.reduce((s, b) => s + (b?.critical || 0) + (b?.high || 0) + (b?.medium || 0) + (b?.low || 0), 0);
  const totalDevices = safeDistribution.reduce((s, c) => s + (c?.value || 0), 0) + safeTopRisk.length;

  const isCompletelyEmpty =
    !data ||
    Array.isArray(data) ||
    (totalAlerts === 0 && totalTrendAlerts === 0 && totalDevices === 0 && safeEventTypes.length === 0);

  const applyCustom = () => {
    if (draft.from && draft.to && draft.from <= draft.to) setCustom({ ...draft });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Analytics</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Alert and risk trends computed from stored detections{custom ? ` (${custom.from} to ${custom.to}, UTC)` : ''}. Times are UTC.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button
                key={r.code}
                title={r.hint}
                onClick={() => {
                  setCustom(null);
                  setRange(r.code);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  !custom && range === r.code ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {!env.useMockData && (
            <div className="flex items-center gap-1 text-xs">
              <input aria-label="From date" type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-200" />
              <span className="text-slate-500">to</span>
              <input aria-label="To date" type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-200" />
              <button onClick={applyCustom} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">
                Apply
              </button>
            </div>
          )}
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={6} />
      ) : error && !isCompletelyEmpty ? (
        <ErrorState message={error} onRetry={reload} />
      ) : isCompletelyEmpty ? (
        <EmptyState
          icon={<BarChart3 className="w-5 h-5 text-cyan-400" />}
          title="No analytics data available"
          message="No analytics data available yet. Start monitoring or seed sample network traffic to view trend charts and security metrics."
        />
      ) : (
        <>
          {totalAlerts === 0 && (
            <EmptyState
              icon={<BarChart3 className="w-5 h-5 text-cyan-400" />}
              title="No alerts in this period"
              message="No suspicious activity has been detected during the selected time period. Device risk is shown below."
            />
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card title="Alert Trend" note="Alerts raised per period, by severity">
              {safeAlertTrend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No alert trend data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={safeAlertTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="label" tick={AXIS} />
                    <YAxis allowDecimals={false} tick={AXIS} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="critical" stackId="a" stroke={SEV_COLORS.CRITICAL} fill={SEV_COLORS.CRITICAL} fillOpacity={0.5} name="Critical" />
                    <Area type="monotone" dataKey="high" stackId="a" stroke={SEV_COLORS.HIGH} fill={SEV_COLORS.HIGH} fillOpacity={0.5} name="High" />
                    <Area type="monotone" dataKey="medium" stackId="a" stroke={SEV_COLORS.MEDIUM} fill={SEV_COLORS.MEDIUM} fillOpacity={0.5} name="Medium" />
                    <Area type="monotone" dataKey="low" stackId="a" stroke={SEV_COLORS.LOW} fill={SEV_COLORS.LOW} fillOpacity={0.5} name="Low" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Severity Distribution" note={`${totalAlerts} alert(s) in the period`}>
              {totalAlerts === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No alerts in this period</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={safeSeverity} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                      {safeSeverity.map((s, idx) => (
                        <Cell key={s?.name || `sev-${idx}`} fill={SEV_COLORS[s?.name] ?? '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Event Types" note="Alerts by detection rule">
              {safeEventTypes.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No event types recorded</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={safeEventTypes.map((e) => ({ ...e, label: ALERT_TYPE_LABEL[e?.name as AlertType] ?? e?.name ?? 'Event' }))} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" allowDecimals={false} tick={AXIS} />
                    <YAxis type="category" dataKey="label" width={170} tick={AXIS} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Bar dataKey="value" name="Alerts" fill="#38bdf8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Risk Trend" note="Average and highest alert risk score per period. Gaps mean no alerts.">
              {safeRiskTrend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No risk trend data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={safeRiskTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="label" tick={AXIS} />
                    <YAxis domain={[0, 100]} tick={AXIS} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="avgRisk" name="Average" stroke="#38bdf8" strokeWidth={2} connectNulls={false} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="maxRisk" name="Highest" stroke="#ef4444" strokeWidth={2} connectNulls={false} dot={{ r: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Device Risk Distribution" note="Current device risk scores, banded like alert severity">
              {safeDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No device data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={safeDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" tick={AXIS} />
                    <YAxis allowDecimals={false} tick={AXIS} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Bar dataKey="value" name="Devices" radius={[4, 4, 0, 0]}>
                      {safeDistribution.map((d, i) => (
                        <Cell key={d?.name || `band-${i}`} fill={BAND_COLORS[i % BAND_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>

            <section className="p-5 rounded-xl bg-[#090d14] border border-slate-800/80 shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-slate-100">Highest-Risk Devices</h3>
              {safeTopRisk.length === 0 ? (
                <p className="text-xs text-slate-500">No device currently has a risk score above zero.</p>
              ) : (
                <ol className="space-y-2 text-xs">
                  {safeTopRisk.map((d, idx) => (
                    <li key={d?.id ?? `top-${idx}`} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-slate-950/70 border border-slate-800/60">
                      <span className="min-w-0 truncate">
                        <span className="font-semibold text-slate-100">{d?.hostname ?? 'Unknown'}</span>{' '}
                        <span className="font-mono text-slate-400">{d?.ip ?? '-'}</span>
                      </span>
                      <span className="font-mono font-bold text-slate-200 shrink-0">{d?.riskScore ?? 0}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};
