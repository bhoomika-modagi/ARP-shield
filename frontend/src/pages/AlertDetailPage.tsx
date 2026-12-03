import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, Search, XCircle, ShieldCheck, AlertTriangle, Layers, Clock } from 'lucide-react';
import { AlertStatus, SecurityAlert } from '../types';
import { alertService } from '../services/alertService';
import { toErrorMessage } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { RiskBadge } from '../components/common/RiskBadge';
import { MacBadge } from '../components/common/MacBadge';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { ALERT_STATUS_LABEL, ALERT_TRANSITIONS, ALERT_TYPE_LABEL } from '../utils/alertMeta';
import { can } from '../utils/permissions';
import { formatTimestamp } from '../utils/formatters';
import { speak, cancelSpeech } from '../utils/speech';

type Action = 'acknowledge' | 'investigate' | 'resolve' | 'dismiss';

const ACTIONS: { action: Action; to: AlertStatus; label: string; icon: React.ReactNode; style: string }[] = [
  { action: 'acknowledge', to: 'ACKNOWLEDGED', label: 'Acknowledge', icon: <Eye className="w-4 h-4" />, style: 'bg-slate-800 hover:bg-slate-700 text-slate-100' },
  { action: 'investigate', to: 'INVESTIGATING', label: 'Start Investigation', icon: <Search className="w-4 h-4" />, style: 'bg-cyan-600 hover:bg-cyan-500 text-white' },
  { action: 'resolve', to: 'RESOLVED', label: 'Resolve', icon: <CheckCircle2 className="w-4 h-4" />, style: 'bg-emerald-600 hover:bg-emerald-500 text-white' },
  { action: 'dismiss', to: 'DISMISSED', label: 'Dismiss', icon: <XCircle className="w-4 h-4" />, style: 'bg-slate-800 hover:bg-slate-700 text-slate-300' },
];

