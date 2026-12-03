import { ManagedUser, Role } from '../types';
import { initialManagedUsers } from '../data/mockAdmin';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { auditService } from './auditService';

const KEY = 'arpshield_admin_users';

function load(): ManagedUser[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  localStorage.setItem(KEY, JSON.stringify(initialManagedUsers));
  return initialManagedUsers;
}
const save = (u: ManagedUser[]) => localStorage.setItem(KEY, JSON.stringify(u));

export interface NewUserInput {
  name: string;
  email: string;
  role: Role;
  password: string;
}

export const adminService = {
  async listUsers(): Promise<ManagedUser[]> {
    if (env.useMockData) return load();
    return unwrap<ManagedUser[]>(apiClient.get('/admin/users'));
  },

  async createUser(input: NewUserInput, actor: string): Promise<ManagedUser> {
    if (!env.useMockData) return unwrap<ManagedUser>(apiClient.post('/admin/users', input));
    const users = load();
    if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error('A user with this email already exists.');
    }
    const user: ManagedUser = {
      id: `usr_${Date.now()}`,
      name: input.name,
      email: input.email,
      role: input.role,
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    save([...users, user]);
    auditService.recordMock(actor, 'USER_CREATED', `User ${input.email}`, `Role ${input.role}`);
    return user;
  },

  async updateUser(id: string, patch: Partial<Pick<ManagedUser, 'role' | 'enabled'>>, actor: string): Promise<ManagedUser> {
    if (!env.useMockData) return unwrap<ManagedUser>(apiClient.patch(`/admin/users/${id}`, patch));
    const users = load();
    const target = users.find((u) => u.id === id);
    if (!target) throw new Error('User was not found.');
    const updated = { ...target, ...patch };
    save(users.map((u) => (u.id === id ? updated : u)));
    if (patch.role) auditService.recordMock(actor, 'USER_ROLE_CHANGED', `User ${target.email}`, `${target.role} -> ${patch.role}`);
    if (patch.enabled !== undefined) {
      auditService.recordMock(actor, patch.enabled ? 'USER_ENABLED' : 'USER_DISABLED', `User ${target.email}`, '');
    }
    return updated;
  },
};
