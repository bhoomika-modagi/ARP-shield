import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Network,
  Laptop,
  ShieldAlert,
  FileText,
  Activity,
  BarChart3,
  FileCheck2,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Radio,
  UserCheck,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Shield } from 'lucide-react';
import { can, ROLE_LABEL } from '../../utils/permissions';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const location = useLocation();

  const navItems = [
    { title: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, visible: true },
    { title: 'Devices', path: '/devices', icon: Laptop, visible: true },
    { title: 'Security Alerts', path: '/alerts', icon: ShieldAlert, visible: true },
    { title: 'ARP Events', path: '/events', icon: FileText, visible: true },
    { title: 'Network View', path: '/network', icon: Network, visible: true },
    { title: 'Analytics', path: '/analytics', icon: BarChart3, visible: true },
    { title: 'Reports', path: '/reports', icon: FileCheck2, visible: can(user?.role, 'reports:view') },
    { title: 'Audit Logs', path: '/audit-logs', icon: ScrollText, visible: can(user?.role, 'audit:view') },
    { title: 'Settings', path: '/settings', icon: Settings, visible: true },
    { title: 'Administration', path: '/admin/users', icon: ShieldCheck, visible: can(user?.role, 'users:manage') },
  ].filter((i) => i.visible);

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-3 select-none bg-[#05080f]/95 backdrop-blur-xl text-slate-100 border-r border-slate-800/80 shadow-2xl">
      {/* Top Header */}
      <div>
        {/* Brand Logo Header */}
        <div className="flex items-center justify-between px-2 py-2 mb-3 border-b border-slate-800/80 pb-3">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-md">
              <Shield className="w-4 h-4 fill-cyan-400/20" />
            </div>
            {!collapsed && (
              <div>
                <div className="font-extrabold text-sm tracking-tight text-slate-100 leading-none">
                  ARP <span className="text-cyan-400">Shield</span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
                  MONITORING PLATFORM
                </div>
              </div>
            )}
          </NavLink>

          {/* Close button on mobile */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                title={collapsed ? item.title : undefined}
                className={`relative flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-xs transition-all ${
                  isActive
                    ? 'bg-slate-800/80 text-cyan-400 font-semibold border-l-2 border-cyan-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />

                {!collapsed && <span className="truncate">{item.title}</span>}

                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute left-0 w-0.5 h-full bg-cyan-400 rounded-r"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer Section */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        {/* System Status Pill */}
        {!collapsed && (
          <div className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-slate-300 font-medium">System Operational</span>
            </div>
          </div>
        )}

        {/* User Profile Pill */}
        {!collapsed && (
          <div className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold text-xs flex items-center justify-center shrink-0 border border-cyan-500/30">
              {(user?.name || '?').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-200 truncate">
                {user?.name}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {user ? ROLE_LABEL[user.role] : ''}
              </div>
            </div>
          </div>
        )}

        {/* Desktop Collapse Button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex w-full items-center justify-between px-3 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors text-xs font-medium"
        >
          <span>Collapse</span>
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:block border-r border-slate-800/80 bg-[#090d14] transition-all duration-300 sticky top-0 h-screen z-40 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-64 bg-[#090d14] border-r border-slate-800 shadow-2xl z-10"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

