import { DetectionSettings } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';

const KEY = 'arpshield_detection_settings';

/** Defaults mirror the backend defaults, so mock and real mode behave the same way. */
export const DEFAULT_DETECTION_SETTINGS: DetectionSettings = {
  analysisEnabled: true,
  unknownDeviceDetection: true,
  gatewayMonitoring: true,
  arpFrequencyThresholdPerMin: 30,
  arpFrequencyPinnedByEnvironment: false,
  rapidChangeWindowSeconds: 300,
  rapidChangeMinChanges: 3,
  duplicateWindowSeconds: 120,
  correlationWindowMinutes: 10,
  dedupWindowMinutes: 15,
  updateIntervalSeconds: 30,
  mediumMin: 25,
  highMin: 50,
  criticalMin: 75,
  weights: { ipMacChange: 25, gatewayMacChange: 40, unknownDevice: 15, arpFrequency: 20, repeatedMapping: 20, duplicateIp: 20, multipleIndicators: 30 },
  gatewayIp: '',
  configuredInterface: '',
  monitoringActive: false,
};

/** Fields an administrator can change (everything except the read-only environment facts). */
export type DetectionSettingsPatch = Partial<Omit<DetectionSettings, 'weights' | 'arpFrequencyPinnedByEnvironment' | 'gatewayIp' | 'configuredInterface' | 'monitoringActive'>> & {
  weights?: Partial<DetectionSettings['weights']>;
};

export const settingsService = {
  async get(): Promise<DetectionSettings> {
    if (!env.useMockData) return unwrap<DetectionSettings>(apiClient.get('/settings'));
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...DEFAULT_DETECTION_SETTINGS, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return DEFAULT_DETECTION_SETTINGS;
  },

  /** Admin only on the server. Validated and audited there; applies the next time monitoring starts. */
  async update(patch: DetectionSettingsPatch): Promise<DetectionSettings> {
    if (!env.useMockData) return unwrap<DetectionSettings>(apiClient.put('/settings', patch));
    const cur = await this.get();
    const next: DetectionSettings = { ...cur, ...patch, weights: { ...cur.weights, ...(patch.weights ?? {}) } };
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  },
};
