import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  LayoutDashboard,
  Network,
  Laptop,
  ShieldAlert,
  FileText,
  Activity,
  BarChart3,
  Bell,
  Settings as SettingsIcon,
  Moon,
  Sun,
  X,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { Device, SecurityAlert } from '../../types';
import { deviceService } from '../../services/deviceService';
import { alertService } from '../../services/alertService';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  // Searchable data comes from the same services as the pages (real backend or demo data), loaded when opened.
  const [devices, setDevices] = useState<Device[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    deviceService.list().then(setDevices).catch(() => setDevices([]));
    alertService.list().then(setAlerts).catch(() => setAlerts([]));
  }, [isOpen]);
  const navigate = useNavigate();
  const { toggleTheme, effectiveTheme } = useTheme();

  // Pages
  const pages = [
    { title: 'Security Command Center', path: '/dashboard', icon: LayoutDashboard, type: 'Page' },
    { title: 'Network Overview', path: '/network/overview', icon: Network, type: 'Page' },
    { title: 'Network Devices', path: '/devices', icon: Laptop, type: 'Page' },
    { title: 'Security Alerts', path: '/alerts', icon: ShieldAlert, type: 'Page' },
    { title: 'Security Audit Logs', path: '/events', icon: FileText, type: 'Page' },
    { title: 'Network View (Topology)', path: '/network', icon: Activity, type: 'Page' },
    { title: 'Security Intelligence Analytics', path: '/analytics', icon: BarChart3, type: 'Page' },
    { title: 'Security Reports', path: '/reports', icon: Shield, type: 'Page' },
    { title: 'Notifications Center', path: '/notifications', icon: Bell, type: 'Page' },
    { title: 'System Settings', path: '/settings', icon: SettingsIcon, type: 'Page' },
  ];

  // Matching devices
  const matchingDevices = devices
    .filter(
      (d) =>
        d.hostname.toLowerCase().includes(query.toLowerCase()) ||
        d.ipAddress.includes(query) ||
        d.macAddress.toLowerCase().includes(query.toLowerCase())
    )
    .map((d) => ({
      title: `${d.hostname} (${d.ipAddress})`,
      subtitle: `MAC: ${d.macAddress} • ${d.vendor}`,
      path: `/devices?id=${d.id}`,
      icon: Laptop,
      type: 'Device',
    }));

  // Matching alerts
  const matchingThreats = alerts
    .filter(
      (a) =>
        a.title.toLowerCase().includes(query.toLowerCase()) ||
        a.sourceIp.includes(query) ||
        a.observedMac.toLowerCase().includes(query.toLowerCase())
    )
    .map((a) => ({
      title: a.title,
      subtitle: `Source: ${a.sourceIp} • Severity: ${a.severity}`,
      path: `/alerts/${a.id}`,
      icon: ShieldAlert,
      type: 'Alert',
    }));

  const results = query.trim()
    ? [...matchingDevices, ...matchingThreats, ...pages.filter((p) => p.title.toLowerCase().includes(query.toLowerCase()))]
    : pages;

  const handleSelect = (path?: string, action?: () => void) => {
    if (action) {
      action();
    } else if (path) {
      navigate(path);
    }
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          setQuery('');
          setSelectedIndex(0);
        }
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      } else if (isOpen) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (results[selectedIndex]) {
            handleSelect(results[selectedIndex].path);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, results, selectedIndex]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[80] flex items-start justify-center pt-20 px-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Palette Box */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          className="relative w-full max-w-xl rounded-2xl bg-slate-900 dark:bg-slate-900 light:bg-white text-slate-100 dark:text-slate-100 light:text-slate-900 border border-slate-800 dark:border-slate-800 light:border-slate-200 shadow-2xl overflow-hidden z-10"
        >
          {/* Input Header */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800 dark:border-slate-800 light:border-slate-200">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Type a command, page, IP, or MAC address..."
              className="w-full bg-transparent text-sm focus:outline-none text-slate-100 dark:text-slate-100 light:text-slate-900 placeholder:text-slate-500"
              autoFocus
            />
            {query && (
              <button onClick={() => setQuery('')} className="p-1 text-slate-400 hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 dark:bg-slate-800 light:bg-slate-100 text-slate-400 border border-slate-700 dark:border-slate-700 light:border-slate-300">
              ESC
            </kbd>
          </div>

          {/* Quick Actions */}
          {!query && (
            <div className="p-2 border-b border-slate-800/80 dark:border-slate-800/80 light:border-slate-200 flex items-center justify-between text-xs text-slate-400 px-3">
              <span>Quick Actions</span>
              <button
                onClick={() => {
                  toggleTheme();
                  onClose();
                }}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 dark:bg-slate-800 light:bg-slate-100 hover:text-cyan-400 transition-colors"
              >
                {effectiveTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                Switch to {effectiveTheme === 'dark' ? 'Light' : 'Dark'} Mode
              </button>
            </div>
          )}

          {/* Results List */}
          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            {results.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No matching pages, devices, alerts, or IP addresses found for "{query}".
              </div>
            ) : (
              results.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={`${item.type}_${idx}`}
                    onClick={() => handleSelect(item.path)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all text-sm ${
                      isSelected
                        ? 'bg-cyan-500/15 text-cyan-300 dark:text-cyan-300 light:text-cyan-700 border border-cyan-500/30'
                        : 'text-slate-300 dark:text-slate-300 light:text-slate-700 hover:bg-slate-800/60 dark:hover:bg-slate-800/60 light:hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 shrink-0">
                        <Icon className="w-4 h-4 text-slate-300 dark:text-slate-300 light:text-slate-700" />
                      </div>
                      <div>
                        <div className="font-medium leading-tight">{item.title}</div>
                        {'subtitle' in item && item.subtitle && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 light:text-slate-500 mt-0.5">
                            {item.subtitle as string}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] rounded uppercase font-semibold bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-400">
                        {item.type}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-50" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
