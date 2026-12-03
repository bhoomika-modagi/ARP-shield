import { resolveWsUrl } from './wsUrl';

/** Central place for environment-driven configuration. */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  wsUrl: resolveWsUrl(import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws', window.location),
  /** When true the UI runs on built-in DEMO data and never talks to the backend. */
  useMockData: (import.meta.env.VITE_USE_MOCK_DATA ?? 'true') === 'true',
};
