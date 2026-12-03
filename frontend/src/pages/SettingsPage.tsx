import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Palette, SlidersHorizontal, User as UserIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DetectionSettings } from '../types';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { authService } from '../services/authService';
import { settingsService, DetectionSettingsPatch } from '../services/settingsService';
import { toErrorMessage } from '../services/apiClient';
import { env } from '../config/env';
import { can, ROLE_LABEL } from '../utils/permissions';
import { browserNotify } from '../utils/browserNotify';
import { formatTimestamp } from '../utils/formatters';
import { ErrorState, TableSkeleton } from '../components/common/StateViews';

type Tab = 'account' | 'detection' | 'notifications' | 'appearance';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'account', label: 'Account', icon: <UserIcon className="w-4 h-4" /> },
  { id: 'detection', label: 'Detection', icon: <SlidersHorizontal className="w-4 h-4" /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette className="w-4 h-4" /> },
];

const input = 'w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-60';
const panel = 'p-5 rounded-2xl bg-[#090d14] border border-slate-800/80 space-y-4';

// ------------------------------------------------------------------------------------------ account

const AccountTab: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const saveName = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await updateProfile({ name: name.trim() });
      addToast('success', 'Profile updated', 'Your display name was saved.');
    } catch (e) {
      addToast('error', 'Could not update profile', toErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const passwordProblem = next && next.length < 8 ? 'Use at least 8 characters.' : confirm && next !== confirm ? 'The two passwords do not match.' : '';

  const changePassword = async () => {
    if (!current || next.length < 8 || next !== confirm) return;
    setBusy(true);
    try {
      await authService.changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      addToast('success', 'Password changed', env.useMockData ? 'Demo accounts keep fixed passwords; nothing was stored.' : 'Use the new password the next time you sign in.');
    } catch (e) {
      addToast('error', 'Could not change password', toErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1 text-slate-300">Name
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </label>
          <label className="space-y-1 text-slate-300">Email
            <input className={input} value={user?.email ?? ''} disabled readOnly />
          </label>
          <label className="space-y-1 text-slate-300">Role
            <input className={input} value={user ? ROLE_LABEL[user.role] : ''} disabled readOnly />
          </label>
          <label className="space-y-1 text-slate-300">Last sign-in
            <input className={input} value={user?.lastLogin ? formatTimestamp(user.lastLogin) : '-'} disabled readOnly />
          </label>
        </div>
        <p className="text-[11px] text-slate-500">Email and role are managed by an administrator.</p>
        <button onClick={saveName} disabled={busy || !name.trim() || name.trim() === user?.name} className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40">
          Save name
        </button>
      </section>

      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">Change password</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1 text-slate-300">Current password
            <input className={input} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label className="space-y-1 text-slate-300">New password
            <input className={input} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} maxLength={72} />
          </label>
          <label className="space-y-1 text-slate-300">Confirm new password
            <input className={input} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} maxLength={72} />
          </label>
        </div>
        {passwordProblem && <p role="alert" className="text-[11px] text-amber-300">{passwordProblem}</p>}
        <button
          onClick={changePassword}
          disabled={busy || !current || next.length < 8 || next !== confirm}
          className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40"
        >
          Change password
        </button>
      </section>
    </div>
  );
};

// ------------------------------------------------------------------------------------------ detection

const TOP_FIELDS: { key: keyof Pick<DetectionSettings, 'arpFrequencyThresholdPerMin' | 'rapidChangeWindowSeconds' | 'rapidChangeMinChanges' | 'duplicateWindowSeconds' | 'correlationWindowMinutes' | 'dedupWindowMinutes' | 'updateIntervalSeconds' | 'mediumMin' | 'highMin' | 'criticalMin'>; label: string; hint: string; min: number; max: number }[] = [
  { key: 'arpFrequencyThresholdPerMin', label: 'ARP frequency threshold (frames/min per device)', hint: 'Rule 5 fires above this rate.', min: 1, max: 100000 },
  { key: 'rapidChangeWindowSeconds', label: 'Rapid-change window (seconds)', hint: 'Rule 6 looks for repeated MAC changes inside this window.', min: 1, max: 86400 },
  { key: 'rapidChangeMinChanges', label: 'Rapid-change minimum changes', hint: 'Number of changes that counts as rapid.', min: 2, max: 100 },
  { key: 'duplicateWindowSeconds', label: 'Duplicate-IP window (seconds)', hint: 'Rule 3: two MACs claiming one IP within this window.', min: 1, max: 86400 },
  { key: 'correlationWindowMinutes', label: 'Correlation window (minutes)', hint: 'Indicators inside this window merge into one alert.', min: 1, max: 1440 },
  { key: 'dedupWindowMinutes', label: 'Deduplication window (minutes)', hint: 'Repeats inside this window update the same alert.', min: 1, max: 1440 },
  { key: 'updateIntervalSeconds', label: 'Alert update throttle (seconds)', hint: 'Minimum time between updates of an unchanged alert.', min: 1, max: 3600 },
  { key: 'mediumMin', label: 'MEDIUM severity starts at risk', hint: 'Must be below the HIGH threshold.', min: 1, max: 99 },
  { key: 'highMin', label: 'HIGH severity starts at risk', hint: 'Must be below the CRITICAL threshold.', min: 1, max: 99 },
  { key: 'criticalMin', label: 'CRITICAL severity starts at risk', hint: 'Up to 100.', min: 1, max: 100 },
];

const WEIGHT_FIELDS: { key: keyof DetectionSettings['weights']; label: string }[] = [
  { key: 'ipMacChange', label: 'IP-MAC mapping change' },
  { key: 'gatewayMacChange', label: 'Gateway MAC change' },
  { key: 'unknownDevice', label: 'Unknown device' },
  { key: 'arpFrequency', label: 'ARP frequency anomaly' },
  { key: 'repeatedMapping', label: 'Rapid mapping changes' },
  { key: 'duplicateIp', label: 'Duplicate IP' },
  { key: 'multipleIndicators', label: 'Multiple independent indicators (bonus)' },
];

function problems(f: DetectionSettings): string[] {
  const e: string[] = [];
  TOP_FIELDS.forEach((t) => {
    const v = f[t.key];
    if (!Number.isInteger(v) || v < t.min || v > t.max) e.push(`${t.label}: enter a whole number between ${t.min} and ${t.max}.`);
  });
  WEIGHT_FIELDS.forEach((w) => {
    const v = f.weights[w.key];
    if (!Number.isInteger(v) || v < 0 || v > 100) e.push(`Weight "${w.label}" must be between 0 and 100.`);
  });
  if (!(f.mediumMin < f.highMin && f.highMin < f.criticalMin)) e.push('Severity thresholds must increase: MEDIUM < HIGH < CRITICAL.');
  return e;
}

const DetectionTab: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const canEdit = can(user?.role, 'settings:edit');
  const { data, loading, error, reload } = useAsync(() => settingsService.get(), []);
  const [form, setForm] = useState<DetectionSettings | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const patch = useMemo<DetectionSettingsPatch>(() => {
    if (!data || !form) return {};
    const p: DetectionSettingsPatch = {};
    (['analysisEnabled', 'unknownDeviceDetection', 'gatewayMonitoring'] as const).forEach((k) => {
      if (form[k] !== data[k]) p[k] = form[k];
    });
    TOP_FIELDS.forEach((t) => {
      if (form[t.key] !== data[t.key]) p[t.key] = form[t.key];
    });
    const w: Partial<DetectionSettings['weights']> = {};
    WEIGHT_FIELDS.forEach((f) => {
      if (form.weights[f.key] !== data.weights[f.key]) w[f.key] = form.weights[f.key];
    });
    if (Object.keys(w).length) p.weights = w;
    return p;
  }, [data, form]);

  if (loading && !data) return <TableSkeleton rows={5} />;
  if (error || !data || !form) return <ErrorState message={error ?? 'Settings could not be loaded.'} onRetry={reload} />;

  const issues = problems(form);
  const dirty = Object.keys(patch).length > 0;

  const save = async () => {
    if (issues.length || !dirty) return;
    setBusy(true);
    try {
      const saved = await settingsService.update(patch);
      setForm(saved);
      reload();
      addToast('success', 'Settings saved', 'Changes apply the next time monitoring starts.');
    } catch (e) {
      addToast('error', 'Could not save settings', toErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (key: 'analysisEnabled' | 'unknownDeviceDetection' | 'gatewayMonitoring', label: string, hint: string) => (
    <label className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
      <span>
        <span className="block text-xs font-semibold text-slate-200">{label}</span>
        <span className="block text-[11px] text-slate-500 mt-0.5">{hint}</span>
      </span>
      <input type="checkbox" className="mt-1 h-4 w-4 accent-cyan-500" checked={form[key]} disabled={!canEdit} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} />
    </label>
  );

  return (
    <div className="space-y-6">
      {!canEdit && <p className="text-[11px] text-slate-400">Read-only: only administrators can change detection settings.</p>}
      {data.monitoringActive && <p className="text-[11px] text-amber-300">Monitoring is running. Saved changes take effect the next time monitoring starts.</p>}

      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">Monitoring</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {toggle('analysisEnabled', 'ARP analysis', 'Master switch. Off: devices are still inventoried, but no alerts are raised.')}
          {toggle('unknownDeviceDetection', 'Unknown device detection', 'Alert when a device that is not trusted sends ARP traffic.')}
          {toggle('gatewayMonitoring', 'Gateway monitoring', 'Raise the gateway rule when the gateway IP appears with a different MAC.')}
        </div>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <dt className="text-slate-400">Gateway IP (backend configuration)</dt>
            <dd className="font-mono text-slate-100 mt-0.5">{data.gatewayIp || 'not set'}</dd>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <dt className="text-slate-400">Pre-authorized interface (backend configuration)</dt>
            <dd className="font-mono text-slate-100 mt-0.5">{data.configuredInterface || 'none: authorize one through the API'}</dd>
          </div>
        </dl>
      </section>

      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">Thresholds and windows</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {TOP_FIELDS.map((t) => {
            const pinned = t.key === 'arpFrequencyThresholdPerMin' && data.arpFrequencyPinnedByEnvironment;
            return (
              <label key={t.key} className="space-y-1 text-slate-300">
                {t.label}
                <input
                  className={input}
                  type="number"
                  min={t.min}
                  max={t.max}
                  value={Number.isFinite(form[t.key]) ? form[t.key] : ''}
                  disabled={!canEdit || pinned}
                  onChange={(e) => setForm({ ...form, [t.key]: e.target.value === '' ? NaN : Number(e.target.value) })}
                />
                <span className="block text-[10px] text-slate-500">{pinned ? 'Fixed by the ARP_FREQUENCY_THRESHOLD environment variable.' : t.hint}</span>
              </label>
            );
          })}
        </div>
      </section>

      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">Risk weights</h3>
        <p className="text-[11px] text-slate-500">Points added to an alert's risk score (capped at 100). A score prioritises review; it is not proof of an attack.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {WEIGHT_FIELDS.map((w) => (
            <label key={w.key} className="space-y-1 text-slate-300">
              {w.label}
              <input
                className={input}
                type="number"
                min={0}
                max={100}
                value={Number.isFinite(form.weights[w.key]) ? form.weights[w.key] : ''}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, weights: { ...form.weights, [w.key]: e.target.value === '' ? NaN : Number(e.target.value) } })}
              />
            </label>
          ))}
        </div>
      </section>

      {issues.length > 0 && (
        <ul role="alert" className="text-[11px] text-amber-300 space-y-1 list-disc list-inside">
          {issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}

      {canEdit && (
        <div className="flex gap-3">
          <button onClick={save} disabled={busy || issues.length > 0 || !dirty} className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40">
            {busy ? 'Saving...' : 'Save changes'}
          </button>
          <button onClick={() => setForm(data)} disabled={!dirty || busy} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 disabled:opacity-40">
            Discard
          </button>
        </div>
      )}
    </div>
  );
};

