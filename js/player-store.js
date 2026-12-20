// Data layer: polls Spotify, keeps one normalized state object, and exposes
// controls. Themes only read this state; they never call Spotify directly.

const POLL = { playing: 3000, paused: 6000, idle: 10000, hidden: 30000 };

function normalize(pb) {
  if (!pb || !pb.item) {
    return {
      status: pb && pb.device ? 'idle' : 'no-device',
      track: null,
      progressMs: 0,
      device: pb && pb.device ? normDevice(pb.device) : null,
    };
  }
  const it = pb.item;
  const isEpisode = it.type === 'episode' || pb.currently_playing_type === 'episode';
  const images = (isEpisode ? (it.images || (it.show && it.show.images)) : (it.album && it.album.images)) || [];
  // Spotify lists images largest first; ~300 px is plenty for the label.
  const pick = images.find((i) => i.width && i.width <= 320) || images[images.length > 1 ? 1 : 0] || images[0];
  return {
    status: pb.is_playing ? 'playing' : 'paused',
    track: {
      id: it.id || it.uri || it.name,
      title: it.name,
      artist: isEpisode ? (it.show && it.show.name) || '' : (it.artists || []).map((a) => a.name).join(', '),
      album: isEpisode ? '' : (it.album && it.album.name) || '',
      artUrl: pick ? pick.url : '',
      artUrlLarge: images[0] ? images[0].url : '',
      durationMs: it.duration_ms || 0,
    },
    progressMs: pb.progress_ms || 0,
    device: pb.device ? normDevice(pb.device) : null,
  };
}

function normDevice(d) {
  return {
    id: d.id,
    name: d.name,
    type: d.type,
    volume: d.volume_percent,
    supportsVolume: d.supports_volume !== false && d.volume_percent !== null && d.volume_percent !== undefined,
  };
}

export function createStore(client, { onError } = {}) {
  let state = { status: 'loading', track: null, progressMs: 0, device: null };
  let syncedAt = performance.now();
  let timer = null;
  let stopped = false;
  let backoffUntil = 0;
  let commandLock = 0; // ignore stale polls right after a command
  const listeners = new Set();

  const emit = () => { for (const fn of listeners) fn(state); };

  function set(next, { resetClock = true } = {}) {
    state = { ...state, ...next };
    if (resetClock) syncedAt = performance.now();
    emit();
  }

  function positionNow() {
    if (!state.track) return 0;
    const p = state.progressMs + (state.status === 'playing' ? performance.now() - syncedAt : 0);
    return Math.max(0, Math.min(p, state.track.durationMs || p));
  }

  function nextDelay() {
    if (document.hidden) return POLL.hidden;
    if (state.status === 'playing') {
      // Poll right after the track should end, so the new song shows up quickly.
      const left = state.track ? state.track.durationMs - positionNow() : Infinity;
      return Math.max(800, Math.min(POLL.playing, left + 600));
    }
    return state.status === 'paused' ? POLL.paused : POLL.idle;
  }

  async function refresh() {
    if (Date.now() < backoffUntil) return;
    const requestedAt = performance.now();
    try {
      const pb = await client.getPlayback();
      if (requestedAt < commandLock) return; // a command was sent while we waited
      set(normalize(pb));
    } catch (e) {
      handleError(e);
    }
  }

  function handleError(e) {
    if (e && e.status === 429) backoffUntil = Date.now() + (e.retryAfter || 5) * 1000;
    if (e && e.code === 'signed_out') set({ status: 'signed-out' });
    if (onError) onError(e);
  }

  function schedule() {
    clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(async () => { await refresh(); schedule(); }, nextDelay());
  }

  function onVisibility() { if (!document.hidden) { refresh().then(schedule); } else schedule(); }

  async function command(fn, optimistic, settleDelays = [500, 1500]) {
    commandLock = performance.now();
    if (optimistic) set({ progressMs: positionNow(), ...optimistic });
    try {
      await fn();
    } catch (e) {
      handleError(e);
      await refresh();
      return;
    }
    for (const d of settleDelays) setTimeout(() => { commandLock = 0; refresh(); }, d);
  }

  const deviceId = () => (state.device && state.device.id) || undefined;

  return {
    get state() { return state; },
    positionNow,
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    start() {
      stopped = false;
      document.addEventListener('visibilitychange', onVisibility);
      refresh().then(schedule);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
    refresh: () => refresh().then(schedule),
    togglePlay() {
      if (state.status === 'playing') return command(() => client.pause(deviceId()), { status: 'paused' }, [700]);
      if (state.status === 'paused' || state.status === 'idle') return command(() => client.play(deviceId()), { status: 'playing' }, [700]);
      return Promise.resolve();
    },
    next() { return command(() => client.next(deviceId()), null, [400, 1200, 2500]); },
    previous() { return command(() => client.previous(deviceId()), null, [400, 1200, 2500]); },
    seek(ms) { return command(() => client.seek(ms, deviceId()), { progressMs: ms }, [900]); },
    setVolume(pct) {
      if (state.device) set({ device: { ...state.device, volume: pct } }, { resetClock: false });
      return client.setVolume(pct, deviceId()).catch(handleError);
    },
    getDevices: () => client.getDevices(),
    transfer(id) { return command(() => client.transfer(id, true), null, [800, 2000, 4000]); },
  };
}
