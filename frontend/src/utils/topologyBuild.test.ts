import { describe, it, expect } from 'vitest';
import { buildTopology } from './topologyBuild';
import { Device, SecurityAlert } from '../types';

const dev = (id: string, ip: string, mac: string, status: string, gw = false) =>
  ({ id, hostname: 'h' + id, ipAddress: ip, macAddress: mac, type: 'Laptop', vendor: 'v', status, riskScore: 5, isGateway: gw }) as unknown as Device;
const alert = (status: string) =>
  ({ status, observedMac: 'BB', expectedMac: 'AA', evidence: { relatedIps: [] } }) as unknown as SecurityAlert;

describe('buildTopology', () => {
  it('links devices to the real gateway and never invents one', () => {
    const t = buildTopology([dev('1', '192.168.1.1', 'AA', 'Trusted', true), dev('2', '192.168.1.5', 'CC', 'Trusted')], []);
    expect(t.gatewayId).toBe('1');
    expect(t.links).toHaveLength(1);
    expect(t.links[0].kind).toBe('LAN');

    const none = buildTopology([dev('2', '192.168.1.5', 'CC', 'Trusted')], []);
    expect(none.gatewayId).toBeNull();
    expect(none.links).toHaveLength(0);
  });

  it('marks the suspect and adds a SUSPECT link only for open alerts', () => {
    const devices = [dev('1', '192.168.1.1', 'AA', 'Trusted', true), dev('2', '192.168.1.1', 'BB', 'Unknown')];
    const open = buildTopology(devices, [alert('NEW')]);
    expect(open.nodes.find((n) => n.id === '2')?.suspicious).toBe(true);
    expect(open.links.filter((l) => l.kind === 'SUSPECT')).toHaveLength(1);

    const closed = buildTopology(devices, [alert('RESOLVED')]);
    expect(closed.nodes.find((n) => n.id === '2')?.suspicious).toBe(false);
    expect(closed.links.filter((l) => l.kind === 'SUSPECT')).toHaveLength(0);
  });
});
