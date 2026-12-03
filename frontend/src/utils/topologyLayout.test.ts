import { describe, it, expect } from 'vitest';
import { layoutTopology } from './topologyLayout';
import { TopologyData } from '../types';

type N = TopologyData['nodes'][number];
const n = (id: string, ip: string, extra: Partial<N> = {}): N => ({
  id, label: 'h' + id, ip, mac: 'AA:00:00:00:00:' + id.padStart(2, '0'), type: 'Laptop', vendor: 'v',
  trust: 'TRUSTED', online: true, riskScore: 5, gateway: false, suspicious: false, ...extra,
});

describe('layoutTopology', () => {
  const data: TopologyData = {
    gatewayId: '1',
    nodes: [n('1', '192.168.1.1', { gateway: true, type: 'Gateway' }), n('2', '192.168.1.10'), n('3', '192.168.1.9', { trust: 'UNKNOWN' }), n('4', '192.168.1.20', { suspicious: true }), n('5', '192.168.1.30', { online: false })],
    links: [{ from: '4', to: '1', kind: 'SUSPECT' }, { from: '1', to: '2', kind: 'LAN' }],
  };

  it('orders devices by numeric IP, maps the gateway to a router and counts each state', () => {
    const l = layoutTopology(data);
    expect(l.nodes.filter((x) => !x.isInternet && !x.isGateway).map((x) => x.ip)).toEqual(['192.168.1.9', '192.168.1.10', '192.168.1.20', '192.168.1.30']);
    expect(l.nodes.find((x) => x.isGateway)?.type).toBe('Router');
    expect(l.counts).toEqual({ trusted: 2, unknown: 1, suspicious: 1, offline: 1 });
    expect(l.threatLinks).toHaveLength(1);
  });

  it('labels the Internet symbol as not monitored, with no address', () => {
    const internet = layoutTopology(data).nodes.find((x) => x.isInternet);
    expect(internet?.ip).toBe('-');
  });

  it('has no layout without a gateway', () => {
    expect(layoutTopology({ gatewayId: null, nodes: data.nodes, links: [] }).hasGateway).toBe(false);
  });

  it('wraps devices onto rows of six', () => {
    const big: TopologyData = { gatewayId: '1', nodes: [n('1', '10.0.0.1', { gateway: true }), ...Array.from({ length: 13 }, (_, i) => n(String(i + 2), '10.0.0.' + (i + 2)))], links: [] };
    const ys = [...new Set(layoutTopology(big).nodes.filter((x) => !x.isInternet && !x.isGateway).map((x) => x.y))];
    expect(ys).toEqual([270, 395, 520]);
  });
});
