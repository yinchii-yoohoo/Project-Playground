// App shell: settings, sign-in, theme switching, wake lock, drawers.
import { startLogin, handleRedirect, isSignedIn, signOut, redirectUri } from './auth.js';
import { createClient } from './spotify.js';
import { createDemoClient } from './demo.js';
import { createStore } from './player-store.js';
import { THEMES, DEFAULT_THEME } from './themes/index.js';

const SETTINGS_KEY = 'tt.settings';
const settings = Object.assign(
  { clientId: '', theme: DEFAULT_THEME, demo: false, wakeLock: true, lowFx: false },
  safeParse(localStorage.getItem(SETTINGS_KEY)),
);
function safeParse(s) { try { return JSON.parse(s) || {}; } catch { return {}; } }
function save() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }

const $ = (id) => document.getElementById(id);
let store = null;
let theme = null;
let tickTimer = null;
let unsubscribe = null;

/* ---------- toast & errors ---------- */
let toastTimer = null;
let lastToast = '';
function toast(msg) {
  if (msg === lastToast && $('toast').classList.contains('show')) return;
  lastToast = msg;
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4200);
}

function explain(e) {
  if (!e) return null;
  if (e.code === 'signed_out') return null;
  if (e.status === 404 && e.reason === 'NO_ACTIVE_DEVICE') return 'ยังไม่มีลำโพงที่กำลังเล่น ลองเลือกลำโพงก่อน';
  if (e.status === 404) return 'ไม่เจอลำโพงนี้แล้ว ลองกดรีเฟรชรายการลำโพง';
  if (e.status === 403 && e.reason === 'PREMIUM_REQUIRED') return 'คำสั่งนี้ต้องใช้บัญชี Spotify Premium';
  if (e.status === 403) return 'Spotify ไม่ยอมรับคำสั่งนี้ ถ้าเพิ่งสร้างแอป ให้เช็กว่าเพิ่มอีเมลบัญชีคุณใน User Management แล้ว';
  if (e.status === 429) return 'Spotify ขอให้รอสักครู่ แล้วจะลองใหม่เอง';
  if (e.status >= 500) return 'Spotify ขัดข้องชั่วคราว';
  if (e instanceof TypeError) return 'เชื่อมต่ออินเทอร์เน็ตไม่ได้';
  return e.message || 'เกิดข้อผิดพลาด';
}
function onError(e) {
  if (e && e.code === 'signed_out') { showSetup(true); return; }
  const m = explain(e);
  if (m) toast(m);
}

/* ---------- theme ---------- */
function applyTheme(id) {
  const def = THEMES.find((t) => t.id === id && t.load) || THEMES.find((t) => t.id === DEFAULT_THEME);
  if (theme) { theme.unmount(); theme = null; }
  $('theme-css').href = def.css;
  theme = def.load();
  theme.mount($('theme-root'), {
    controls: {
      togglePlay: () => store && store.togglePlay(),
      next: () => store && store.next(),
      previous: () => store && store.previous(),
      seek: (ms) => store && store.seek(ms),
      setVolume: (v) => store && store.setVolume(v),
    },
    openDevices,
    openSettings: () => openDrawer('drawer-settings'),
  });
  if (store) theme.update(store.state);
  settings.theme = def.id;
  save();
  renderThemeList();
}

function renderThemeList() {
  const list = $('theme-list');
  list.innerHTML = '';
  for (const t of THEMES) {
    const b = document.createElement('button');
    b.className = 'row-btn' + (t.id === settings.theme ? ' active' : '');
    b.disabled = !!t.comingSoon;
    b.innerHTML = `<span>${t.label}<small>${t.hint}</small></span><span class="tag">${t.comingSoon ? 'เร็ว ๆ นี้' : t.id === settings.theme ? 'ใช้อยู่' : ''}</span>`;
    if (!t.comingSoon) b.addEventListener('click', () => applyTheme(t.id));
    list.appendChild(b);
  }
}

/* ---------- data source ---------- */
function startStore() {
  if (store) store.stop();
  if (unsubscribe) unsubscribe();
  const client = settings.demo ? createDemoClient() : createClient(settings.clientId);
  store = createStore(client, { onError });
  unsubscribe = store.subscribe((s) => theme && theme.update(s));
  store.start();
  $('demo-badge').hidden = !settings.demo;

  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    if (!document.hidden && theme && store) theme.tick(store.positionNow());
  }, 250);
}

function showSetup(show) {
  $('setup').hidden = !show;
  if (show) $('setup-client-id').value = settings.clientId;
}

async function connect(clientId) {
  clientId = (clientId || '').trim();
  if (!/^[0-9a-f]{32}$/i.test(clientId)) { toast('Client ID ควรเป็นตัวอักษร 32 ตัว ก๊อปมาจากหน้า Spotify Developer'); return; }
  settings.clientId = clientId;
  settings.demo = false;
  save();
  try { await startLogin(clientId); } catch (e) { toast(e.message); }
}

/* ---------- drawers ---------- */
function openDrawer(id) {
  document.querySelectorAll('.drawer').forEach((d) => d.classList.toggle('open', d.id === id));
  $('scrim').classList.add('open');
  if (id === 'drawer-settings') syncSettingsForm();
}
function closeDrawers() {
  document.querySelectorAll('.drawer').forEach((d) => d.classList.remove('open'));
  $('scrim').classList.remove('open');
}

