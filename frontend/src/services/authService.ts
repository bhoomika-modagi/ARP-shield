import { UserProfile } from '../types';
import { initialUser } from '../data/mockData';
import { mockCredentials } from '../data/mockAdmin';
import { env } from '../config/env';
import { apiClient, unwrap, TOKEN_KEY } from './apiClient';

const USER_KEY = 'arpshield_user_session';

interface LoginResult {
  token: string;
  user: UserProfile;
}

function persist(result: LoginResult, remember: boolean) {
  const store = remember ? localStorage : sessionStorage;
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
  store.setItem(TOKEN_KEY, result.token);
  store.setItem(USER_KEY, JSON.stringify(result.user));
}

function readStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const authService = {
  /** Returns the persisted session, or null when the visitor is not logged in. */
  getUserSession(): UserProfile | null {
    const hasToken = !!(localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY));
    return hasToken ? readStoredUser() : null;
  },

  async login(email: string, password: string, remember = false): Promise<UserProfile> {
    if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.');
    if (!password) throw new Error('Password is required.');

    if (env.useMockData) {
      await delay(500);
      const cred = mockCredentials.find((c) => c.email.toLowerCase() === email.toLowerCase());
      if (!cred || cred.password !== password) throw new Error('Invalid email or password.');
      const user: UserProfile = {
        ...initialUser,
        id: `mock_${cred.role.toLowerCase()}`,
        name: cred.name,
        email: cred.email,
        role: cred.role,
        lastLogin: new Date().toISOString(),
      };
      persist({ token: `mock.${btoa(cred.email)}`, user }, remember);
      return user;
    }

    const result = await unwrap<LoginResult>(apiClient.post('/auth/login', { email, password }));
    persist(result, remember);
    return result.user;
  },

  async logout(): Promise<void> {
    if (!env.useMockData) {
      try {
        await apiClient.post('/auth/logout'); // audited server-side; the token is simply discarded below
      } catch {
        /* logging out must never fail because the server is unreachable */
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  },

  /** Only the display name is editable. Email and role are managed by administrators. */
  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const current = this.getUserSession();
    if (!current) throw new Error('Not authenticated.');
    let updated: UserProfile = { ...current };
    if (!env.useMockData) {
      if (updates.name && updates.name !== current.name) {
        const fresh = await unwrap<UserProfile>(apiClient.patch('/auth/me', { name: updates.name }));
        updated = { ...current, ...fresh };
      }
    } else {
      const { role: _ignored, ...safe } = updates; // role is never editable from the client
      updated = { ...current, ...safe };
    }
    const store = localStorage.getItem(USER_KEY) ? localStorage : sessionStorage;
    store.setItem(USER_KEY, JSON.stringify(updated));
    return updated;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (newPassword.length < 8) throw new Error('The new password must be at least 8 characters.');
    if (env.useMockData) {
      await delay(300);
      return; // demo accounts have fixed passwords; nothing is stored
    }
    await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },
};
