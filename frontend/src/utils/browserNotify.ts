const KEY = 'arpshield_browser_notifications';

export const browserNotify = {
  supported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  /** The user's own preference (stored on this device only). */
  enabled(): boolean {
    return this.supported() && localStorage.getItem(KEY) === 'true' && Notification.permission === 'granted';
  },

  /** Turning it on asks the browser for permission; returns the resulting state. */
  async setEnabled(on: boolean): Promise<boolean> {
    if (!this.supported()) return false;
    if (!on) {
      localStorage.setItem(KEY, 'false');
      return false;
    }
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    const granted = permission === 'granted';
    localStorage.setItem(KEY, String(granted));
    return granted;
  },

  show(title: string, body: string) {
    if (!this.enabled()) return;
    try {
      new Notification(title, { body });
    } catch {
      /* some browsers throw outside a secure context; the in-app toast still shows */
    }
  },
};