const DEVICE_ICON = '<svg viewBox="0 0 24 24"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>';

async function openDevices() {
  openDrawer('drawer-devices');
  const list = $('device-list');
  list.innerHTML = '<p class="note">กำลังค้นหาลำโพง…</p>';
  if (!store) return;
  try {
    const devices = await store.getDevices();
    list.innerHTML = '';
    if (!devices.length) {
      list.innerHTML = '<p class="note">ยังไม่เจอลำโพงที่พร้อมใช้งาน</p>';
      return;
    }
    for (const d of devices) {
      const b = document.createElement('button');
      b.className = 'row-btn' + (d.is_active ? ' active' : '');
      b.disabled = !!d.is_restricted;
      const left = document.createElement('span');
      left.className = 'left';
      left.innerHTML = DEVICE_ICON;
      const name = document.createElement('span');
      name.textContent = d.name;
      const sub = document.createElement('small');
      sub.textContent = d.type + (d.is_restricted ? ' · ควบคุมจากที่นี่ไม่ได้' : '');
      name.appendChild(sub);
      left.appendChild(name);
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = d.is_active ? 'กำลังเล่น' : '';
      b.append(left, tag);
      b.addEventListener('click', async () => {
        await store.transfer(d.id);
        closeDrawers();
      });
      list.appendChild(b);
    }
  } catch (e) {
    list.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = explain(e) || 'โหลดรายการลำโพงไม่ได้';
    list.appendChild(p);
  }
}

function syncSettingsForm() {
  $('opt-client-id').value = settings.clientId;
  $('opt-wakelock').checked = settings.wakeLock;
  $('opt-lowfx').checked = settings.lowFx;
  $('opt-demo').checked = settings.demo;
  $('opt-status').textContent = settings.demo
    ? 'ตอนนี้อยู่ในโหมดตัวอย่าง'
    : isSignedIn() ? 'เชื่อมต่อ Spotify แล้ว' : 'ยังไม่ได้เชื่อมต่อ Spotify';
}

/* ---------- wake lock & idle ---------- */
let wakeLock = null;
async function updateWakeLock() {
  try {
    if (settings.wakeLock && !document.hidden && 'wakeLock' in navigator) {
      if (!wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { /* not allowed until the user taps once; retried on next tap */ }
}

let idleTimer = null;
function wake() {
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!document.querySelector('.drawer.open') && $('setup').hidden) document.body.classList.add('idle');
  }, 5000);
}

/* ---------- wire up ---------- */
function wire() {
  document.querySelectorAll('.redirect-uri').forEach((el) => { el.textContent = redirectUri(); });
  document.querySelectorAll('[data-copy-redirect]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(redirectUri()); toast('ก๊อปแล้ว'); } catch { toast(redirectUri()); }
  }));

  $('btn-settings').addEventListener('click', () => openDrawer('drawer-settings'));
  $('btn-fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => toast('เบราว์เซอร์นี้ไม่ให้เต็มจอ ลองกด F11'));
  });
  $('scrim').addEventListener('click', closeDrawers);
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeDrawers));
  $('devices-refresh').addEventListener('click', openDevices);

  $('setup-connect').addEventListener('click', () => connect($('setup-client-id').value));
  $('setup-demo').addEventListener('click', () => { settings.demo = true; save(); showSetup(false); startStore(); });
  $('opt-connect').addEventListener('click', () => connect($('opt-client-id').value));
  $('opt-signout').addEventListener('click', () => {
    signOut();
    closeDrawers();
    if (!settings.demo) { if (store) store.stop(); showSetup(true); }
    syncSettingsForm();
  });
  $('opt-wakelock').addEventListener('change', (e) => { settings.wakeLock = e.target.checked; save(); updateWakeLock(); });
  $('opt-lowfx').addEventListener('change', (e) => { settings.lowFx = e.target.checked; save(); document.body.classList.toggle('lowfx', settings.lowFx); });
  $('opt-demo').addEventListener('change', (e) => {
    settings.demo = e.target.checked;
    save();
    if (!settings.demo && !isSignedIn()) { if (store) store.stop(); closeDrawers(); showSetup(true); return; }
    startStore();
    syncSettingsForm();
  });

  for (const ev of ['pointerdown', 'pointermove', 'keydown']) {
    document.addEventListener(ev, () => { wake(); updateWakeLock(); }, { passive: true });
  }
  document.addEventListener('visibilitychange', updateWakeLock);

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input')) return;
    if (e.key === 'Escape') closeDrawers();
    if (!store) return;
    if (e.code === 'Space') { e.preventDefault(); store.togglePlay(); }
    if (e.key === 'ArrowRight') store.next();
    if (e.key === 'ArrowLeft') store.previous();
  });
}

async function boot() {
  document.body.classList.toggle('lowfx', settings.lowFx);
  wire();
  applyTheme(settings.theme);

  if (settings.clientId) {
    const result = await handleRedirect(settings.clientId);
    if (result && result.startsWith('error:')) {
      const why = result.slice(6);
      toast(why === 'access_denied' ? 'ยกเลิกการเชื่อมต่อ Spotify แล้ว' : 'เชื่อมต่อ Spotify ไม่สำเร็จ: ' + why);
    }
  }

  if (settings.demo || (settings.clientId && isSignedIn())) {
    startStore();
  } else {
    showSetup(true);
  }
  wake();
  updateWakeLock();
}

boot();
