// Thin Spotify Web API client: only the player endpoints this app needs.
import { getAccessToken } from './auth.js';

const BASE = 'https://api.spotify.com/v1';

export class SpotifyError extends Error {
  constructor(message, { status, reason, retryAfter } = {}) {
    super(message);
    this.status = status;
    this.reason = reason;
    this.retryAfter = retryAfter;
  }
}

export function createClient(clientId) {
  async function request(path, { method = 'GET', query, body } = {}, retried = false) {
    const token = await getAccessToken(clientId, { force: retried });
    const url = new URL(BASE + path);
    if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) url.searchParams.set(k, v);

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 401 && !retried) return request(path, { method, query, body }, true);
    if (res.status === 204) return null;

    const text = await res.text();
    let json = null;
    if (text) { try { json = JSON.parse(text); } catch { json = null; } }

    if (!res.ok) {
      const err = (json && json.error) || {};
      throw new SpotifyError(err.message || ('Spotify ' + res.status), {
        status: res.status,
        reason: err.reason,
        retryAfter: Number(res.headers.get('Retry-After')) || undefined,
      });
    }
    return json;
  }

  return {
    // Full playback state (track, progress, device). null when nothing is active.
    getPlayback: () => request('/me/player', { query: { additional_types: 'episode' } }),
    getDevices: () => request('/me/player/devices').then((r) => (r && r.devices) || []),
    play: (deviceId) => request('/me/player/play', { method: 'PUT', query: { device_id: deviceId } }),
    pause: (deviceId) => request('/me/player/pause', { method: 'PUT', query: { device_id: deviceId } }),
    next: (deviceId) => request('/me/player/next', { method: 'POST', query: { device_id: deviceId } }),
    previous: (deviceId) => request('/me/player/previous', { method: 'POST', query: { device_id: deviceId } }),
    seek: (ms, deviceId) => request('/me/player/seek', { method: 'PUT', query: { position_ms: Math.round(ms), device_id: deviceId } }),
    setVolume: (pct, deviceId) => request('/me/player/volume', { method: 'PUT', query: { volume_percent: Math.round(pct), device_id: deviceId } }),
    transfer: (deviceId, play = true) => request('/me/player', { method: 'PUT', body: { device_ids: [deviceId], play } }),
  };
}
