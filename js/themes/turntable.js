// Theme: high-end retro turntable.
// A theme only draws. It gets state from the store and calls ctx.controls.

const DECK_W = 1000;
const DECK_H = 780;

// Tonearm angles in degrees (0 = resting straight down on its post).
const ARM_REST = 0;
const ARM_OUTER = 25.7; // stylus on the first groove (radius ~290 of 300)
const ARM_INNER = 42; // stylus near the label at the end of the side (radius ~140)

const TONEARM_SVG = `
<svg class="tt-arm-svg" viewBox="-80 -170 160 760" width="160" height="760" aria-hidden="true">
  <defs>
    <linearGradient id="ttChrome" x1="0" x2="1">
      <stop offset="0" stop-color="#8d9196"/><stop offset=".35" stop-color="#f4f5f6"/>
      <stop offset=".55" stop-color="#c3c6ca"/><stop offset="1" stop-color="#6c7075"/>
    </linearGradient>
    <linearGradient id="ttWeight" x1="0" x2="1">
      <stop offset="0" stop-color="#1b1c1e"/><stop offset=".45" stop-color="#4a4c50"/><stop offset="1" stop-color="#141516"/>
    </linearGradient>
    <linearGradient id="ttShell" x1="0" x2="1">
      <stop offset="0" stop-color="#26272a"/><stop offset=".5" stop-color="#55575c"/><stop offset="1" stop-color="#1c1d1f"/>
    </linearGradient>
  </defs>
  <!-- counterweight -->
  <rect x="-25" y="-150" width="50" height="78" rx="9" fill="url(#ttWeight)"/>
  <g stroke="#000" stroke-opacity=".45" stroke-width="1.5">
    <line x1="-25" y1="-134" x2="25" y2="-134"/><line x1="-25" y1="-122" x2="25" y2="-122"/>
    <line x1="-25" y1="-110" x2="25" y2="-110"/>
  </g>
  <rect x="-27" y="-82" width="54" height="10" rx="3" fill="url(#ttChrome)"/>
  <!-- shaft with S bend -->
  <path d="M0 -72 L0 330 C0 395 -36 410 -36 470 L-36 492" fill="none" stroke="#2b2c2f" stroke-width="15" stroke-linecap="round" opacity=".55" transform="translate(5 6)"/>
  <path d="M0 -72 L0 330 C0 395 -36 410 -36 470 L-36 492" fill="none" stroke="url(#ttChrome)" stroke-width="12" stroke-linecap="round"/>
  <!-- headshell -->
  <g transform="translate(-36 492) rotate(22)">
    <path d="M-16 0 H16 L19 58 H-19 Z" fill="url(#ttShell)" stroke="#000" stroke-opacity=".35"/>
    <rect x="-12" y="24" width="24" height="26" rx="2" fill="#141414"/>
    <rect x="-3" y="48" width="6" height="8" fill="#c9a24a"/>
    <path d="M16 6 q24 2 26 22" fill="none" stroke="url(#ttChrome)" stroke-width="4" stroke-linecap="round"/>
  </g>
  <!-- pivot / gimbal -->
  <circle r="40" fill="#121314" stroke="url(#ttChrome)" stroke-width="5"/>
  <circle r="22" fill="url(#ttChrome)"/>
  <circle r="7" fill="#2a2b2e"/>
</svg>`;

