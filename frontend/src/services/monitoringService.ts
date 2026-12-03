import { InterfaceInfo, MonitoringStatus } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { auditService } from './auditService';
import { websocketService } from './websocketService';

const KEY = 'arpshield_monitoring';

const STOPPED: MonitoringStatus = {
  state: 'STOPPED',
  interfaceName: 'eth0',
  packetsProcessed: 0,
  arpPackets: 0,
  eventsDetected: 0,
  isDemo: env.useMockData,
  demoAvailable: env.useMockData,
};

function loadMock(): MonitoringStatus {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return STOPPED;
}

export const monitoringService = {
  async status(): Promise<MonitoringStatus> {
    if (env.useMockData) return loadMock();
    return unwrap<MonitoringStatus>(apiClient.get('/monitoring/status'));
  },

  /** Host interfaces and their authorization flag. Real mode: 503 CAPTURE_UNAVAILABLE when libpcap/Npcap is missing. */
  async interfaces(): Promise<InterfaceInfo[]> {
    if (env.useMockData) return [{ name: 'demo0', description: 'Simulated interface (demo mode)', ipv4Addresses: [], authorized: true }];
    return unwrap<InterfaceInfo[]>(apiClient.get('/monitoring/interfaces'));
  },

  /** Admin only on the server. Only authorized interfaces can be monitored. */
  async authorizeInterface(name: string, authorized: boolean): Promise<void> {
    if (env.useMockData) return;
    await apiClient.put('/monitoring/interfaces/authorization', { name, authorized });
  },

  /**
   * Without an interface name the server uses its configured MONITORING_INTERFACE, so the UI never overrides
   * the server with a guessed name such as "eth0".
   */
  async start(actor: string, interfaceName?: string): Promise<MonitoringStatus> {
    if (!env.useMockData) return unwrap<MonitoringStatus>(apiClient.post('/monitoring/start', interfaceName ? { interfaceName } : {}));
    interfaceName = interfaceName ?? 'demo0';
    const next: MonitoringStatus = {
      ...STOPPED,
      state: 'ACTIVE',
      interfaceName,
      startedAt: new Date().toISOString(),
      isDemo: true,
    };
    localStorage.setItem(KEY, JSON.stringify(next));
    auditService.recordMock(actor, 'MONITORING_STARTED', `Interface ${interfaceName}`, 'DEMO monitoring session');
    return next;
  },

  async stop(actor: string): Promise<MonitoringStatus> {
    if (!env.useMockData) return unwrap<MonitoringStatus>(apiClient.post('/monitoring/stop'));
    const next: MonitoringStatus = { ...loadMock(), state: 'STOPPED' };
    localStorage.setItem(KEY, JSON.stringify(next));
    auditService.recordMock(actor, 'MONITORING_STOPPED', `Interface ${next.interfaceName}`, 'DEMO monitoring session');
    return next;
  },

  /**
   * Triggers ONE synthetic alert that is labelled DEMO EVENT everywhere. Real mode asks the server (which only
   * allows it when demo mode is enabled) and the alert then arrives over the WebSocket like any other.
   */
  async demoEvent(): Promise<void> {
    if (env.useMockData) {
      websocketService.emitDemoAlert();
      return;
    }
    await apiClient.post('/monitoring/demo-event');
  },

  /** Mock mode: count a simulated detection. */
  bumpEventsMock() {
    const cur = loadMock();
    localStorage.setItem(KEY, JSON.stringify({ ...cur, eventsDetected: cur.eventsDetected + 1 }));
  },

  /** Mock mode: advance simulated counters. Never used against the real backend. */
  tickMock(): MonitoringStatus {
    const cur = loadMock();
    if (cur.state !== 'ACTIVE') return cur;
    const packets = Math.floor(20 + Math.random() * 60);
    const next: MonitoringStatus = {
      ...cur,
      packetsProcessed: cur.packetsProcessed + packets,
      arpPackets: cur.arpPackets + Math.floor(packets * 0.15),
      lastPacketAt: new Date().toISOString(),
    };
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  },
};
