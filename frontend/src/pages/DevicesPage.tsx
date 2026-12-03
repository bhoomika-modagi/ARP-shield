import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Device, DeviceStatus, DeviceType } from '../types';
import { deviceService } from '../services/deviceService';
import { Badge } from '../components/common/Badge';
import { RiskBadge } from '../components/common/RiskBadge';
import { HostnameBadge } from '../components/common/HostnameBadge';
import { MacBadge } from '../components/common/MacBadge';
import { DeviceDrawer } from '../components/network/DeviceDrawer';
import { formatMacAddress, formatRelativeTime } from '../utils/formatters';
import { resolveMacVendor } from '../utils/macVendor';
import {
  Laptop,
  Search,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Ban,
  ShieldAlert,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { toErrorMessage } from '../services/apiClient';
import { ErrorState, TableSkeleton } from '../components/common/StateViews';

export const DevicesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [devices, setDevices] = useState<Device[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'risk' | 'ip' | 'name'>('risk');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDevices = async () => {
    try {
      setDevices(await deviceService.list());
      setError(null);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDevices();
  }, []);

  // The list view omits per-device history, so open the drawer with the full record.
  const openDevice = async (dev: Device) => {
    setSelectedDevice(dev);
    try {
      const full = await deviceService.get(dev.id);
      if (full) setSelectedDevice(full);
    } catch {
      /* keep the summary shown */
    }
  };

  useEffect(() => {
    const initialId = searchParams.get('id');
    if (initialId) {
      deviceService.get(initialId).then((match) => match && setSelectedDevice(match)).catch(() => undefined);
    }
  }, [searchParams]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadDevices();
    setIsRefreshing(false);
    addToast('success', 'Device list refreshed', 'Loaded the latest device inventory.');
  };

  const handleUpdated = async () => {
    await loadDevices();
    if (selectedDevice) {
      const full = await deviceService.get(selectedDevice.id).catch(() => undefined);
      if (full) setSelectedDevice(full);
    }
  };

  // Search & Filter Logic
  const filteredDevices = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return devices
      .filter((d) => {
        if (!d) return false;
        // Guard every field: backend may return null for any of these
        const hostname = (d.hostname ?? '').toLowerCase();
        const ipAddress = (d.ipAddress ?? '');
        const macAddress = (d.macAddress ?? '').toLowerCase();
        const vendor = (d.vendorName || d.vendor || '').toLowerCase();

        const matchesSearch =
          !q ||
          hostname.includes(q) ||
          ipAddress.includes(q) ||
          macAddress.includes(searchQuery.toLowerCase()) ||
          vendor.includes(q);

        const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
        const matchesType = typeFilter === 'ALL' || d.type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        if (sortBy === 'risk') return (b.riskScore ?? 0) - (a.riskScore ?? 0);
        if (sortBy === 'ip') return (a.ipAddress ?? '').localeCompare(b.ipAddress ?? '', undefined, { numeric: true });
        return (a.hostname ?? '').localeCompare(b.hostname ?? '');
      });
  }, [devices, searchQuery, statusFilter, typeFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80 dark:border-slate-800/80 light:border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 dark:text-slate-100 light:text-slate-900">
            Network Devices Directory
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-600 mt-1">
            Active subnet endpoint inventory, ARP bindings, and risk analysis.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800 dark:bg-slate-800 light:bg-slate-200 hover:bg-slate-700 text-slate-200 dark:text-slate-200 light:text-slate-800 text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh ARP Cache</span>
        </button>
      </div>

      {/* Control & Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-900 light:bg-white border border-slate-800 dark:border-slate-800 light:border-slate-200 shadow-xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hostname, IP, MAC, vendor..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200 text-xs text-slate-100 dark:text-slate-100 light:text-slate-900 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 dark:text-slate-200 light:text-slate-800 font-semibold focus:outline-none w-full"
            >
              <option value="ALL" className="bg-slate-900 text-slate-200">All Statuses</option>
              <option value="Trusted" className="bg-slate-900 text-emerald-400">Trusted Only</option>
              <option value="Suspicious" className="bg-slate-900 text-red-400">Suspicious Only</option>
              <option value="Offline" className="bg-slate-900 text-slate-400">Offline</option>
            </select>
          </div>

          {/* Device Type Filter */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200 text-xs">
            <Laptop className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-transparent text-slate-200 dark:text-slate-200 light:text-slate-800 font-semibold focus:outline-none w-full"
            >
              <option value="ALL" className="bg-slate-900 text-slate-200">All Types</option>
              <option value="Gateway" className="bg-slate-900 text-slate-200">Gateway / Router</option>
              <option value="Laptop" className="bg-slate-900 text-slate-200">Laptop</option>
              <option value="Workstation" className="bg-slate-900 text-slate-200">Workstation</option>
              <option value="Mobile" className="bg-slate-900 text-slate-200">Mobile Device</option>
              <option value="IoT" className="bg-slate-900 text-slate-200">Smart IoT</option>
              <option value="Unknown" className="bg-slate-900 text-amber-400">Unknown</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-slate-200 dark:text-slate-200 light:text-slate-800 font-semibold focus:outline-none w-full"
            >
              <option value="risk" className="bg-slate-900 text-slate-200">Highest Risk Score</option>
              <option value="ip" className="bg-slate-900 text-slate-200">IP Address</option>
              <option value="name" className="bg-slate-900 text-slate-200">Hostname</option>
            </select>
          </div>
        </div>
      </div>

      {/* Devices Data Table */}
      <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 light:bg-white border border-slate-800 dark:border-slate-800 light:border-slate-200 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-100 text-slate-400 dark:text-slate-400 light:text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800 dark:border-slate-800 light:border-slate-200">
              <tr>
                <th className="p-4">Device / Hostname</th>
                <th className="p-4">IP Address</th>
                <th className="p-4">MAC Address</th>
                <th className="p-4">Vendor / OUI</th>
                <th className="p-4">Type</th>
                <th className="p-4">Status</th>
                <th className="p-4">Risk Score</th>
                <th className="p-4">Last Seen</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 dark:divide-slate-800/60 light:divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-4">
                    <TableSkeleton rows={5} />
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9} className="p-4">
                    <ErrorState message={error} onRetry={() => void loadDevices()} />
                  </td>
                </tr>
              ) : filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    {devices.length === 0
                      ? 'No devices have been observed yet. Start monitoring to discover devices on the network.'
                      : 'No network devices matched your active filter criteria.'}
                  </td>
                </tr>
              ) : (
                filteredDevices.map((dev) => (
                  <tr
                    key={dev.id}
                    onClick={() => void openDevice(dev)}
                    className="hover:bg-slate-800/40 dark:hover:bg-slate-800/40 light:hover:bg-slate-50 transition-colors cursor-pointer group"
                  >
                    <td className="p-4 font-semibold text-slate-100 dark:text-slate-100 light:text-slate-900">
                      <div className="flex items-center gap-2">
                        <HostnameBadge
                          deviceId={dev.id}
                          hostname={dev.hostname || undefined}
                          ipAddress={dev.ipAddress ?? ''}
                          onResolved={(h) =>
                            setDevices((prev) =>
                              prev.map((x) => (x.id === dev.id ? { ...x, hostname: h } : x))
                            )
                          }
                        />
                        {dev.isGateway && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-mono font-bold shrink-0">
                            GATEWAY
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 font-mono font-semibold text-cyan-400">{dev.ipAddress ?? '—'}</td>
                    <td className="p-4">
                      <MacBadge
                        mac={dev.macAddress}
                        vendor={dev.vendorName || dev.vendor}
                        isRandomized={dev.isRandomizedMac}
                      />
                    </td>
                    <td className="p-4 text-slate-300 dark:text-slate-300 light:text-slate-700">
                      {dev.vendorName || dev.vendor || resolveMacVendor(dev.macAddress)}
                    </td>
                    <td className="p-4 text-slate-300 dark:text-slate-300 light:text-slate-700">{dev.type ?? '—'}</td>
                    <td className="p-4">
                      <Badge status={dev.status} />
                    </td>
                    <td className="p-4">
                      <RiskBadge score={dev.riskScore} size="sm" />
                    </td>
                    <td className="p-4 text-slate-400 font-mono text-[11px]">
                      {dev.lastSeen ? formatRelativeTime(dev.lastSeen) : '—'}
                    </td>
                    <td className="p-4 text-right">
                      <button className="p-1.5 rounded-lg text-slate-400 group-hover:text-cyan-400 group-hover:bg-slate-800 transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Drawer for Details */}
      <DeviceDrawer
        device={selectedDevice}
        isOpen={!!selectedDevice}
        onClose={() => setSelectedDevice(null)}
        onDeviceUpdated={handleUpdated}
      />
    </div>
  );
};
