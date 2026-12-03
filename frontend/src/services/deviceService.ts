import axios from 'axios';
import { Device, DeviceStatus, TrustState } from '../types';
import { initialDevices } from '../data/mockData';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';

const STORAGE_KEY = 'arpshield_devices';

function loadMock(): Device[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDevices));
  return initialDevices;
}

const STATUS_OF: Record<TrustState, DeviceStatus> = {
  TRUSTED: 'Trusted',
  UNKNOWN: 'Unknown',
  SUSPICIOUS: 'Suspicious',
  BLOCKED: 'Blocked',
};

export const deviceService = {
  async list(): Promise<Device[]> {
    if (env.useMockData) return loadMock();
    return unwrap<Device[]>(apiClient.get('/devices', { params: { limit: 500 } }));
  },

  /** Returns undefined when the device does not exist. */
  async get(id: string): Promise<Device | undefined> {
    if (env.useMockData) return loadMock().find((d) => d.id === id);
    try {
      return await unwrap<Device>(apiClient.get(`/devices/${encodeURIComponent(id)}`));
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 404) return undefined;
      throw e;
    }
  },

  /**
   * Changes the trust label. This only updates the inventory record: ARP Shield never disconnects,
   * blocks or attacks a device, even when it is labelled BLOCKED.
   */
  async setTrust(id: string, trust: TrustState): Promise<Device> {
    if (!env.useMockData) {
      return unwrap<Device>(apiClient.patch(`/devices/${encodeURIComponent(id)}/trust`, { trustStatus: trust }));
    }
    const all = loadMock();
    const target = all.find((d) => d.id === id);
    if (!target) throw new Error('Device was not found.');
    const updated: Device = { ...target, status: STATUS_OF[trust], trustStatus: trust };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.map((d) => (d.id === id ? updated : d))));
    return updated;
  },

  /**
   * Triggers a live DNS reverse-lookup for the device's IP on the backend
   * and returns the updated hostname. In mock mode returns a synthetic label.
   */
  async resolveHostname(id: string): Promise<{ id: string; ipAddress: string; hostname: string }> {
    if (env.useMockData) {
      const d = loadMock().find((x) => x.id === id);
      return { id, ipAddress: d?.ipAddress ?? '', hostname: d?.hostname ?? '' };
    }
    return unwrap<{ id: string; ipAddress: string; hostname: string }>(
      apiClient.post(`/devices/${encodeURIComponent(id)}/resolve-hostname`)
    );
  },
};

