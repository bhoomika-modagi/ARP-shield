import { Device, SecurityAlert, TopologyData, TrustState } from '../types';
import { isOpenAlert } from './alertMeta';

const TRUST_OF: Record<Device['status'], TrustState> = {
  Trusted: 'TRUSTED',
  Offline: 'TRUSTED',
  Suspicious: 'SUSPICIOUS',
  Blocked: 'BLOCKED',
  Unknown: 'UNKNOWN',
};

/** Mock-mode counterpart of the backend TopologyBuilder: nothing is invented, links need supporting data. */
export function buildTopology(devices: Device[], alerts: SecurityAlert[]): TopologyData {
  const open = alerts.filter((a) => isOpenAlert(a.status));
  const alerted = new Set(open.map((a) => a.observedMac));

  const nodes: TopologyData['nodes'] = devices.map((d) => {
    const trust = d.trustStatus ?? TRUST_OF[d.status];
    return {
      id: d.id,
      label: d.hostname || d.ipAddress,
      ip: d.ipAddress,
      mac: d.macAddress,
      type: d.type,
      vendor: d.vendor,
      trust,
      online: d.online ?? d.status !== 'Offline',
      riskScore: d.riskScore,
      gateway: !!d.isGateway,
      suspicious: trust === 'SUSPICIOUS' || trust === 'BLOCKED' || alerted.has(d.macAddress),
    };
  });

  let gateway: TopologyData['nodes'][number] | undefined;
  for (const n of nodes) {
    if (n.gateway && (!gateway || (n.trust === 'TRUSTED' && gateway.trust !== 'TRUSTED'))) gateway = n;
  }

  const links: TopologyData['links'] = [];
  if (gateway) nodes.filter((n) => n.id !== gateway!.id).forEach((n) => links.push({ from: gateway!.id, to: n.id, kind: 'LAN' }));

  const byMac = new Map(nodes.map((n) => [n.mac, n]));
  const byIp = new Map<string, (typeof nodes)[number]>();
  nodes.forEach((n) => { if (!byIp.has(n.ip)) byIp.set(n.ip, n); });
  const seen = new Set<string>();
  for (const a of open) {
    const observed = byMac.get(a.observedMac);
    if (!observed) continue;
    const targets = [byMac.get(a.expectedMac), ...a.evidence.relatedIps.map((ip) => byIp.get(ip))];
    for (const t of targets) {
      if (!t || t.id === observed.id) continue;
      const key = `${observed.id}>${t.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        links.push({ from: observed.id, to: t.id, kind: 'SUSPECT' });
      }
    }
  }
  return { gatewayId: gateway?.id ?? null, nodes, links };
}
