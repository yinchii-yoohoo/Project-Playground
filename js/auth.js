// Spotify sign-in with Authorization Code + PKCE.
// No client secret is used or stored: the Client ID is public by design.

const TOKEN_KEY = 'tt.token';
const VERIFIER_KEY = 'tt.pkce.verifier';
const STATE_KEY = 'tt.pkce.state';

export const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
];

// The redirect URI must match the one registered in the Spotify dashboard
// exactly. We always use the page's folder URL, without "index.html".
export function redirectUri() {
  const path = location.pathname.replace(/index\.html$/, '');
  return location.origin + path;
}

function randomString(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (const b of bytes) out += chars[b % chars.length];
  return out;
}

function base64url(buffer) {
  let s = '';
  for (const b of new Uint8Array(buffer)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function startLogin(clientId) {
  if (!window.isSecureContext || !crypto.subtle) {
    throw new Error('ต้องเปิดผ่าน https:// เท่านั้น (Spotify ไม่ยอมให้ล็อกอินจากหน้าเว็บที่ไม่ปลอดภัย)');
  }
  const verifier = randomString(64);
  const state = randomString(16);
  const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    redirect_uri: redirectUri(),
    state,
  });
  location.assign('https://accounts.spotify.com/authorize?' + params.toString());
}

function saveToken(json, previous) {
  const token = {
    access_token: json.access_token,
    // Spotify may or may not rotate the refresh token; keep the old one if not.
    refresh_token: json.refresh_token || (previous && previous.refresh_token),
    expires_at: Date.now() + (json.expires_in || 3600) * 1000,
  };
  localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
  return token;
}

function loadToken() {
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY)); } catch { return null; }
}

export function isSignedIn() {
  const t = loadToken();
  return !!(t && t.refresh_token);
}

export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
}

async function tokenRequest(body) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error_description || json.error || ('token error ' + res.status));
    err.code = json.error;
    throw err;
  }
  return json;
}

// Call once on page load. Returns 'signed-in', 'error:<message>' or null.
export async function handleRedirect(clientId) {
  const url = new URL(location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const state = url.searchParams.get('state');
  if (!code && !error) return null;

  const clean = () => history.replaceState(null, '', redirectUri());
  const expected = sessionStorage.getItem(STATE_KEY);
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);

  if (error) { clean(); return 'error:' + error; }
  if (!expected || state !== expected || !verifier) { clean(); return 'error:state_mismatch'; }

  try {
    const json = await tokenRequest({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: clientId,
      code_verifier: verifier,
    });
    saveToken(json, null);
    clean();
    return 'signed-in';
  } catch (e) {
    clean();
    return 'error:' + e.message;
  }
}

let refreshing = null;

export async function getAccessToken(clientId, { force = false } = {}) {
  const token = loadToken();
  if (!token || !token.refresh_token) throw Object.assign(new Error('signed out'), { code: 'signed_out' });
  if (!force && token.access_token && token.expires_at - 60_000 > Date.now()) return token.access_token;

  if (!refreshing) {
    refreshing = tokenRequest({
      grant_type: 'refresh_token',
      refresh_token: token.refresh_token,
      client_id: clientId,
    })
      .then((json) => saveToken(json, token).access_token)
      .catch((e) => {
        if (e.code === 'invalid_grant') signOut();
        throw Object.assign(e, { code: e.code === 'invalid_grant' ? 'signed_out' : e.code });
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}
