import { TopologyData } from '../types';

export interface GridNode {
  id: string;
  label: string;
  ip: string;
  mac: string;
  type: string;
  status: 'Trusted' | 'Suspicious' | 'Offline' | 'Unknown';
  riskScore: number;
  x: number;
  y: number;
  vendor?: string;
  isGateway?: boolean;
  isInternet?: boolean;
}

export interface TopologyLayout {
  hasGateway: boolean;
  nodes: GridNode[];
  /** Links that an open alert supports (suspect device tied to the device it may be impersonating). */
  threatLinks: { from: string; to: string }[];
  counts: { trusted: number; unknown: number; suspicious: number; offline: number };
}

const PER_ROW = 6;
const ROW_STEP = 125;
const COL_STEP = 188;
const FIRST_ROW_Y = 270;

const ICON_OF: Record<string, string> = { Gateway: 'Router', Workstation: 'Cpu' };

function statusOf(n: TopologyData['nodes'][number]): GridNode['status'] {
  if (n.suspicious) return 'Suspicious';
  if (!n.online) return 'Offline';
  if (n.trust === 'UNKNOWN') return 'Unknown';
  return 'Trusted';
}

function ipKey(ip: string): number {
  return ip.split('.').reduce((acc, part) => acc * 256 + (parseInt(part, 10) || 0), 0);
}

/**
 * Places the gateway at the top and the other observed devices on a grid below it. Positions are derived
 * only from the data: no node is invented. The "Internet" node is a generic upstream symbol, labelled as
 * not monitored, with no address, and it never opens a device record.
 */
export function layoutTopology(data: TopologyData): TopologyLayout {
  const counts = { trusted: 0, unknown: 0, suspicious: 0, offline: 0 };
  for (const n of data.nodes) {
    const s = statusOf(n);
    if (s === 'Trusted') counts.trusted++;
    else if (s === 'Unknown') counts.unknown++;
    else if (s === 'Suspicious') counts.suspicious++;
    else counts.offline++;
  }

  const gw = data.nodes.find((n) => n.id === data.gatewayId);
  if (!gw) return { hasGateway: false, nodes: [], threatLinks: [], counts };

  const nodes: GridNode[] = [
    { id: 'node_internet', label: 'Internet (not monitored)', ip: '-', mac: '-', type: 'Internet', status: 'Trusted', riskScore: 0, x: 600, y: 40, isInternet: true },
    { id: gw.id, label: gw.label, ip: gw.ip, mac: gw.mac, type: 'Router', status: statusOf(gw), riskScore: gw.riskScore, x: 600, y: 135, vendor: gw.vendor, isGateway: true },
  ];

  const others = data.nodes.filter((n) => n.id !== gw.id).sort((a, b) => ipKey(a.ip) - ipKey(b.ip) || a.mac.localeCompare(b.mac));
  others.forEach((n, i) => {
    const row = Math.floor(i / PER_ROW);
    const inRow = Math.min(PER_ROW, others.length - row * PER_ROW);
    const col = i % PER_ROW;
    const offset = ((PER_ROW - inRow) * COL_STEP) / 2; // centre a short last row
    nodes.push({
      id: n.id,
      label: n.label,
      ip: n.ip,
      mac: n.mac,
      type: ICON_OF[n.type] ?? n.type,
      status: statusOf(n),
      riskScore: n.riskScore,
      x: 130 + offset + col * COL_STEP,
      y: FIRST_ROW_Y + row * ROW_STEP,
      vendor: n.vendor,
    });
  });

  return {
    hasGateway: true,
    nodes,
    threatLinks: data.links.filter((l) => l.kind === 'SUSPECT').map((l) => ({ from: l.from, to: l.to })),
    counts,
  };
}
