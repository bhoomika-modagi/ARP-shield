import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { deviceService } from '../services/deviceService';
import { useAsync } from '../hooks/useAsync';
import { ErrorState, TableSkeleton } from '../components/common/StateViews';
import { Badge } from '../components/common/Badge';
import { RiskBadge } from '../components/common/RiskBadge';
import { MacBadge } from '../components/common/MacBadge';
import { EmptyState } from '../components/common/StateViews';
import { formatTimestamp } from '../utils/formatters';
import { resolveMacVendor } from '../utils/macVendor';

export const DeviceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: device, loading, error, reload } = useAsync(() => (id ? deviceService.get(id) : Promise.resolve(undefined)), [id]);

  const back = (
    <button onClick={() => navigate('/devices')} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-800">
      <ArrowLeft className="w-4 h-4" /> Back to Devices
    </button>
  );

  if (loading) return <div className="space-y-4">{back}<TableSkeleton rows={4} /></div>;
  if (error) return <div className="space-y-4">{back}<ErrorState message={error} onRetry={reload} /></div>;
  if (!device) {
    return <div className="space-y-4">{back}<EmptyState title="Device not found" message="This device is not in the inventory." /></div>;
  }

  const info: [string, React.ReactNode][] = [
    ['IP address', device.ipAddress],
    ['MAC address', <MacBadge mac={device.macAddress} vendor={device.vendorName || device.vendor} isRandomized={device.isRandomizedMac} />],
    ['Expected MAC', device.expectedMacAddress ? <MacBadge mac={device.expectedMacAddress} /> : '—'],
    ['Hostname', device.hostname || '—'],
    ['Manufacturer', device.vendorName || device.vendor || resolveMacVendor(device.macAddress)],
    ['Device type', device.type],
    ['First seen', formatTimestamp(device.firstSeen)],
    ['Last seen', formatTimestamp(device.lastSeen)],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        {back}
        <div className="flex items-center gap-2"><Badge status={device.status} /><RiskBadge score={device.riskScore} /></div>
      </div>
      <h1 className="text-2xl font-extrabold text-slate-100">{device.hostname}</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {info.map(([label, value]) => (
          <div key={label} className="p-3 rounded-xl bg-[#090d14] border border-slate-800/80">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</div>
            <div className="text-xs font-mono text-slate-100 mt-1 break-all">{value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-[#090d14] border border-slate-800/80 overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-100 px-4 pt-4">IP-MAC history</h2>
        {device.arpHistory.length === 0 ? (
          <p className="p-4 text-xs text-slate-400">No mapping changes recorded for this device.</p>
        ) : (
          <table className="w-full text-xs text-left mt-2">
            <thead className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>{['Time', 'IP', 'MAC', 'Result'].map((h) => <th key={h} scope="col" className="px-4 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {device.arpHistory.map((h) => {
                const suspicious = h.status === 'SUSPICIOUS';
                return (
                  <tr key={h.id} className={`border-b border-slate-800/60 ${suspicious ? 'bg-red-500/5' : ''}`}>
                    <td className="px-4 py-2 text-slate-400">{formatTimestamp(h.timestamp)}</td>
                    <td className="px-4 py-2 font-mono text-slate-200">{h.ipAddress}</td>
                    <td className="px-4 py-2 font-mono text-slate-200">{h.macAddress}</td>
                    <td className="px-4 py-2">
                      {suspicious ? (
                        <span className="text-red-400 flex items-center gap-1 font-semibold"><AlertTriangle className="w-3 h-3" /> Suspicious change</span>
                      ) : (
                        <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {h.status === 'BASELINE' ? 'Baseline' : 'Verified'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
