import React from 'react';
import { Device } from '../../types';
import { Drawer } from '../common/Drawer';
import { Badge } from '../common/Badge';
import { RiskBadge } from '../common/RiskBadge';
import { MacBadge } from '../common/MacBadge';
import { formatTimestamp } from '../../utils/formatters';
import { resolveMacVendor } from '../../utils/macVendor';
import {
  Laptop,
  Network,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Cpu,
  Globe,
  Radio,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { deviceService } from '../../services/deviceService';
import { toErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../utils/permissions';

interface DeviceDrawerProps {
  device: Device | null;
  isOpen: boolean;
  onClose: () => void;
  onDeviceUpdated?: () => void;
}

export const DeviceDrawer: React.FC<DeviceDrawerProps> = ({
  device,
  isOpen,
  onClose,
  onDeviceUpdated,
}) => {
  const { addToast } = useToast();
  const { user } = useAuth();
  const canModify = can(user?.role, 'alerts:modify');

  if (!device) return null;

  const change = async (trust: 'TRUSTED' | 'BLOCKED') => {
    try {
      await deviceService.setTrust(device.id, trust);
      if (trust === 'BLOCKED') {
        addToast('warning', 'Marked as Blocked', `${device.hostname} (${device.ipAddress}) is recorded as blocked. No network action was taken.`);
      } else {
        addToast('success', 'Marked as Trusted', `${device.macAddress} is now the accepted MAC for ${device.ipAddress}.`);
      }
      onDeviceUpdated?.();
    } catch (e) {
      addToast('error', 'Could not update device', toErrorMessage(e));
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={device.hostname}
      subtitle={`IP: ${device.ipAddress} • MAC: ${device.macAddress}`}
      width="lg"
    >
      <div className="space-y-6">
        {/* Quick Header Status & Actions */}
        <div className="p-4 rounded-2xl bg-slate-950 dark:bg-slate-950 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Badge status={device.status} />
            <RiskBadge score={device.riskScore} />
          </div>

          {canModify ? (
            <div className="flex items-center gap-2">
              {device.status !== 'Trusted' && device.status !== 'Offline' && (
                <button
                  onClick={() => change('TRUSTED')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-semibold text-xs transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Mark as Trusted
                </button>
              )}
              {device.status !== 'Blocked' && (
                <button
                  onClick={() => change('BLOCKED')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-semibold text-xs transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Mark as Blocked (record only)
                </button>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-slate-500">Read-only for your role.</span>
          )}
        </div>

        {/* Technical Attributes Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              IP Address
            </div>
            <div className="font-mono font-semibold text-slate-100">{device.ipAddress}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Network className="w-3.5 h-3.5 text-cyan-400" />
              MAC Address
            </div>
            <div className="mt-1">
              <MacBadge
                mac={device.macAddress}
                vendor={device.vendorName || device.vendor}
                isRandomized={device.isRandomizedMac}
                showVendor={false}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              Vendor / OUI
            </div>
            <div className="font-semibold text-slate-100">
              {device.vendorName || device.vendor || resolveMacVendor(device.macAddress)}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Laptop className="w-3.5 h-3.5 text-cyan-400" />
              Device Type
            </div>
            <div className="font-semibold text-slate-100">{device.type}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Radio className="w-3.5 h-3.5 text-cyan-400" />
              Network Segment
            </div>
            <div className="font-mono text-slate-200">{device.networkSegment}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="text-slate-400 flex items-center gap-1.5 mb-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Last Active
            </div>
            <div className="text-slate-200">{formatTimestamp(device.lastSeen)}</div>
          </div>
        </div>

        {/* Notes / Security Observations */}
        {device.notes && (
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
            <div className="font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              Security Observations
            </div>
            <p className="text-slate-400 leading-relaxed">{device.notes}</p>
          </div>
        )}

        {/* IP - MAC Binding History Timeline */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            IP - MAC Binding Timeline History
          </h4>

          {device.arpHistory && device.arpHistory.length > 0 ? (
            <div className="relative pl-4 space-y-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
              {device.arpHistory.map((hist) => (
                <div key={hist.id} className="relative text-xs">
                  <div
                    className={`absolute -left-[21px] top-1 w-3.5 h-3.5 rounded-full border-2 ${
                      hist.status === 'VERIFIED'
                        ? 'bg-emerald-500 border-slate-900'
                        : 'bg-red-500 border-slate-900 animate-pulse'
                    }`}
                  />
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1">
                    <div className="flex items-center justify-between font-mono font-semibold">
                      <span className="text-slate-200">
                        {hist.ipAddress} &rarr; {hist.macAddress}
                      </span>
                      {hist.status === 'VERIFIED' ? (
                        <span className="text-emerald-400 text-[10px] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="text-red-400 text-[10px] flex items-center gap-1 font-bold">
                          <AlertTriangle className="w-3 h-3" /> Suspicious Mapping Change
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/60">
                      <span>{formatTimestamp(hist.timestamp)}</span>
                      {hist.sourceInterface && <span>Interface: {hist.sourceInterface}</span>}
                    </div>
                    {hist.notes && <div className="text-[11px] text-amber-400/90 pt-1 font-sans">{hist.notes}</div>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center rounded-xl bg-slate-950/60 border border-slate-800 text-slate-500 text-xs">
              No previous ARP mapping changes recorded for this host.
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
};
