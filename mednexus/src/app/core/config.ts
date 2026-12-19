export interface AppConfig {
  /** Static demo (GitHub Pages): the API is emulated in the browser, see src/app/demo. */
  demo: boolean;
  apiUrl: string;
  reverb: { key: string; host: string; port: number; scheme: 'http' | 'https' };
}

interface RawConfig {
  demo?: boolean;
  apiUrl?: string;
  reverb?: { key?: string; host?: string; port?: number; scheme?: string };
}

/** Reads public/config.js (window.__MEDNEXUS_CONFIG__) with sensible defaults. */
export function loadConfig(): AppConfig {
  const raw = ((globalThis as { __MEDNEXUS_CONFIG__?: RawConfig }).__MEDNEXUS_CONFIG__ ?? {}) as RawConfig;
  const loc = globalThis.location;
  const scheme = (raw.reverb?.scheme || loc?.protocol.replace(':', '') || 'http') as 'http' | 'https';
  const defaultPort = Number(loc?.port) || (scheme === 'https' ? 443 : 80);
  return {
    demo: raw.demo === true,
    apiUrl: (raw.apiUrl || '/api').replace(/\/$/, ''),
    reverb: {
      key: raw.reverb?.key || 'mednexus-key',
      host: raw.reverb?.host || loc?.hostname || 'localhost',
      port: Number(raw.reverb?.port) || defaultPort,
      scheme,
    },
  };
}

export const APP_CONFIG = loadConfig();
