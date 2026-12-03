// Runs the mock-mode data logic (analytics, topology, layout, score) against known scenarios.
// Usage: npm run verify:utils   (compiles the pure utils with `tsc --strict`, then runs these checks)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
// The project is "type": "module"; the compiled check output is CommonJS.
fs.writeFileSync(path.join(__dirname, '..', '.verify', 'package.json'), '{"type":"commonjs"}');
const { computeAnalytics, resolveRange } = require('../.verify/utils/analyticsCompute');
const { buildTopology } = require('../.verify/utils/topologyBuild');
const { layoutTopology } = require('../.verify/utils/topologyLayout');
const { calculateSecurityScore } = require('../.verify/utils/securityScore');

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('PASS', name); };

const now = Date.now();
const alert = (id, sev, type, risk, minsAgo, extra = {}) => ({
  id, severity: sev, alertType: type, riskScore: risk, status: 'NEW',
  detectedAt: new Date(now - minsAgo * 60000).toISOString(), updatedAt: new Date(now - minsAgo * 60000).toISOString(),
  observedMac: 'BB:00:00:00:00:02', expectedMac: 'AA:00:00:00:00:01', isGatewayRelated: false,
  evidence: { relatedIps: [], correlatedIndicators: [] }, ...extra });
const dev = (id, ip, mac, status, risk, gw = false) =>
  ({ id, hostname: 'h' + id, ipAddress: ip, macAddress: mac, type: 'Laptop', vendor: 'v', status, riskScore: risk, isGateway: gw });

