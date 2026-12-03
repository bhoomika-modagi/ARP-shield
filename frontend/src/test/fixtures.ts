import { SecurityAlert } from '../types';

/** A fully-populated alert for component tests. Override only what a test cares about. */
export function makeAlert(overrides: Partial<SecurityAlert> = {}): SecurityAlert {
  return {
    id: '1',
    title: 'Possible Gateway MAC Change',
    alertType: 'GATEWAY_MAC_CHANGED',
    severity: 'CRITICAL',
    status: 'NEW',
    riskScore: 88,
    detectedAt: '2026-03-10T10:00:00Z',
    updatedAt: '2026-03-10T10:05:00Z',
    deviceId: '10',
    deviceName: 'home-gateway',
    sourceIp: '192.168.1.1',
    sourceMac: '11:22:33:44:55:66',
    expectedMac: 'AA:BB:CC:11:22:33',
    observedMac: '11:22:33:44:55:66',
    expectedVendor: 'Cisco Systems',
    observedVendor: 'Unknown vendor',
    isGatewayRelated: true,
    detectionRule: 'RULE_2_GATEWAY_MAC_CHANGE',
    description: 'The gateway IP was observed with a different MAC than its baseline.',
    evidence: { previousMac: 'AA:BB:CC:11:22:33', arpEventCount: 12, framesPerMinute: 40, relatedIps: [], correlatedIndicators: ['GATEWAY_MAC_CHANGED', 'IP_MAC_MAPPING_CHANGED'] },
    timeline: [{ time: '2026-03-10T10:00:00Z', label: 'Alert generated (risk score 88)' }],
    isDemo: false,
    ...overrides,
  };
}
