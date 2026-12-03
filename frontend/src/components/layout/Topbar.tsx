import React, { useState } from 'react';
import { Search, Bell, HelpCircle, Network, ShieldCheck, Menu, Command, Settings } from 'lucide-react';
import { ProfileMenu } from './ProfileMenu';
import { useRealtime } from '../../context/RealtimeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../common/Modal';
import { NotificationDropdown } from '../common/NotificationDropdown';

interface TopbarProps {
  onOpenMobileSidebar: () => void;
  onOpenCommandPalette: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileSidebar, onOpenCommandPalette }) => {
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const { monitoring } = useRealtime();
  const active = monitoring.state === 'ACTIVE';
  return (
    <header className="h-14 border-b border-slate-800/80 bg-[#05080f]/90 backdrop-blur-xl sticky top-0 z-30 px-4 flex items-center justify-between text-slate-100 shadow-lg shadow-black/40">
      {/* Left Area: Mobile Menu + Search Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Center/Left Search Box */}
        <button
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-slate-400 hover:text-slate-200 transition-colors text-xs font-mono"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">Search devices, IPs, MACs, alerts...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] font-mono font-semibold text-slate-400 border border-slate-700/50">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Area: Network Picker + Live Badge + Notifications + Profile */}
      <div className="flex items-center gap-2.5 ml-3">
        {/* Monitoring status: reflects the real capture state */}
        <div
          role="status"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono font-bold ${
            active ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-slate-800/60 border-slate-700 text-slate-400'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {active && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${active ? 'bg-emerald-500' : 'bg-slate-500'}`}></span>
          </span>
          <span>{active ? `MONITORING: ${monitoring.interfaceName}` : 'MONITORING STOPPED'}</span>
        </div>

        {/* Settings Shortcut Button */}
        <button
          onClick={() => navigate('/settings')}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className={`relative p-1.5 rounded-lg transition-colors ${
              showNotifDropdown
                ? 'text-cyan-400 bg-slate-800'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
            }`}
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            )}
          </button>

          <NotificationDropdown
            isOpen={showNotifDropdown}
            onClose={() => setShowNotifDropdown(false)}
          />
        </div>

        {/* Profile Menu */}
        <ProfileMenu />
      </div>

      {/* Help Modal */}
      <Modal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        title="ARP Shield Help & System Architecture"
        subtitle="Defensive ARP Monitoring Guide"
      >
        <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-cyan-300">Passive ARP Monitoring</div>
              <p className="mt-0.5">
                ARP Shield passively observes ARP metadata on an authorized network interface and raises alerts for suspicious
                IP-MAC mapping changes, gateway MAC changes and unusual ARP frequency. Alerts are potential indicators for
                an analyst to verify. ARP Shield never sends or modifies network traffic.
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </header>
  );
};

