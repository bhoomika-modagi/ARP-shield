import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Info,
  ShieldCheck,
  ArrowRight,
  X,
  Check,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    toggleRead,
    deleteNotification,
    markAllAsRead,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<'ALL' | 'UNREAD' | 'CRITICAL'>('ALL');
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'UNREAD') return !n.read;
    if (activeTab === 'CRITICAL') return n.category === 'Critical';
    return true;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Critical':
        return <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />;
      case 'Warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'Information':
        return <Info className="w-4 h-4 text-cyan-400 shrink-0" />;
      default:
        return <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dropdownRef}
          initial={{ opacity: 0, y: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-[#080d18]/95 border border-slate-800/90 shadow-2xl backdrop-blur-2xl z-50 overflow-hidden text-slate-100 flex flex-col max-h-[520px]"
        >
          {/* Header */}
          <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-display text-slate-100">
                  Security Alerts
                </h3>
                <p className="text-[10px] text-slate-400 font-mono">
                  {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => markAllAsRead()}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3 h-3 text-cyan-400" />
                  <span className="hidden sm:inline">Mark read</span>
                </motion.button>
              )}
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Smooth Sliding Filter Tabs */}
          <div className="p-2 bg-slate-950/60 border-b border-slate-800/60 flex items-center gap-1 text-[11px] font-semibold font-mono">
            {(['ALL', 'UNREAD', 'CRITICAL'] as const).map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`relative flex-1 py-1 px-2 rounded-lg text-center transition-colors ${
                    isActive ? 'text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="dropdownTabPill"
                      className="absolute inset-0 bg-cyan-500/15 border border-cyan-500/30 rounded-lg shadow-sm"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">
                    {tab === 'ALL' ? 'All' : tab === 'UNREAD' ? `Unread (${unreadCount})` : 'Critical'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* List Area */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar min-h-[180px]">
            <AnimatePresence mode="popLayout">
              {filteredNotifications.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="p-8 text-center text-slate-500 text-xs font-mono"
                >
                  No notifications in this view.
                </motion.div>
              ) : (
                filteredNotifications.map((notif) => (
                  <motion.div
                    key={notif.id}
                    layout
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 30, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                    onClick={() => {
                      markAsRead(notif.id);
                      if (notif.relatedAlertId) {
                        navigate(`/alerts/${notif.relatedAlertId}`);
                        onClose();
                      } else if (notif.relatedDeviceId) {
                        navigate(`/devices?id=${notif.relatedDeviceId}`);
                        onClose();
                      }
                    }}
                    className={`group p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-start justify-between gap-2.5 ${
                      notif.read
                        ? 'bg-slate-900/30 border-slate-800/50 text-slate-400 hover:bg-slate-900/60'
                        : 'bg-slate-900/80 border-cyan-500/30 text-slate-100 shadow-md hover:border-cyan-500/50 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="mt-0.5">{getCategoryIcon(notif.category)}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 leading-snug">
                          <span className={`font-semibold truncate ${notif.read ? 'text-slate-300' : 'text-slate-100 font-bold'}`}>
                            {notif.title}
                          </span>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 animate-pulse" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                          {notif.message}
                        </p>
                        <span className="text-[9px] font-mono text-slate-500 mt-1 block">
                          {formatRelativeTime(notif.timestamp)}
                        </span>
                      </div>
                    </div>

                    {/* Quick Item Controls */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRead(notif.id);
                        }}
                        className={`p-1 rounded-md transition-colors ${
                          notif.read ? 'text-slate-500 hover:text-cyan-400 hover:bg-slate-800' : 'text-cyan-400 hover:bg-cyan-500/20'
                        }`}
                        title={notif.read ? 'Mark as unread' : 'Mark as read'}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notif.id);
                        }}
                        className="p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-slate-800/80 bg-slate-950/80 text-center">
            <button
              onClick={() => {
                navigate('/notifications');
                onClose();
              }}
              className="w-full py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono font-semibold text-cyan-400 flex items-center justify-center gap-1.5 transition-colors group"
            >
              <span>View Notification Center</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