// ------------------------------------------------------------------------------------------ notifications

const NotificationsTab: React.FC = () => {
  const { wsState } = useRealtime();
  const { addToast } = useToast();
  const [browserOn, setBrowserOn] = useState(browserNotify.enabled());

  const toggleBrowser = async (on: boolean) => {
    const result = await browserNotify.setEnabled(on);
    setBrowserOn(result);
    if (on && !result) addToast('warning', 'Permission not granted', 'Allow notifications for this site in your browser settings to enable alerts.');
  };

  return (
    <div className="space-y-6">
      <section className={panel}>
        <h3 className="text-sm font-bold text-slate-100">How you are notified</h3>
        <ul className="space-y-3 text-xs">
          <li className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="font-semibold text-slate-200">In-app alerts</div>
            <p className="text-slate-400 mt-0.5">
              Alerts are pushed to this page in real time and stored in the notification centre. Admins and analysts are notified of MEDIUM and above.
            </p>
            <p className={`mt-1 font-mono text-[11px] ${wsState === 'CONNECTED' ? 'text-emerald-400' : 'text-amber-300'}`}>
              Real-time connection: {wsState === 'CONNECTED' ? 'connected' : env.useMockData ? 'demo mode' : 'unavailable, retrying'}
            </p>
          </li>
          <li className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-4">
            <div>
              <div className="font-semibold text-slate-200">Browser notifications</div>
              <p className="text-slate-400 mt-0.5">Show a desktop notification for HIGH and CRITICAL alerts while this tab is open. Stored on this device only.</p>
              {!browserNotify.supported() && <p className="text-amber-300 mt-1">This browser does not support notifications.</p>}
            </div>
            <input type="checkbox" aria-label="Browser notifications" className="mt-1 h-4 w-4 accent-cyan-500" checked={browserOn} disabled={!browserNotify.supported()} onChange={(e) => void toggleBrowser(e.target.checked)} />
          </li>
          <li className="p-3 rounded-xl bg-slate-950 border border-slate-800 opacity-70">
            <div className="font-semibold text-slate-200">Email notifications</div>
            <p className="text-slate-400 mt-0.5">Not available yet. Email delivery is not part of this version.</p>
          </li>
        </ul>
      </section>
    </div>
  );
};

