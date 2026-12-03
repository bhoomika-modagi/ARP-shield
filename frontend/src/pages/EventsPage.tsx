import React, { useEffect, useRef, useState } from 'react';
import { Radio, RefreshCw, Search } from 'lucide-react';
import { ArpEvent } from '../types';
import { arpEventService } from '../services/arpEventService';
import { toErrorMessage } from '../services/apiClient';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { MacBadge } from '../components/common/MacBadge';
import { formatTimestamp } from '../utils/formatters';

type OperationFilter = 'ALL' | 'REQUEST' | 'REPLY';

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<ArpEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [operation, setOperation] = useState<OperationFilter>('ALL');
  const [live, setLive] = useState(false);
  const request = useRef(0);

  const load = async (silent = false) => {
    const id = ++request.current;
    if (!silent) setLoading(true);
    try {
      const page = await arpEventService.list({ q: search.trim() || undefined, operation: operation === 'ALL' ? undefined : operation });
      if (id !== request.current) return; // a newer request superseded this one
      const rawItems = Array.isArray(page) ? page : page?.items;
      const safeItems = Array.isArray(rawItems) ? rawItems : [];
      const safeTotal = typeof page === 'object' && page !== null && typeof (page as any).total === 'number'
        ? (page as any).total
        : safeItems.length;
      setEvents(safeItems);
      setTotal(safeTotal);
      setError(null);
    } catch (e) {
      if (id === request.current) {
        setEvents([]);
        setTotal(0);
        setError(toErrorMessage(e));
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  };

  // Reload when a filter changes (debounced for typing).
  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [search, operation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Optional live tail: poll every 5 s without flashing the loading state.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => void load(true), 5000);
    return () => clearInterval(t);
  }, [live, search, operation]); // eslint-disable-line react-hooks/exhaustive-deps

  const field = 'px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500';
  const safeEvents = Array.isArray(events) ? events : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">ARP Events</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            ARP metadata captured on the monitored interface (addresses and operation only, no packet payloads).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLive(!live)}
            aria-pressed={live}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold ${
              live ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${live ? 'animate-pulse' : ''}`} /> {live ? 'Live' : 'Live tail'}
          </button>
          <button onClick={() => void load()} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:bg-slate-800">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search ARP events"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IP or MAC"
            className={`w-full pl-9 ${field}`}
          />
        </div>
        <select aria-label="Operation" className={field} value={operation} onChange={(e) => setOperation(e.target.value as OperationFilter)}>
          <option value="ALL">All operations</option>
          <option value="REQUEST">Requests</option>
          <option value="REPLY">Replies</option>
        </select>
      </div>

      {loading && safeEvents.length === 0 ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : safeEvents.length === 0 ? (
        <EmptyState
          icon={<Radio className="w-5 h-5 text-cyan-400" />}
          title="No events captured yet"
          message={search || operation !== 'ALL' ? 'No events match the current filters.' : 'No ARP traffic has been captured yet. Start monitoring on an authorized interface.'}
        />
      ) : (
        <div className="rounded-2xl bg-[#090d14] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                {['Time', 'Operation', 'Source IP', 'Source MAC', 'Destination IP', 'Destination MAC', 'Interface'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safeEvents.map((e, idx) => (
                <tr key={e?.id ?? `event-${idx}`} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                  <td className="px-3 py-2.5 text-slate-400 whitespace-nowrap">{formatTimestamp(e?.timestamp || (e as any)?.eventTime)}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${e?.operation === 'REPLY' ? 'bg-violet-500/15 text-violet-300' : 'bg-cyan-500/15 text-cyan-300'}`}>
                      {e?.operation ?? 'REQUEST'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-200">{e?.sourceIp ?? '-'}</td>
                  <td className="px-3 py-2.5">
                    <MacBadge
                      mac={e?.sourceMac}
                      vendor={e?.vendorName}
                      isRandomized={e?.isRandomizedMac}
                    />
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-200">{e?.destinationIp ?? '-'}</td>
                  <td className="px-3 py-2.5">
                    <MacBadge
                      mac={e?.destinationMac}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-slate-400">{e?.interfaceName ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 text-xs text-slate-400">
            Showing the newest {safeEvents.length} of {(total ?? safeEvents.length).toLocaleString()} matching event(s).
          </div>
        </div>
      )}
    </div>
  );
};
