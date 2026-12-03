/** Resolves "/ws" (used behind a reverse proxy) into an absolute ws:// or wss:// URL for the STOMP client. */
export function resolveWsUrl(value: string, location: { protocol: string; host: string }): string {
  if (value.startsWith('/')) {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    return `${scheme}://${location.host}${value}`;
  }
  return value;
}
