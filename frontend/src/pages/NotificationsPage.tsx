import React, { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { formatTimestamp, formatRelativeTime } from '../utils/formatters';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Info,
  ShieldCheck,
  ChevronRight,
  Filter,
  Check,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    markAsRead,
    toggleRead,
    deleteNotification,
    markAllAsRead,
    clearAll,
  } = useNotifications();
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleMarkAll = () => {
    markAllAsRead();
    addToast('info', 'Notifications Updated', 'All notifications marked as read.');
  };

  const handleClearAll = () => {
    clearAll();
    addToast('info', 'Notifications Cleared', 'Notification history cleared.');
  };

  const filtered = notifications.filter((n) => {
    if (categoryFilter === 'ALL') return true;
    return n.category === categoryFilter;
  });

  const getIcon = (category: string) => {
    switch (category) {
      case 'Critical':
        return <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />;
      case 'Warning':
        return <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />;
      case 'Information':
        return <Info className="w-5 h-5 text-cyan-400 shrink-0" />;
      case 'System':
      default:
        return <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-100 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-cyan-400" />
            <span>Notification Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Real-time security alerts, ARP discrepancy notifications, and network events.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleMarkAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/60 text-slate-200 text-xs font-semibold font-mono transition-colors shadow-sm"
          >
            <CheckCheck className="w-4 h-4 text-cyan-400" />
            <span>Mark All Read</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleClearAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-semibold font-mono transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear History</span>
          </motion.button>
        </div>
      </div>

      {/* Category Tabs with Animated Pill */}
      <div className="flex items-center gap-2 border-b border-slate-800/80 overflow-x-auto pb-3 text-xs font-semibold font-mono">
        {(['ALL', 'Critical', 'Warning', 'Information', 'System'] as const).map((cat) => {
          const isActive = categoryFilter === cat;
          return (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`relative px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
                isActive ? 'text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeCategoryTab"
                  className="absolute inset-0 bg-cyan-500/15 border border-cyan-500/30 rounded-xl shadow-lg shadow-cyan-950/40"
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {cat === 'ALL' ? 'All Alerts' : cat}
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800/80 text-slate-400">
                  {cat === 'ALL' ? notifications.length : notifications.filter((n) => n.category === cat).length}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="space-y-3 min-h-[300px]">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80 text-slate-400 font-mono text-xs"
            >
              No notification alerts found in this category.
            </motion.div>
          ) : (
            filtered.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 15, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: -60, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                whileHover={{ scale: 1.005, y: -1 }}
                className={`group p-4 rounded-2xl border text-xs cursor-pointer flex items-start justify-between gap-4 transition-colors ${
                  item.read
                    ? 'bg-slate-900/40 border-slate-800/60 text-slate-300 opacity-85 hover:bg-slate-900/70'
                    : 'bg-[#090e1a] border-cyan-500/40 text-slate-100 shadow-xl shadow-cyan-950/20 hover:border-cyan-500/60'
                }`}
                onClick={() => {
                  markAsRead(item.id);
                  if (item.relatedAlertId) navigate(`/alerts/${item.relatedAlertId}`);
                  else if (item.relatedDeviceId) navigate(`/devices?id=${item.relatedDeviceId}`);
                }}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="mt-0.5 p-2 rounded-xl bg-slate-950/80 border border-slate-800 shrink-0">
                    {getIcon(item.category)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-display ${item.read ? 'font-semibold text-slate-200' : 'font-bold text-slate-100'}`}>
                        {item.title}
                      </span>
                      {!item.read && (
                        <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-[9px] font-mono font-bold uppercase">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 mt-1 leading-relaxed text-xs">
                      {item.message}
                    </p>
                    <div className="text-[10px] text-slate-500 font-mono mt-2 flex items-center gap-2">
                      <span>{formatTimestamp(item.timestamp)}</span>
                      <span>•</span>
                      <span className="text-cyan-400/80">{formatRelativeTime(item.timestamp)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-center">
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleRead(item.id);
                    }}
                    className={`p-2 rounded-xl border transition-colors ${
                      item.read
                        ? 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/40'
                        : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
                    }`}
                    title={item.read ? 'Mark as unread' : 'Mark as read'}
                  >
                    <Check className="w-4 h-4" />
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(item.id);
                    }}
                    className="p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/40 transition-colors"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>

                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