const TEMPLATE = `
<div class="tt-room">
  <div class="tt-ambient" aria-hidden="true"></div>
  <div class="tt-stage">
    <div class="tt-deck-box">
      <div class="tt-deck">
        <div class="tt-plate">
          <div class="tt-brand">TT&#8209;33 <span>DIRECT DRIVE &middot; HIGH FIDELITY</span></div>

          <div class="tt-platter">
            <div class="tt-strobe" aria-hidden="true"></div>
            <div class="tt-spin">
              <div class="tt-vinyl"></div>
              <div class="tt-label"><div class="tt-label-art"></div><div class="tt-label-ring"></div></div>
              <div class="tt-spindle"></div>
            </div>
            <div class="tt-sheen" aria-hidden="true"></div>
          </div>

          <div class="tt-armbase" aria-hidden="true"></div>
          <div class="tt-armrest" aria-hidden="true"></div>
          <div class="tt-arm">${TONEARM_SVG}</div>

          <div class="tt-panel">
            <button class="tt-btn tt-start" data-act="toggle" aria-label="เล่น / หยุด">
              <span class="tt-btn-face">START&nbsp;&middot;&nbsp;STOP</span>
            </button>
            <button class="tt-btn tt-small" data-act="prev" aria-label="เพลงก่อนหน้า"><span class="tt-btn-face"><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></span></button>
            <button class="tt-btn tt-small" data-act="next" aria-label="เพลงถัดไป"><span class="tt-btn-face"><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg></span></button>
            <div class="tt-speed"><i class="tt-lamp"></i><span>33</span><span class="dim">45</span></div>
          </div>

          <div class="tt-fader" title="ระดับเสียง">
            <div class="tt-fader-scale"><span>+</span><span>0</span><span>&minus;</span></div>
            <input class="tt-volume" type="range" min="0" max="100" step="1" aria-label="ระดับเสียง">
            <div class="tt-fader-label">VOLUME</div>
          </div>

          <div class="tt-pilot"><i></i>POWER</div>
        </div>
      </div>
    </div>

    <section class="tt-info">
      <div class="tt-eyebrow">NOW PLAYING</div>
      <h1 class="tt-title">&nbsp;</h1>
      <div class="tt-artist">&nbsp;</div>
      <div class="tt-album">&nbsp;</div>

      <div class="tt-progress" role="slider" aria-label="ตำแหน่งเพลง" tabindex="0">
        <div class="tt-progress-track"><div class="tt-progress-fill"></div><div class="tt-progress-knob"></div></div>
        <div class="tt-times"><span class="tt-elapsed">0:00</span><span class="tt-total">0:00</span></div>
      </div>

      <div class="tt-transport">
        <button class="tt-round" data-act="prev" aria-label="เพลงก่อนหน้า">
          <svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>
        </button>
        <button class="tt-round tt-big" data-act="toggle" aria-label="เล่น / หยุด">
          <svg class="i-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          <svg class="i-pause" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>
        </button>
        <button class="tt-round" data-act="next" aria-label="เพลงถัดไป">
          <svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>
        </button>
      </div>

      <button class="tt-device" data-act="devices">
        <svg viewBox="0 0 24 24"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>
        <span class="tt-device-name">เลือกลำโพง</span>
        <span class="tt-caret">&#9662;</span>
      </button>

      <div class="tt-message" hidden></div>
    </section>
  </div>
</div>`;

function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// Average colour of the cover, used to tint the room. Needs CORS on the image
// (Spotify's image CDN allows it); falls back silently if not.
function averageColor(img) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 12, 12);
    const d = g.getImageData(0, 0, 12, 12).data;
    let r = 0, gr = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const max = Math.max(d[i], d[i + 1], d[i + 2]);
      const min = Math.min(d[i], d[i + 1], d[i + 2]);
      const w = 1 + (max - min) / 32; // favour saturated pixels
      r += d[i] * w; gr += d[i + 1] * w; b += d[i + 2] * w; n += w;
    }
    return [r / n, gr / n, b / n].map(Math.round);
  } catch {
    return null;
  }
}

