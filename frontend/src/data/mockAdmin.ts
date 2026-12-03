import { AuditLogEntry, ManagedUser, Role } from '../types';

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

/**
 * Development-only credentials for MOCK MODE. These are not real accounts.
 * The real backend (Stage B) seeds equivalent users with BCrypt-hashed passwords.
 */
export interface MockCredential {
  email: string;
  password: string;
  name: string;
  role: Role;
}

export const mockCredentials: MockCredential[] = [
  { email: 'admin@arpshield.local', password: 'Admin@123', name: 'Admin User', role: 'ADMIN' },
  { email: 'analyst@arpshield.local', password: 'Analyst@123', name: 'Analyst User', role: 'ANALYST' },
  { email: 'viewer@arpshield.local', password: 'Viewer@123', name: 'Viewer User', role: 'VIEWER' },
];

export const initialManagedUsers: ManagedUser[] = mockCredentials.map((c, i) => ({
  id: `usr_${i + 1}`,
  name: c.name,
  email: c.email,
  role: c.role,
  enabled: true,
  lastLogin: ago(i * 180 + 5),
  createdAt: ago(60 * 24 * 30),
}));

export const initialAuditLogs: AuditLogEntry[] = [
  { id: 'aud_1', timestamp: ago(3), username: 'analyst@arpshield.local', action: 'ALERT_INVESTIGATION_STARTED', resource: 'Alert al_001', ipAddress: '10.0.0.12', details: 'Status NEW -> INVESTIGATING' },
  { id: 'aud_2', timestamp: ago(11), username: 'analyst@arpshield.local', action: 'ALERT_ACKNOWLEDGED', resource: 'Alert al_001', ipAddress: '10.0.0.12', details: 'Status NEW -> ACKNOWLEDGED' },
  { id: 'aud_3', timestamp: ago(30), username: 'admin@arpshield.local', action: 'MONITORING_STARTED', resource: 'Interface eth0', ipAddress: '10.0.0.5', details: 'Monitoring session started' },
  { id: 'aud_4', timestamp: ago(31), username: 'admin@arpshield.local', action: 'USER_LOGIN', resource: 'Session', ipAddress: '10.0.0.5', details: 'Login successful' },
  { id: 'aud_5', timestamp: ago(1400), username: 'admin@arpshield.local', action: 'ALERT_RESOLVED', resource: 'Alert al_005', ipAddress: '10.0.0.5', details: 'Misconfigured virtual machine' },
  { id: 'aud_6', timestamp: ago(2000), username: 'admin@arpshield.local', action: 'USER_CREATED', resource: 'User viewer@arpshield.local', ipAddress: '10.0.0.5', details: 'Role VIEWER' },
];
