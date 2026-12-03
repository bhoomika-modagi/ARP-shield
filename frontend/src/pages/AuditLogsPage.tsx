import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollText, Search, RefreshCw } from 'lucide-react';
import { AuditLogEntry } from '../types';
import { auditService } from '../services/auditService';
import { toErrorMessage } from '../services/apiClient';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { formatTimestamp } from '../utils/formatters';

const PAGE_SIZE = 10;

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('ALL');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLogs(await auditService.list());
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const actions = useMemo(() => Array.from(new Set(logs.map((l) => l.action))).sort(), [logs]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (action === 'ALL' || l.action === action) &&
        (!q || [l.username, l.resource, l.details, l.action].some((v) => v.toLowerCase().includes(q))),
    );
  }, [logs, search, action]);

  useEffect(() => setPage(1), [search, action]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Audit Logs</h1>
          <p className="text-xs text-slate-400 mt-0.5">Read-only record of security-relevant actions. Entries cannot be edited.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:bg-slate-800">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search audit logs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, resource or details"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          />
        </div>
        <select aria-label="Action" value={action} onChange={(e) => setAction(e.target.value)} className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200">
          <option value="ALL">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<ScrollText className="w-5 h-5" />} title="No audit entries" message="No recorded actions match the current filters." />
      ) : (
        <div className="rounded-2xl bg-[#090d14] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>{['Timestamp', 'User', 'Action', 'Resource', 'IP', 'Details'].map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map((l) => (
                <tr key={l.id} className="border-b border-slate-800/60">
                  <td className="px-3 py-3 text-slate-400 whitespace-nowrap">{formatTimestamp(l.timestamp)}</td>
                  <td className="px-3 py-3 text-slate-200">{l.username}</td>
                  <td className="px-3 py-3 font-mono text-cyan-300 whitespace-nowrap">{l.action}</td>
                  <td className="px-3 py-3 text-slate-300">{l.resource}</td>
                  <td className="px-3 py-3 font-mono text-slate-400">{l.ipAddress}</td>
                  <td className="px-3 py-3 text-slate-400">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-400">
            <span>{filtered.length} entries</span>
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
