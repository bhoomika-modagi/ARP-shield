import { describe, it, expect } from 'vitest';
import { getRiskLevel } from './riskUtils';

describe('risk bands (must match the backend Severity.fromScore)', () => {
  it('uses 0-24 LOW, 25-49 MEDIUM, 50-74 HIGH, 75-100 CRITICAL', () => {
    expect(getRiskLevel(0)).toBe('LOW');
    expect(getRiskLevel(24)).toBe('LOW');
    expect(getRiskLevel(25)).toBe('MEDIUM');
    expect(getRiskLevel(49)).toBe('MEDIUM');
    expect(getRiskLevel(50)).toBe('HIGH');
    expect(getRiskLevel(74)).toBe('HIGH');
    expect(getRiskLevel(75)).toBe('CRITICAL');
    expect(getRiskLevel(100)).toBe('CRITICAL');
  });
});
