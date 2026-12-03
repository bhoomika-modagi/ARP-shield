import { describe, it, expect } from 'vitest';
import { calculateSecurityScore } from './securityScore';
import { Device, SecurityAlert } from '../types';

const dev = (status: string, risk: number) => ({ status, riskScore: risk }) as unknown as Device;
const alert = (severity: string, extra: object = {}) => ({ severity, status: 'NEW', isGatewayRelated: false, ...extra }) as unknown as SecurityAlert;

describe('security score (same formula as the backend SecurityScoreCalculator)', () => {
  it('is 100 and Healthy with nothing wrong', () => {
    const s = calculateSecurityScore([], [dev('Trusted', 5)]);
    expect(s.score).toBe(100);
    expect(s.health).toBe('Healthy');
    expect(s.reasons).toHaveLength(0);
  });

  it('deducts and explains each factor (critical 15, unknown 3 each, high-risk 2 each)', () => {
    const s = calculateSecurityScore([alert('CRITICAL')], [dev('Unknown', 0), dev('Unknown', 0), dev('Unknown', 0), dev('Trusted', 60), dev('Trusted', 70)]);
    expect(s.score).toBe(100 - 15 - 9 - 4);
    expect(s.health).toBe('Warning');
    expect(s.reasons).toEqual(['1 unresolved critical alert(s)', '3 unknown device(s)', '2 high-risk device(s)']);
  });

  it('ignores resolved alerts and never goes below zero', () => {
    expect(calculateSecurityScore([alert('CRITICAL', { status: 'RESOLVED' })], []).score).toBe(100);
    const many = Array.from({ length: 20 }, () => alert('CRITICAL'));
    expect(calculateSecurityScore(many, []).score).toBe(0);
  });
});
