import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { ManagedUser, Role } from '../types';
import { adminService } from '../services/adminService';
import { toErrorMessage } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorState, TableSkeleton } from '../components/common/StateViews';
import { ROLE_LABEL } from '../utils/permissions';
import { formatTimestamp } from '../utils/formatters';

const ROLES: Role[] = ['ADMIN', 'ANALYST', 'VIEWER'];

export const AdminUsersPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'VIEWER' as Role });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await adminService.listUsers());
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const actor = user?.email ?? 'unknown';

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) {
      addToast('error', 'Weak password', 'Use at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await adminService.createUser(form, actor);
      addToast('success', 'User created', form.email);
      setForm({ name: '', email: '', password: '', role: 'VIEWER' });
      await load();
    } catch (err) {
      addToast('error', 'Could not create user', toErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const patch = async (u: ManagedUser, change: Partial<Pick<ManagedUser, 'role' | 'enabled'>>) => {
    if (u.email === user?.email) {
      addToast('error', 'Not allowed', 'You cannot change your own role or disable your own account.');
      return;
    }
    try {
      await adminService.updateUser(u.id, change, actor);
      await load();
    } catch (err) {
      addToast('error', 'Update failed', toErrorMessage(err));
    }
  };

  const input = 'w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500';

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-800/80">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Administration</h1>
        <p className="text-xs text-slate-400 mt-0.5">Create users, change roles and disable accounts.</p>
      </div>

      <form onSubmit={create} className="p-5 rounded-2xl bg-[#090d14] border border-slate-800/80 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <label className="text-xs text-slate-300 space-y-1">Name
          <input required className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="text-xs text-slate-300 space-y-1">Email
          <input required type="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="text-xs text-slate-300 space-y-1">Temporary password
          <input required type="password" autoComplete="new-password" className={input} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <label className="text-xs text-slate-300 space-y-1">Role
          <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        <button disabled={saving} className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-50">
          <UserPlus className="w-4 h-4" /> Create user
        </button>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : users.length === 0 ? (
        <EmptyState icon={<Users className="w-5 h-5" />} title="No users" message="Create the first user above." />
      ) : (
        <div className="rounded-2xl bg-[#090d14] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>{['Name', 'Email', 'Role', 'Status', 'Last login', ''].map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-800/60">
                  <td className="px-3 py-3 text-slate-100">{u.name}</td>
                  <td className="px-3 py-3 font-mono text-slate-300">{u.email}</td>
                  <td className="px-3 py-3">
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={u.role}
                      onChange={(e) => patch(u, { role: e.target.value as Role })}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <span className={u.enabled ? 'text-emerald-400' : 'text-slate-500'}>{u.enabled ? 'Enabled' : 'Disabled'}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-400">{u.lastLogin ? formatTimestamp(u.lastLogin) : '-'}</td>
                  <td className="px-3 py-3">
                    <button onClick={() => patch(u, { enabled: !u.enabled })} className="text-cyan-400 hover:text-cyan-300 font-semibold">
                      {u.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
