/**
 * Centralized same-origin API & stream URL helpers.
 *
 * Why: Hardcoding `http://localhost:8090` or `http://localhost:8554` breaks on
 * Mobile PWA, LAN devices, and Cloudflare Tunnel because `localhost` points to
 * the user's phone instead of the farm server.
 *
 * In dev/preview, Vite proxies `/ai-api`, `/cam-api`, and `/video_feed`.
 * In production, `rust_gateway` proxies the exact same paths.
 * Optional env overrides: VITE_AI_API_BASE, VITE_CAM_API_BASE.
 */

const trimSlash = (s: string) => s.replace(/\/+$/, '');

export const AI_API_BASE = trimSlash(
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_AI_API_BASE) || '/ai-api'
);

export const CAM_API_BASE = trimSlash(
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_CAM_API_BASE) || '/cam-api'
);

const joinPath = (base: string, path: string): string => {
  if (!path) return base;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};

export function aiUrl(path: string): string {
  return joinPath(AI_API_BASE, path);
}

export function camUrl(path: string): string {
  return joinPath(CAM_API_BASE, path);
}

export function videoFeedUrl(query?: string): string {
  const base = `${AI_API_BASE}/video_feed`;
  if (!query) return base;
  return `${base}${query.startsWith('?') ? '' : '?'}${query}`;
}
