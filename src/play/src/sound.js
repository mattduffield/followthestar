// Sound effects, made on the spot with the phone's audio (no files to download). Off with the Sound button on the first screen.
(function () {
  let ctx = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  const S = FTS.sfx = {
    on() { return FTS.get('fts-sound', true) !== false; },
    set(v) { FTS.set('fts-sound', !!v); }
  };
  function ac() {
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }   // ('suspended', or 'interrupted' on an iPhone)
    return ctx;
  }
  // An iPhone mutes web audio when the side switch is on silent unless the page says it is playing media (iOS 17+),
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  // and it only lets sound start from the END of a touch (touchend / click), not from the moment of touching (pointerdown).
  // So wake the audio on every kind of gesture, with a silent blip, until it is running.
  // (A looping silent <audio> is what really does it on an iPhone: media like that plays even on silent, and web audio then rides along.)
  let hush = null;
  function wakeMedia() {
    if (hush) return;
    try {
      hush = new Audio('data:audio/wav;base64,UklGRsQPAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAPAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA'); hush.loop = true; hush.setAttribute('playsinline', ''); hush.volume = 0.01;
      const pr = hush.play(); if (pr && pr.catch) pr.catch(() => { hush = null; });   // (tries again on the next touch if it was refused)
    } catch (e) { hush = null; }
  }
  function unlock() {
    if (!S.on()) return; wakeMedia(); const c = ac(); if (!c) return; loadAll();
    try { const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) {}
  }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, {passive: true, capture: true}));

  // one note: freq slides to freq2 over dur seconds; at = delay
  function tone(freq, dur, o = {}) {
    if (!S.on()) return; const c = ac(); if (!c) return;
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const v = o.vol === undefined ? 0.18 : o.vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(c.destination); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function thud(vol, dur) {
    if (!S.on()) return; const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = vol; src.buffer = buf;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }
  const arp = (notes, step, type, vol) => notes.forEach((f, i) => tone(f, 0.28, {at: i * step, type: type || 'triangle', vol: vol || 0.16}));

  S.tap = () => tone(660, 0.07, {type: 'triangle', vol: 0.1});
  S.rotate = () => tone(540, 0.06, {to: 760, type: 'triangle', vol: 0.1});
  S.drop = () => tone(300, 0.1, {to: 160, type: 'sine', vol: 0.1});
  S.land = (power) => { const p = Math.min(1, power / 6); tone(150, 0.14, {to: 60, type: 'sine', vol: 0.12 + 0.2 * p}); thud(0.1 + 0.25 * p, 0.12); };
  S.fall = () => { tone(420, 0.45, {to: 90, type: 'sawtooth', vol: 0.09}); };
  S.good = () => arp([523, 659, 784], 0.09);
  S.bad = () => { tone(330, 0.22, {to: 247, type: 'triangle', vol: 0.14}); tone(247, 0.3, {at: 0.16, to: 196, type: 'triangle', vol: 0.12}); };
  S.star = () => arp([523, 659, 784, 1047, 1319], 0.1, 'triangle', 0.17);
  S.snap = () => { tone(520, 0.09, {to: 800, type: 'triangle', vol: 0.14}); };
  S.flip = () => tone(420, 0.05, {to: 520, type: 'square', vol: 0.05});
  S.match = () => arp([659, 988], 0.1, 'triangle', 0.16);
  S.win = () => arp([523, 659, 784, 659, 784, 1047], 0.12, 'triangle', 0.17);

  // ---- recorded sounds (Kenney, CC0: see assets/sfx/LICENSE.txt); the made-up sounds above stay as the fallback ----
  const F = Object.assign({}, S), bufs = {};
  const NAMES = ['tap', 'rotate', 'drop', 'fall', 'good', 'bad', 'star', 'snap', 'flip', 'match', 'win']
    .concat(['stone', 'beam', 'hay', 'lamb', 'gift', 'manger', 'lantern'].reduce((a, t) => a.concat([t + '0', t + '1']), []));
  let loading = false;
  function loadAll() {
    if (loading) return; const c = ac(); if (!c) return; loading = true;
    NAMES.forEach((n) => {
      fetch('assets/sfx/' + n + '.mp3?v=1').then((r) => r.arrayBuffer())
        .then((ab) => new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); }))
        .then((b) => { bufs[n] = b; }).catch(() => {});
    });
  }
  // plays a recorded sound; false means it isn't loaded (yet), so the caller uses the made-up one
  function play(n, vol, rate) {
    if (!S.on()) return true; const c = ac(), b = bufs[n]; if (!c || !b) return false;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = b; src.playbackRate.value = rate || 1; g.gain.value = vol; src.connect(g); g.connect(c.destination); src.start(); return true;
  }
  S.tap = () => play('tap', 0.5) || F.tap();
  S.rotate = () => play('rotate', 0.5) || F.rotate();
  S.drop = () => play('drop', 0.55) || F.drop();
  // a piece landing sounds like what it is: heavy things land harder, lower and louder, light things softer and higher
  S.land = (power, frame) => {
    const type = String(frame || '').split('_')[0], t = FTS.TYPES && FTS.TYPES[type];
    if (!t) return F.land(power);
    const p = Math.min(1, power / 6), mass = Math.max(0, Math.min(1, (t.dens - 0.0009) / (0.0022 - 0.0009)));
    const vol = (0.25 + 0.75 * p) * (0.4 + 0.6 * mass) * 0.9, rate = (1.3 - 0.55 * mass) * (0.97 + Math.random() * 0.06);
    return play(type + (Math.random() < 0.5 ? 0 : 1), vol, rate) || F.land(power);
  };
  S.fall = () => play('fall', 0.7) || F.fall();
  S.good = () => play('good', 0.7) || F.good();
  S.bad = () => play('bad', 0.6) || F.bad();
  S.star = () => play('star', 0.8) || F.star();
  S.snap = () => play('snap', 0.8) || F.snap();
  S.flip = () => play('flip', 0.6) || F.flip();
  S.match = () => play('match', 0.7) || F.match();
  S.win = () => play('win', 0.8) || F.win();
})();
