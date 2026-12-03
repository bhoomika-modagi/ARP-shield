import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ConfirmModal } from '../common/ConfirmModal';
import { User, Settings, Shield, LogOut, Sun, Moon, Monitor, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ROLE_LABEL } from '../../utils/permissions';

export const ProfileMenu: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navigateToTab = (tab: string) => {
    navigate(`/settings?tab=${tab}`);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-800/60 dark:hover:bg-slate-800/60 light:hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-800"
      >
        <div className="relative">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-600 via-cyan-500 to-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-md font-mono">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-slate-900"></span>
          </span>
        </div>
        <div className="hidden md:block text-left">
          <div className="text-xs font-semibold text-slate-200 dark:text-slate-200 light:text-slate-900 leading-none flex items-center gap-1">
            {user?.name}
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-400 light:text-slate-600 mt-0.5 truncate max-w-[110px]">
            {user?.role}
          </div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-900 dark:bg-slate-900 light:bg-white border border-slate-800 dark:border-slate-800 light:border-slate-200 shadow-2xl p-2 z-50 text-xs text-slate-200 dark:text-slate-200 light:text-slate-800"
          >
            {/* Header User Card */}
            <div
              onClick={() => navigateToTab('account')}
              className="p-3 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800/80 hover:border-cyan-500/50 cursor-pointer transition-colors group mb-1.5"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-cyan-500 to-blue-600 text-slate-950 font-black text-sm flex items-center justify-center shadow-lg font-mono shrink-0">
                  {user?.name?.[0]?.toUpperCase() || 'B'}
                </div>
                <div className="overflow-hidden">
                  <div className="font-bold text-slate-100 group-hover:text-cyan-400 transition-colors flex items-center gap-1 truncate">
                    {user?.name}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono truncate">
                    {user?.email}
                  </div>
                  <div className="text-[10px] text-cyan-400/80 font-medium mt-0.5">
                    {user ? ROLE_LABEL[user.role] : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="py-1 space-y-0.5 border-b border-slate-800 dark:border-slate-800 light:border-slate-200">
              <button
                onClick={() => navigateToTab('account')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800/80 text-left"
              >
                <User className="w-4 h-4 text-cyan-400" />
                <span>Account & password</span>
              </button>
              <button
                onClick={() => navigateToTab('detection')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800/80 text-left"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Detection settings</span>
              </button>
              <button
                onClick={() => navigateToTab('notifications')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800/80 text-left"
              >
                <Shield className="w-4 h-4 text-amber-400" />
                <span>Notifications</span>
              </button>
            </div>

            {/* Theme Selector */}
            <div className="py-2 px-3 border-b border-slate-800 dark:border-slate-800 light:border-slate-200">
              <div className="text-[10px] uppercase font-semibold text-slate-400 mb-1.5">Appearance</div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950 dark:bg-slate-950 light:bg-slate-100 border border-slate-800 dark:border-slate-800 light:border-slate-200">
                <button
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-1 py-1 rounded-lg transition-colors ${
                    theme === 'dark' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Moon className="w-3 h-3" />
                  Dark
                </button>
                <button
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-1 py-1 rounded-lg transition-colors ${
                    theme === 'light' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  Light
                </button>
                <button
                  onClick={() => setTheme('system')}
                  className={`flex items-center justify-center gap-1 py-1 rounded-lg transition-colors ${
                    theme === 'system' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  Auto
                </button>
              </div>
            </div>

            {/* Logout */}
            <div className="pt-1.5">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors font-medium"
              >
                <LogOut className="w-4 h-4" />
                Sign Out of ARP Shield
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        title="Sign Out of ARP Shield?"
        description="Are you sure you want to end your active security monitoring session? Your network settings will remain saved."
        confirmLabel="Sign Out"
        cancelLabel="Stay Logged In"
        isDangerous={true}
      />
    </div>
  );
};