// ------------------------------------------------------------------------------------------ appearance

const AppearanceTab: React.FC = () => {
  const { theme, setTheme } = useTheme();
  return (
    <section className={panel}>
      <h3 className="text-sm font-bold text-slate-100">Theme</h3>
      <div className="grid grid-cols-3 gap-3 text-xs" role="radiogroup" aria-label="Theme">
        {(['dark', 'light', 'system'] as const).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={theme === m}
            onClick={() => setTheme(m)}
            className={`py-3 rounded-xl font-semibold border capitalize transition-colors ${theme === m ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-900'}`}
          >
            {m}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-slate-500">Saved on this device.</p>
    </section>
  );
};

// ------------------------------------------------------------------------------------------ page

export const SettingsPage: React.FC = () => {
  const [params] = useSearchParams();
  const requested = params.get('tab') as Tab | null;
  const [tab, setTab] = useState<Tab>(requested && TABS.some((t) => t.id === requested) ? requested : 'account');
  useEffect(() => {
    if (requested && TABS.some((t) => t.id === requested)) setTab(requested);
  }, [requested]);

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-800/80">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100">Settings</h1>
        <p className="text-xs text-slate-400 mt-0.5">Account, detection rules, notifications and appearance.</p>
      </div>

      <div role="tablist" aria-label="Settings sections" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              tab === t.id ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'account' && <AccountTab />}
      {tab === 'detection' && <DetectionTab />}
      {tab === 'notifications' && <NotificationsTab />}
      {tab === 'appearance' && <AppearanceTab />}
    </div>
  );
};
