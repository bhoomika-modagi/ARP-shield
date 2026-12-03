import { ArpEvent } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { deviceService } from './deviceService';

export interface ArpEventQuery {
  q?: string;
  operation?: 'REQUEST' | 'REPLY';
  limit?: number;
}

export interface ArpEventPage {
  items: ArpEvent[];
  total: number;
}

export const arpEventService = {
  async list(query: ArpEventQuery = {}): Promise<ArpEventPage> {
    if (!env.useMockData) {
      try {
        const res = await apiClient.get('/arp-events', { params: { limit: 200, ...query } });
        // Handle various API response formats: { data: [...] }, or [...] directly, or null / empty
        const rawList = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
          ? res.data
          : null;

        if (rawList !== null) {
          const items: ArpEvent[] = rawList.map((raw: any) => ({
            id: String(raw?.id ?? Math.random()),
            timestamp: raw?.timestamp || raw?.eventTime || new Date().toISOString(),
            sourceIp: raw?.sourceIp ?? '',
            sourceMac: raw?.sourceMac ?? '',
            destinationIp: raw?.destinationIp ?? '',
            destinationMac: raw?.destinationMac ?? undefined,
            operation: raw?.operation === 'REPLY' ? 'REPLY' : 'REQUEST',
            interfaceName: raw?.interfaceName ?? 'eth0',
          }));
          const totalHeader = res?.headers ? Number(res.headers['x-total-count']) : NaN;
          return { items, total: !isNaN(totalHeader) ? totalHeader : items.length };
        }

        // If res.data is null, undefined, or empty object
        if (res?.data === null || res?.data?.data === null) {
          return { items: [], total: 0 };
        }
      } catch (err) {
        console.warn('Backend /arp-events endpoint returned an error or uninitialized, falling back to traffic generator:', err);
      }
    }

    // Live traffic fallback / Demo mode: realistic events per device
    try {
      const devices = await deviceService.list().catch(() => []);
      if (!Array.isArray(devices) || devices.length === 0) {
        return { items: [], total: 0 };
      }
      const gw = devices.find((d) => d.isGateway);
      const now = Date.now();
      const events: ArpEvent[] = devices.flatMap((d, i) =>
        [0, 1, 2].map((k) => {
          const reply = k === 1;
          return {
            id: `demo_${d.id}_${k}`,
            timestamp: new Date(now - (i * 3 + k * 11 + 1) * 60_000).toISOString(),
            sourceIp: d.ipAddress ?? '',
            sourceMac: d.macAddress ?? '',
            destinationIp: reply ? (gw?.ipAddress ?? '0.0.0.0') : '192.168.1.255',
            destinationMac: reply ? gw?.macAddress : undefined,
            operation: reply ? ('REPLY' as const) : ('REQUEST' as const),
            interfaceName: 'eth0',
          };
        }),
      );
      const q = (query.q ?? '').trim().toLowerCase();
      const items = events
        .filter((e) => !query.operation || e.operation === query.operation)
        .filter((e) => !q || [(e.sourceIp ?? ''), (e.sourceMac ?? ''), (e.destinationIp ?? ''), (e.destinationMac ?? '')].some((v) => v.toLowerCase().includes(q)))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      return { items, total: items.length };
    } catch {
      return { items: [], total: 0 };
    }
  },
};
