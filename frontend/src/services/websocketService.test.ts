import { describe, it, expect } from 'vitest';
import { websocketService } from './websocketService';
import { alertService } from './alertService';
import { ArpShieldMessage } from '../types';

describe('websocketService in demo mode', () => {
  it('reports CONNECTED without contacting any server', () => {
    const states: string[] = [];
    const off = websocketService.onState((s) => states.push(s));
    websocketService.connect();
    off();
    expect(states).toContain('CONNECTED');
    websocketService.disconnect();
  });

  it('emits a clearly labelled DEMO alert and stores it, so simulated data is never mistaken for detection', async () => {
    const messages: ArpShieldMessage[] = [];
    const off = websocketService.onMessage((m) => { messages.push(m); });
    websocketService.emitDemoAlert();
    off();

    expect(messages).toHaveLength(1);
    expect(messages[0].type).toBe('SECURITY_ALERT');
    expect(messages[0].isDemo).toBe(true);

    const stored = (await alertService.list()).find((a) => a.id === messages[0].alertId);
    expect(stored?.isDemo).toBe(true);
    expect(stored?.title).toContain('DEMO EVENT');
    expect(stored?.detectionRule).toBe('DEMO_SIMULATION');
  });
});