export default {
  id: 'turntable',
  name: 'Turntable',
  nameTh: 'เครื่องเล่นแผ่นเสียง',

  mount(root, ctx) {
    this.ctx = ctx;
    root.innerHTML = TEMPLATE;
    this.root = root;
    const $ = (s) => root.querySelector(s);
    this.el = {
      room: $('.tt-room'),
      deckBox: $('.tt-deck-box'),
      deck: $('.tt-deck'),
      spin: $('.tt-spin'),
      art: $('.tt-label-art'),
      arm: $('.tt-arm'),
      title: $('.tt-title'),
      artist: $('.tt-artist'),
      album: $('.tt-album'),
      progress: $('.tt-progress'),
      fill: $('.tt-progress-fill'),
      knob: $('.tt-progress-knob'),
      elapsed: $('.tt-elapsed'),
      total: $('.tt-total'),
      deviceName: $('.tt-device-name'),
      volume: $('.tt-volume'),
      message: $('.tt-message'),
    };
    this.trackId = null;
    this.lastArm = null;
    this.lastPct = -1;

    this.onClick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'toggle') ctx.controls.togglePlay();
      else if (act === 'next') ctx.controls.next();
      else if (act === 'prev') ctx.controls.previous();
      else if (act === 'devices') ctx.openDevices();
    };
    root.addEventListener('click', this.onClick);

    // Seek by tapping or dragging on the progress bar.
    const seekFrom = (clientX) => {
      const r = this.el.progress.getBoundingClientRect();
      const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      return pct;
    };
    this.onPointerDown = (e) => {
      const st = this.state;
      if (!st || !st.track) return;
      this.el.progress.setPointerCapture(e.pointerId);
      this.dragging = true;
      const move = (ev) => this.paintProgress(seekFrom(ev.clientX) * st.track.durationMs, st.track.durationMs);
      const up = (ev) => {
        this.dragging = false;
        this.el.progress.removeEventListener('pointermove', move);
        this.el.progress.removeEventListener('pointerup', up);
        this.el.progress.removeEventListener('pointercancel', up);
        if (ev.type === 'pointerup') ctx.controls.seek(seekFrom(ev.clientX) * st.track.durationMs);
      };
      move(e);
      this.el.progress.addEventListener('pointermove', move);
      this.el.progress.addEventListener('pointerup', up);
      this.el.progress.addEventListener('pointercancel', up);
    };
    this.el.progress.addEventListener('pointerdown', this.onPointerDown);

    // Volume: send at most every 250 ms while dragging, and once on release.
    let volTimer = null;
    this.onVolume = () => {
      this.volumeTouchedAt = performance.now();
      clearTimeout(volTimer);
      volTimer = setTimeout(() => ctx.controls.setVolume(Number(this.el.volume.value)), 250);
    };
    this.el.volume.addEventListener('input', this.onVolume);

    this.onResize = () => this.fit();
    window.addEventListener('resize', this.onResize);
    this.fit();
  },

  // Scale the fixed-size deck drawing to the screen once per resize.
  fit() {
    const box = this.el.deckBox;
    const landscape = window.innerWidth >= window.innerHeight * 1.05;
    this.el.room.classList.toggle('is-portrait', !landscape);
    const maxW = landscape ? window.innerWidth * 0.62 : window.innerWidth * 0.94;
    const maxH = landscape ? window.innerHeight * 0.9 : window.innerHeight * 0.56;
    const s = Math.min(maxW / DECK_W, maxH / DECK_H);
    box.style.width = DECK_W * s + 'px';
    box.style.height = DECK_H * s + 'px';
    this.el.deck.style.transform = `scale(${s})`;
  },

  update(state) {
    this.state = state;
    const { el } = this;
    const playing = state.status === 'playing';
    el.room.classList.toggle('is-playing', playing);
    el.room.dataset.status = state.status;

    const t = state.track;
    if (t && t.id !== this.trackId) {
      this.trackId = t.id;
      el.title.textContent = t.title || '';
      el.artist.textContent = t.artist || '';
      el.album.textContent = t.album || '';
      el.total.textContent = fmt(t.durationMs);
      this.setArt(t.artUrl);
    } else if (!t && this.trackId !== null) {
      this.trackId = null;
      el.title.textContent = '';
      el.artist.textContent = '';
      el.album.textContent = '';
      el.total.textContent = '0:00';
      this.setArt('');
    }

    el.deviceName.textContent = state.device ? state.device.name : 'เลือกลำโพง';
    const vol = state.device && state.device.supportsVolume ? state.device.volume : null;
    el.volume.disabled = vol === null;
    // Don't fight the finger while the user is moving the fader.
    if (vol !== null && !(performance.now() - (this.volumeTouchedAt || 0) < 2500)) el.volume.value = vol;

    let msg = '';
    if (state.status === 'no-device') msg = 'ยังไม่มีเพลงเล่นอยู่ เปิดเพลงจากมือถือไปที่ลำโพง Google Home ก่อน แล้วหน้านี้จะควบคุมต่อได้ทันที';
    else if (state.status === 'idle') msg = 'ลำโพงพร้อมแล้ว กด START เพื่อเล่นต่อ';
    else if (state.status === 'loading') msg = 'กำลังเชื่อมต่อ Spotify…';
    el.message.textContent = msg;
    el.message.hidden = !msg;
  },

  setArt(url) {
    const { el } = this;
    if (!url) {
      el.art.style.backgroundImage = '';
      el.room.style.removeProperty('--accent');
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (this.state && this.state.track && this.state.track.artUrl !== url) return;
      el.art.style.backgroundImage = `url("${url}")`;
      const c = averageColor(img);
      if (c) el.room.style.setProperty('--accent', `${c[0]} ${c[1]} ${c[2]}`);
    };
    img.onerror = () => { el.art.style.backgroundImage = `url("${url}")`; };
    img.src = url;
  },

  paintProgress(pos, dur) {
    const pct = dur ? Math.min(1, pos / dur) : 0;
    this.el.fill.style.transform = `scaleX(${pct})`;
    this.el.knob.style.left = (pct * 100).toFixed(2) + '%';
    this.el.elapsed.textContent = fmt(pos);
    return pct;
  },

  // Called a few times a second by the app with the interpolated position.
  tick(pos) {
    const st = this.state;
    if (!st) return;
    const dur = st.track ? st.track.durationMs : 0;
    const pct = this.dragging ? this.lastPct : this.paintProgress(pos, dur);
    if (!this.dragging) this.lastPct = pct;

    const onRecord = st.track && (st.status === 'playing' || st.status === 'paused');
    const angle = onRecord ? ARM_OUTER + (ARM_INNER - ARM_OUTER) * pct : ARM_REST;
    // Only touch the DOM when the arm actually moves a visible amount.
    if (this.lastArm === null || Math.abs(angle - this.lastArm) > 0.15) {
      this.lastArm = angle;
      this.el.arm.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    }
  },

  unmount() {
    window.removeEventListener('resize', this.onResize);
    this.root.removeEventListener('click', this.onClick);
    this.root.innerHTML = '';
  },
};
