import { describe, it, expect } from 'vitest';
import { can, Permission } from './permissions';

const ALL: Permission[] = ['monitoring:control', 'alerts:modify', 'reports:view', 'audit:view', 'users:manage', 'settings:edit'];

describe('role permissions', () => {
  it('lets an administrator do everything', () => {
    ALL.forEach((p) => expect(can('ADMIN', p)).toBe(true));
  });

  it('lets an analyst monitor, change alerts and read reports, but not manage users, audit or settings', () => {
    expect(can('ANALYST', 'monitoring:control')).toBe(true);
    expect(can('ANALYST', 'alerts:modify')).toBe(true);
    expect(can('ANALYST', 'reports:view')).toBe(true);
    expect(can('ANALYST', 'users:manage')).toBe(false);
    expect(can('ANALYST', 'audit:view')).toBe(false);
    expect(can('ANALYST', 'settings:edit')).toBe(false);
  });

  it('gives a viewer no mutating permission', () => {
    ALL.forEach((p) => expect(can('VIEWER', p)).toBe(false));
  });

  it('denies everything when there is no role', () => {
    ALL.forEach((p) => expect(can(undefined, p)).toBe(false));
  });
});