export const AlertDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [alert, setAlert] = useState<SecurityAlert | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      setAlert(await alertService.getById(id));
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      speak(
        "Investigation mode. Look at the expected mapping in green. This is the real router. Now look at the observed mapping in red. This is not the real MAC address. This is the hacker's fake MAC address. The system has successfully identified the mismatch.",
        1.1
      );
    }, 1000);

    return () => {
      clearTimeout(timer);
      cancelSpeech();
    };
  }, [id]);

  const run = async (action: Action) => {
    if (!alert || !user) return;
    setBusy(true);
    try {
      const updated = await alertService.transition(alert.id, action, user.email);
      setAlert(updated);
      addToast('success', 'Alert updated', `Status is now ${ALERT_STATUS_LABEL[updated.status]}. The action was written to the audit log.`);
    } catch (e) {
      addToast('error', 'Action failed', toErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <button
      onClick={() => navigate('/alerts')}
      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-800"
    >
      <ArrowLeft className="w-4 h-4" /> Back to Security Alerts
    </button>
  );

  if (loading) return <div className="space-y-4">{back}<TableSkeleton rows={5} /></div>;
  if (error) return <div className="space-y-4">{back}<ErrorState message={error} onRetry={load} /></div>;
  if (!alert) return <div className="space-y-4">{back}<EmptyState title="Alert not found" message="The security alert does not exist or was removed." /></div>;

  const canModify = can(user?.role, 'alerts:modify');
  const allowed = ALERT_TRANSITIONS[alert.status];
  const card = 'p-5 rounded-2xl bg-[#090d14] border border-slate-800/80';
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-800/50 last:border-0 text-xs">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono text-slate-100 text-right">{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        {back}
        <div className="flex items-center gap-2">
          {alert.isDemo && <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">DEMO EVENT</span>}
          <Badge severity={alert.severity} />
          <Badge status={alert.status}>{ALERT_STATUS_LABEL[alert.status]}</Badge>
        </div>
      </div>

      <div className={`${card} space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">ALERT {alert.id}</div>
            <h1 className="text-2xl font-extrabold text-slate-100 mt-1">{alert.title}</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">{alert.description}</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase font-semibold text-slate-400">Risk score</div>
            <RiskBadge score={alert.riskScore} size="lg" className="mt-1" />
            <p className="text-[10px] text-slate-500 mt-1">An indicator, not proof of malicious intent.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-800">
          {canModify ? (
            ACTIONS.map((a) => (
              <button
                key={a.action}
                disabled={busy || !allowed.includes(a.to)}
                onClick={() => run(a.action)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${a.style}`}
              >
                {a.icon} {a.label}
              </button>
            ))
          ) : (
            <p className="text-xs text-slate-500">Your role (Viewer) can read alerts but cannot change their status.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={card}>
          <h3 className="text-sm font-bold text-slate-100 mb-2">Alert Information</h3>
          {row('Alert type', ALERT_TYPE_LABEL[alert.alertType])}
          {row('Detected', formatTimestamp(alert.detectedAt))}
          {row('Device', alert.deviceName)}
          {row('Source IP', alert.sourceIp)}
          {row('Source MAC', <MacBadge mac={alert.sourceMac} />)}
          {row('Gateway related', alert.isGatewayRelated ? 'Yes' : 'No')}
          {row('Detection rule', alert.detectionRule)}
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="p-5 rounded-2xl bg-[#090d14] border-2 border-emerald-500/30">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 mb-2"><ShieldCheck className="w-4 h-4" /> Expected mapping (baseline)</div>
            {row('IP', alert.sourceIp)}
            {row('MAC', <MacBadge mac={alert.expectedMac} vendor={alert.expectedVendor} />)}
            {row('Vendor', alert.expectedVendor || '—')}
          </div>
          <div className="p-5 rounded-2xl bg-[#090d14] border-2 border-red-500/40">
            <div className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4" /> Observed mapping</div>
            {row('IP', alert.sourceIp)}
            {row('MAC', <MacBadge mac={alert.observedMac} vendor={alert.observedVendor} isRandomized={alert.isRandomizedMac} />)}
            {row('Vendor', alert.observedVendor || '—')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={card}>
          <h3 className="text-sm font-bold text-slate-100 mb-2 flex items-center gap-2"><Layers className="w-4 h-4 text-cyan-400" /> Evidence</h3>
          {row('Previous MAC', alert.evidence.previousMac ?? '-')}
          {row('ARP events', alert.evidence.arpEventCount)}
          {row('Frequency', `${alert.evidence.framesPerMinute} / min`)}
          {row('Related IPs', alert.evidence.relatedIps.length ? alert.evidence.relatedIps.join(', ') : '-')}
          <div className="pt-3">
            <div className="text-[11px] text-slate-400 mb-1.5">Correlated indicators</div>
            <div className="flex flex-wrap gap-1.5">
              {alert.evidence.correlatedIndicators.map((c) => (
                <span key={c} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-mono">{c}</span>
              ))}
            </div>
            {alert.evidence.correlatedIndicators.length > 1 && (
              <p className="text-[11px] text-amber-300 mt-2">Several indicators occurred together, which raised the risk score. This is a potential ARP spoofing indicator and should be verified.</p>
            )}
          </div>
        </div>

        <div className={card}>
          <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-cyan-400" /> Investigation timeline</h3>
          <ol className="relative pl-4 space-y-3 before:absolute before:left-1.5 before:top-1 before:bottom-1 before:w-0.5 before:bg-slate-800">
            {alert.timeline.map((t, i) => (
              <li key={i} className="relative text-xs">
                <span className="absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full bg-cyan-500 border-2 border-slate-900" />
                <div className="font-mono text-[11px] text-slate-500">{formatTimestamp(t.time)}</div>
                <div className="text-slate-200">
                  {t.label}
                  {t.actor && <span className="text-slate-500"> • {t.actor}</span>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
