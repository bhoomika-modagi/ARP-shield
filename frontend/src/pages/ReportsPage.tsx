import React, { useState } from 'react';
import { FileCheck2, Download, Plus, Printer, Clock, AlertTriangle, ShieldCheck, CheckCircle2, FileText } from 'lucide-react';
import { ReportKind, SecurityReport } from '../types';
import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { reportService, REPORT_LABELS, ReportOptions, ReportRangeCode } from '../services/reportService';
import { toErrorMessage } from '../services/apiClient';
import { can } from '../utils/permissions';
import { formatTimestamp } from '../utils/formatters';
import { Modal } from '../components/common/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';

const RANGES: ReportRangeCode[] = ['24H', '7D', '30D', '90D'];

export const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { data: reports, loading, error, reload } = useAsync(() => reportService.list(), []);
  const [selected, setSelected] = useState<SecurityReport | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<ReportKind>('SECURITY_SUMMARY');
  const [range, setRange] = useState<ReportRangeCode>('7D');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const active = selected ?? reports?.[0] ?? null;
  const kinds = (Object.keys(REPORT_LABELS) as ReportKind[]).filter((k) => k !== 'AUDIT_REPORT' || can(user?.role, 'audit:view'));
  const options = (): ReportOptions => ({ type, timeRange: range, from: range === 'CUSTOM' ? from : undefined, to: range === 'CUSTOM' ? to : undefined });

  const customInvalid = range === 'CUSTOM' && (!from || !to || from > to);

  const generate = async () => {
    if (customInvalid) return;
    setBusy(true);
    try {
      const report = await reportService.generate(options(), user?.email ?? 'unknown');
      setSelected(report);
      setShowModal(false);
      reload();
      addToast('success', 'Report generated', `${report.title} was computed from current data.`);
    } catch (e) {
      addToast('error', 'Could not generate report', toErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const exportPdf = async () => {
    setDownloadingPdf(true);
    try {
      await reportService.downloadPdf(active?.timeRange || range || '7D');
      addToast('success', 'PDF downloaded', 'Threat Summary PDF exported successfully.');
    } catch (e) {
      addToast('error', 'PDF export failed', toErrorMessage(e));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const exportCsv = async () => {
    if (!active) return;
    setExportingCsv(true);
    const activeType = active.type || type;
    const activeRange = active.timeRange || range;
    try {
      await reportService.exportCsv(
        {
          type: activeType,
          timeRange: activeRange,
          from: activeRange === 'CUSTOM' ? from : undefined,
          to: activeRange === 'CUSTOM' ? to : undefined,
        },
        active
      );
      addToast('success', 'CSV downloaded', `${REPORT_LABELS[activeType] || active.title} records exported successfully.`);
    } catch (e) {
      addToast('error', 'Export failed', toErrorMessage(e));
    } finally {
      setExportingCsv(false);
    }
  };

  const metric = (label: string, value: number | string, tone = 'text-slate-100') => (
    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`text-xl font-black font-mono ${tone}`}>{value}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80 no-print">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Security Assessment & Reports</h1>
          <p className="text-xs text-slate-400 mt-1">Reports are computed from stored data when generated. Export CSV for the underlying records; print for a PDF.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg"
        >
          <Plus className="w-4 h-4" /> New report
        </button>
      </div>

      {loading && !reports ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !active ? (
        <EmptyState
          icon={<FileCheck2 className="w-5 h-5" />}
          title="No reports yet"
          message="Generate a report to snapshot the current security posture and recent alerts."
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <article id="report-print-area" className="xl:col-span-2 p-6 rounded-2xl bg-[#090d14] border border-slate-800/80 space-y-5">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">{active.timeRange} window</div>
                <h2 className="text-xl font-extrabold text-slate-100 mt-1">{active.title}</h2>
                <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> Generated {formatTimestamp(active.generatedAt)}
                  {active.generatedBy ? ` by ${active.generatedBy}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  onClick={exportPdf}
                  disabled={downloadingPdf}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700/80 disabled:opacity-50"
                  title="Download server-generated Threat Summary PDF Report"
                >
                  <FileText className={`w-4 h-4 text-cyan-400 ${downloadingPdf ? 'animate-bounce' : ''}`} />
                  <span>{downloadingPdf ? 'Exporting...' : 'Export Threat PDF'}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                >
                  <Printer className="w-4 h-4" /> Print
                </button>
                <button
                  onClick={exportCsv}
                  disabled={exportingCsv}
                  title="Download CSV records for this report"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Download className={`w-4 h-4 ${exportingCsv ? 'animate-bounce' : ''}`} />
                  <span>{exportingCsv ? 'Exporting...' : 'Export CSV'}</span>
                </button>
              </div>
            </header>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {metric('Security score', `${active.securityScore ?? 100}/100`, (active.securityScore ?? 100) >= 80 ? 'text-emerald-400' : (active.securityScore ?? 100) >= 50 ? 'text-amber-400' : 'text-red-400')}
              {metric('Devices', active.totalDevicesCount ?? 0)}
              {metric('Unresolved alerts', active.activeThreatsCount ?? 0, 'text-amber-400')}
              {metric('Resolved (period)', active.resolvedThreatsCount ?? 0, 'text-emerald-400')}
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{active.summaryText ?? ''}</p>

            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Top open risks
              </h3>
              {(active.topRisks ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No unresolved alerts.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                  {(active.topRisks ?? []).map((r, idx) => (
                    <li key={`risk-${idx}`}>{r}</li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Recommendations
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {(active.recommendations ?? []).map((r, idx) => (
                  <li key={`rec-${idx}`} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" /> {r}
                  </li>
                ))}
              </ul>
            </section>
          </article>

          <aside className="p-5 rounded-2xl bg-[#090d14] border border-slate-800/80 space-y-3 no-print">
            <h3 className="text-sm font-bold text-slate-100">Generated reports</h3>
            <ul className="space-y-2">
              {(reports ?? []).map((r, idx) => (
                <li key={r.id ?? `rep-${idx}`}>
                  <button
                    onClick={() => setSelected(r)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                      active.id === r.id ? 'bg-cyan-500/10 border-cyan-500/40' : 'bg-slate-950 border-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    <div className="font-semibold text-slate-100">{r.title ?? 'Security Report'}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{formatTimestamp(r.generatedAt)}</div>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New report" subtitle="Choose what to report on and the time window">
        <div className="space-y-4 text-xs">
          <label className="block space-y-1 text-slate-300 font-semibold">
            Report type
            <select value={type} onChange={(e) => setType(e.target.value as ReportKind)} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-normal">
              {kinds.map((k) => (
                <option key={k} value={k}>{REPORT_LABELS[k]}</option>
              ))}
            </select>
          </label>

          <div>
            <div className="text-slate-300 font-semibold mb-2">Time window (UTC)</div>
            <div className="grid grid-cols-5 gap-2">
              {[...RANGES, ...(env.useMockData ? [] : (['CUSTOM'] as ReportRangeCode[]))].map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`py-2 rounded-xl font-bold border transition-colors ${
                    range === r ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {r === 'CUSTOM' ? 'Custom' : r}
                </button>
              ))}
            </div>
            {range === 'CUSTOM' && (
              <div className="flex items-center gap-2 mt-3">
                <input aria-label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="flex-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100" />
                <span className="text-slate-500">to</span>
                <input aria-label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="flex-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100" />
              </div>
            )}
            {customInvalid && <p className="text-amber-300 mt-2">Choose a start date that is not after the end date.</p>}
          </div>

          <p className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 leading-relaxed">
            The summary uses live data: scores, counts, top risks and recommendations only mention what is actually present. Use Export CSV for the underlying alert, device, activity or audit records.
          </p>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700">
              Cancel
            </button>
            <button onClick={generate} disabled={busy || customInvalid} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50">
              {busy ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
