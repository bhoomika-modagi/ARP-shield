import { describe, it, expect } from 'vitest';
import { ALERT_TRANSITIONS, isOpenAlert } from './alertMeta';

describe('alert status transitions (must match the backend AlertStatus table)', () => {
  it('allows the documented transitions only', () => {
    expect(ALERT_TRANSITIONS.NEW).toEqual(['ACKNOWLEDGED', 'INVESTIGATING', 'DISMISSED']);
    expect(ALERT_TRANSITIONS.ACKNOWLEDGED).toEqual(['INVESTIGATING', 'RESOLVED', 'DISMISSED']);
    expect(ALERT_TRANSITIONS.INVESTIGATING).toEqual(['RESOLVED', 'DISMISSED']);
  });

  it('treats resolved and dismissed as final', () => {
    expect(ALERT_TRANSITIONS.RESOLVED).toEqual([]);
    expect(ALERT_TRANSITIONS.DISMISSED).toEqual([]);
  });

  it('knows which statuses are still open', () => {
    expect(isOpenAlert('NEW')).toBe(true);
    expect(isOpenAlert('ACKNOWLEDGED')).toBe(true);
    expect(isOpenAlert('INVESTIGATING')).toBe(true);
    expect(isOpenAlert('RESOLVED')).toBe(false);
    expect(isOpenAlert('DISMISSED')).toBe(false);
  });
});