ok('24H range has 24 hourly buckets ending after the current hour', () => {
  const r = resolveRange('24H', Date.parse('2026-03-10T14:25:00Z'));
  assert.strictEqual(r.n, 24);
  assert.strictEqual(new Date(r.end).toISOString(), '2026-03-10T15:00:00.000Z');
});
ok('7D range is 7 UTC-midnight aligned days', () => {
  const r = resolveRange('7D', Date.parse('2026-03-10T14:25:00Z'));
  assert.strictEqual(r.n, 7);
  assert.strictEqual(new Date(r.end).toISOString(), '2026-03-11T00:00:00.000Z');
});
ok('analytics counts per severity, ignores out-of-range, leaves empty risk buckets null', () => {
  const alerts = [alert('1', 'CRITICAL', 'GATEWAY_MAC_CHANGED', 90, 5), alert('2', 'LOW', 'UNKNOWN_DEVICE_DETECTED', 15, 5),
                  alert('3', 'HIGH', 'DUPLICATE_IP_DETECTED', 60, 60 * 24 * 40)];
  const a = computeAnalytics(alerts, [], '24H');
  assert.strictEqual(a.alertTrend.length, 24);
  assert.strictEqual(a.alertTrend.reduce((s, b) => s + b.critical + b.high + b.medium + b.low, 0), 2);
  assert.deepStrictEqual(a.severity.map((s) => s.name), ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
  assert.strictEqual(a.eventTypes.length, 6);
  assert.strictEqual(a.riskTrend.filter((b) => b.avgRisk === null).length, 23);
});
ok('device risk is banded like severity and top risk is sorted', () => {
  const a = computeAnalytics([], [dev('1', '1.1.1.1', 'A', 'Trusted', 10), dev('2', '1.1.1.2', 'B', 'Suspicious', 80),
    dev('3', '1.1.1.3', 'C', 'Unknown', 30), dev('4', '1.1.1.4', 'D', 'Trusted', 0)], '7D');
  assert.deepStrictEqual(a.deviceRisk.distribution.map((d) => d.value), [2, 1, 0, 1]);
  assert.deepStrictEqual(a.deviceRisk.topRisk.map((d) => d.id), ['2', '3', '1']);
});
ok('topology links devices to the real gateway and never invents one', () => {
  const t = buildTopology([dev('1', '192.168.1.1', 'AA:00:00:00:00:01', 'Trusted', 10, true), dev('2', '192.168.1.5', 'CC:00:00:00:00:03', 'Trusted', 5)], []);
  assert.strictEqual(t.gatewayId, '1');
  assert.strictEqual(t.links.length, 1);
  const none = buildTopology([dev('2', '192.168.1.5', 'CC:00:00:00:00:03', 'Trusted', 5)], []);
  assert.strictEqual(none.gatewayId, null);
  assert.strictEqual(none.links.length, 0);
});
ok('open alert marks the suspect and adds a SUSPECT link; closed alerts do not', () => {
  const devices = [dev('1', '192.168.1.1', 'AA:00:00:00:00:01', 'Trusted', 10, true), dev('2', '192.168.1.1', 'BB:00:00:00:00:02', 'Unknown', 50)];
  const open = buildTopology(devices, [alert('9', 'HIGH', 'GATEWAY_MAC_CHANGED', 65, 5)]);
  assert.strictEqual(open.nodes.find((n) => n.id === '2').suspicious, true);
  assert.strictEqual(open.links.filter((l) => l.kind === 'SUSPECT').length, 1);
  const closed = buildTopology(devices, [alert('9', 'HIGH', 'GATEWAY_MAC_CHANGED', 65, 5, { status: 'RESOLVED' })]);
  assert.strictEqual(closed.nodes.find((n) => n.id === '2').suspicious, false);
});
ok('security score matches the backend formula (72 -> Warning)', () => {
  const devices = [dev('1', 'a', 'A', 'Unknown', 0), dev('2', 'b', 'B', 'Unknown', 0), dev('3', 'c', 'C', 'Unknown', 0),
    dev('4', 'd', 'D', 'Trusted', 60), dev('5', 'e', 'E', 'Trusted', 70)];
  const s = calculateSecurityScore([alert('1', 'CRITICAL', 'GATEWAY_MAC_CHANGED', 90, 5)], devices);
  assert.strictEqual(s.score, 100 - 15 - 9 - 4);
  assert.strictEqual(s.health, 'Warning');
});

const n = (id, ip, extra = {}) => ({ id, label: 'h' + id, ip, mac: 'AA:00:00:00:00:' + id.padStart(2, '0'), type: 'Laptop', vendor: 'v',
  trust: 'TRUSTED', online: true, riskScore: 5, gateway: false, suspicious: false, ...extra });
ok('layout: numeric IP order, centred rows, counts, suspect links, no-gateway case', () => {
  const data = { gatewayId: '1', nodes: [n('1', '192.168.1.1', { gateway: true, type: 'Gateway' }), n('2', '192.168.1.10'),
    n('3', '192.168.1.9', { trust: 'UNKNOWN' }), n('4', '192.168.1.20', { suspicious: true }), n('5', '192.168.1.30', { online: false })],
    links: [{ from: '4', to: '1', kind: 'SUSPECT' }, { from: '1', to: '2', kind: 'LAN' }] };
  const l = layoutTopology(data);
  assert.deepStrictEqual(l.nodes.filter((x) => !x.isInternet && !x.isGateway).map((x) => x.ip), ['192.168.1.9', '192.168.1.10', '192.168.1.20', '192.168.1.30']);
  assert.strictEqual(l.nodes.find((x) => x.isGateway).type, 'Router');
  assert.deepStrictEqual(l.counts, { trusted: 2, unknown: 1, suspicious: 1, offline: 1 });
  assert.strictEqual(l.threatLinks.length, 1);
  assert.strictEqual(l.nodes.find((x) => x.isInternet).ip, '-');
  assert.strictEqual(layoutTopology({ gatewayId: null, nodes: data.nodes, links: [] }).hasGateway, false);
  const big = { gatewayId: '1', nodes: [n('1', '10.0.0.1', { gateway: true }), ...Array.from({ length: 13 }, (_, i) => n(String(i + 2), '10.0.0.' + (i + 2)))], links: [] };
  const ys = [...new Set(layoutTopology(big).nodes.filter((x) => !x.isInternet && !x.isGateway).map((x) => x.y))];
  assert.deepStrictEqual(ys, [270, 395, 520]);
});

console.log(`\n${passed} passed`);
