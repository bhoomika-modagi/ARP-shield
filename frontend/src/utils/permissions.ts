import { Role } from '../types';

export type Permission =
  | 'monitoring:control'
  | 'alerts:modify'
  | 'reports:view'
  | 'audit:view'
  | 'users:manage'
  | 'settings:edit';

const MATRIX: Record<Role, Permission[]> = {
  ADMIN: ['monitoring:control', 'alerts:modify', 'reports:view', 'audit:view', 'users:manage', 'settings:edit'],
  ANALYST: ['monitoring:control', 'alerts:modify', 'reports:view'],
  VIEWER: [],
};

export function can(role: Role | undefined, permission: Permission): boolean {
  return !!role && MATRIX[role].includes(permission);
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Administrator',
  ANALYST: 'Security Analyst',
  VIEWER: 'Viewer',
};
