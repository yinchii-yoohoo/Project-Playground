// In-memory stand-in for the Spotify client, so the look can be tried
// before Spotify is set up. Same method names as createClient().

function art(c1, c2, c3, mark) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/>
    </linearGradient></defs>
    <rect width="300" height="300" fill="url(#g)"/>
    <circle cx="210" cy="95" r="58" fill="#fff" opacity=".18"/>
    <path d="M0 230 Q75 170 150 220 T300 205 V300 H0Z" fill="#000" opacity=".22"/>
    <text x="24" y="270" font-family="Georgia,serif" font-size="34" fill="#fff" opacity=".9">${mark}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const TRACKS = [
  { id: 'd1', name: 'Midnight in Sukhumvit', artists: [{ name: 'The Late Shift' }], album: { name: 'Neon & Rain', images: [{ url: art('#ff7a59', '#b2365f', '#2a1748', 'N&R') }] }, duration_ms: 214000 },
  { id: 'd2', name: 'Warm Static', artists: [{ name: 'Velvet Needle' }], album: { name: 'Side B Sessions', images: [{ url: art('#f2c14e', '#d9822b', '#5b2a12', 'B') }] }, duration_ms: 187000 },
  { id: 'd3', name: 'Blue Hour Drive', artists: [{ name: 'Coastline Radio' }], album: { name: 'Long Way Home', images: [{ url: art('#7fd1c7', '#2f6f8f', '#14213d', 'LWH') }] }, duration_ms: 246000 },
];

const DEVICES = [
  { id: 'demo-living', name: 'Living Room speaker', type: 'Speaker', is_active: true, volume_percent: 45, supports_volume: true },
  { id: 'demo-bed', name: 'Bedroom display', type: 'Speaker', is_active: false, volume_percent: 30, supports_volume: true },
];

export function createDemoClient() {
  let index = 0;
  let playing = true;
  let base = 52000;
  let since = Date.now();
  let device = DEVICES[0];

  const position = () => {
    const p = base + (playing ? Date.now() - since : 0);
    const dur = TRACKS[index].duration_ms;
    if (p >= dur) { index = (index + 1) % TRACKS.length; base = 0; since = Date.now(); return 0; }
    return p;
  };
  const setPos = (ms) => { base = ms; since = Date.now(); };
  const wait = () => new Promise((r) => setTimeout(r, 120));

  return {
    demo: true,
    async getPlayback() {
      const p = position();
      return { is_playing: playing, progress_ms: p, item: TRACKS[index], device, shuffle_state: false, repeat_state: 'off', currently_playing_type: 'track' };
    },
    async getDevices() { await wait(); return DEVICES.map((d) => ({ ...d, is_active: d.id === device.id })); },
    async play() { setPos(position()); playing = true; },
    async pause() { setPos(position()); playing = false; },
    async next() { index = (index + 1) % TRACKS.length; setPos(0); },
    async previous() { if (position() > 3000) setPos(0); else { index = (index + TRACKS.length - 1) % TRACKS.length; setPos(0); } },
    async seek(ms) { setPos(ms); },
    async setVolume(pct) { device = { ...device, volume_percent: pct }; },
    async transfer(id) { device = DEVICES.find((d) => d.id === id) || device; playing = true; setPos(position()); },
  };
}
