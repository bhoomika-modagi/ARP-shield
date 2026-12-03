import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { MonitoringStatus } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { useNotifications } from './NotificationContext';
import { monitoringService } from '../services/monitoringService';
import { notificationService } from '../services/notificationService';
import { websocketService, WsState } from '../services/websocketService';
import { toErrorMessage } from '../services/apiClient';
import { env } from '../config/env';
import { can } from '../utils/permissions';
import { browserNotify } from '../utils/browserNotify';

interface RealtimeContextType {
  wsState: WsState;
  monitoring: MonitoringStatus;
  liveAlertCount: number;
  /** interfaceName is optional: the server's configured interface is used when omitted. */
  startMonitoring: (interfaceName?: string) => Promise<void>;
  stopMonitoring: () => Promise<void>;
}

const initialMonitoring: MonitoringStatus = {
  state: 'STOPPED',
  interfaceName: 'eth0',
  packetsProcessed: 0,
  arpPackets: 0,
  eventsDetected: 0,
  isDemo: env.useMockData,
};

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { refreshNotifications } = useNotifications();
  const [wsState, setWsState] = useState<WsState>('CONNECTING');
  const [monitoring, setMonitoring] = useState<MonitoringStatus>(initialMonitoring);
  const [liveAlertCount, setLiveAlertCount] = useState(0);

  // WebSocket lifecycle (only while logged in)
  useEffect(() => {
    if (!isAuthenticated) return;
    const offState = websocketService.onState(setWsState);
    const offMsg = websocketService.onMessage((msg) => {
      if (msg.type === 'SECURITY_ALERT') {
        const demo = msg.isDemo ? ' [DEMO EVENT]' : '';
        const sev = msg.severity ?? 'LOW';
        addToast(
          sev === 'CRITICAL' || sev === 'HIGH' ? 'error' : 'warning',
          `${sev} alert${demo}`,
          `${msg.alertType ?? 'Alert'} from ${msg.sourceIp ?? 'unknown IP'} (risk ${msg.riskScore ?? '-'})`,
        );
        if (sev === 'CRITICAL' || sev === 'HIGH') {
          browserNotify.show(`${sev} alert${demo}`, `${msg.alertType ?? 'Alert'} from ${msg.sourceIp ?? 'unknown IP'}`);
        }
        // Real mode: the backend already stored a notification for each admin/analyst, so just reload.
        // Mock mode: there is no backend, so the demo creates its own local notification.
        notificationService.addMock({
          id: `notif_${Date.now()}`,
          title: `${sev}: ${msg.alertType ?? 'Alert'}${demo}`,
          message: `Observed on ${msg.sourceIp ?? 'unknown IP'} / ${msg.sourceMac ?? 'unknown MAC'}. Potential indicator, please verify.`,
          category: sev === 'CRITICAL' ? 'Critical' : 'Warning',
          timestamp: msg.timestamp,
          read: false,
          relatedAlertId: msg.alertId,
        });
        void refreshNotifications();
        if (env.useMockData) monitoringService.bumpEventsMock();
        setLiveAlertCount((c) => c + 1);
      }
      if (msg.type === 'MONITORING_STATUS') {
        monitoringService.status().then(setMonitoring).catch(() => undefined);
      }
    });
    websocketService.connect();
    return () => {
      offState();
      offMsg();
      websocketService.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Monitoring status polling / simulated counters
  useEffect(() => {
    if (!isAuthenticated) return;
    monitoringService.status().then(setMonitoring).catch(() => undefined);
    const timer = setInterval(
      () => {
        if (env.useMockData) setMonitoring(monitoringService.tickMock());
        else monitoringService.status().then(setMonitoring).catch(() => undefined);
      },
      env.useMockData ? 2000 : 5000,
    );
    return () => clearInterval(timer);
  }, [isAuthenticated]);

  // Demo events only run while a DEMO monitoring session is active
  useEffect(() => {
    if (monitoring.state === 'ACTIVE' && env.useMockData) websocketService.startDemoEvents();
    else websocketService.stopDemoEvents();
  }, [monitoring.state]);

  const startMonitoring = useCallback(async (interfaceName?: string) => {
    if (!can(user?.role, 'monitoring:control')) {
      addToast('error', 'Not permitted', 'Your role cannot start monitoring.');
      return;
    }
    try {
      setMonitoring(await monitoringService.start(user!.email, interfaceName));
      addToast('success', 'Monitoring started', env.useMockData ? 'DEMO session: no real packets are captured.' : 'Capturing ARP metadata.');
    } catch (e) {
      addToast('error', 'Could not start monitoring', toErrorMessage(e));
    }
  }, [user, addToast]);

  const stopMonitoring = useCallback(async () => {
    if (!can(user?.role, 'monitoring:control')) {
      addToast('error', 'Not permitted', 'Your role cannot stop monitoring.');
      return;
    }
    try {
      setMonitoring(await monitoringService.stop(user!.email));
      addToast('info', 'Monitoring stopped');
    } catch (e) {
      addToast('error', 'Could not stop monitoring', toErrorMessage(e));
    }
  }, [user, addToast]);

  return (
    <RealtimeContext.Provider value={{ wsState, monitoring, liveAlertCount, startMonitoring, stopMonitoring }}>
      {children}
    </RealtimeContext.Provider>
  );
};

const defaultRealtime: RealtimeContextType = {
  wsState: 'UNAVAILABLE',
  monitoring: initialMonitoring,
  liveAlertCount: 0,
  startMonitoring: async () => {},
  stopMonitoring: async () => {},
};

export const useRealtime = () => {
  const ctx = useContext(RealtimeContext);
  return ctx ?? defaultRealtime;
};
