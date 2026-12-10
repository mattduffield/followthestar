// Language: which of the four to use, and the words, verses and references in it.
(function () {
  const CODES = ['en', 'es', 'ru', 'uk'];
  const QUOTES = {en: ['\u201c', '\u201d'], es: ['\u00ab', '\u00bb'], ru: ['\u00ab', '\u00bb'], uk: ['', '']};
  FTS.CODES = CODES;

  FTS.pickLang = function () {
    const q = new URLSearchParams(location.search).get('lang');
    if (CODES.indexOf(q) >= 0) return q;
    const saved = FTS.get('fts-lang', null);
    if (CODES.indexOf(saved) >= 0) return saved;
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (const l of list) { const c = String(l).slice(0, 2).toLowerCase(); if (CODES.indexOf(c) >= 0) return c; }
    return 'en';
  };

  FTS.setLang = function (code, remember) {
    FTS.lang = code; FTS.L = window.FTS_LANGS[code];
    if (remember) FTS.set('fts-lang', code);
    document.documentElement.lang = code;
    document.title = FTS.L.ui.title + ' | Follow the Star';
    if (typeof loadClips === 'function') loadClips();
  };

  // a line of interface text, with {n} {m} {h} filled in
  FTS.t = function (key, vars) {
    let s = FTS.L.ui[key]; if (s === undefined) s = window.FTS_LANGS.en.ui[key];
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  };

  // "Luke 2:4" + "Luke 2:5" -> "Lucas 2:4\u20135" (book name in the language; Ohienko numbers a few verses differently)
  FTS.refText = function (keys) {
    const L = FTS.L, parts = [];
    keys.forEach((k) => {
      const m = /^(\w+) (\d+):(\d+)$/.exec(k);
      let ch = +m[2], v = +m[3];
      if (L.refNumber && L.refNumber[k]) { const n = L.refNumber[k].split(':'); ch = +n[0]; v = +n[1]; }
      const last = parts[parts.length - 1];
      if (last && last.book === m[1] && last.ch === ch && last.to + 1 === v) last.to = v;
      else parts.push({book: m[1], ch, from: v, to: v});
    });
    return parts.map((p) => L.books[p.book] + ' ' + p.ch + ':' + p.from + (p.to > p.from ? '\u2013' + p.to : '')).join(', ');
  };
  FTS.verseText = function (keys) { return keys.map((k) => FTS.L.verses[k]).join(' '); };
  FTS.quoted = function (s) { const q = QUOTES[FTS.lang]; return q[0] + s + q[1]; };
  FTS.refLine = function (keys) { return FTS.refText(keys) + ' \u00b7 ' + FTS.L.bibleShort; };

  FTS.level = FTS.get('fts-level2', 1);
  FTS.setLevel = function (n) { FTS.level = n; FTS.set('fts-level2', n); };

  // ---- the voice (the phone's own speech: no downloads, works in all four languages where the phone has a voice) ----
  FTS.voiceOn = function () { const v = FTS.get('fts-voice', null); return v === null ? FTS.level === 0 : !!v; };
  FTS.setVoice = function (on) { FTS.set('fts-voice', !!on); if (!on) FTS.stopSpeak(); };
  // Recorded voice (all four languages): every line the game says has a small audio clip, which plays even when the phone is on silent
  // (the phone's own speech can be muted there). Any line without a clip falls back to the phone's speech.
  FTS.clips = null; let clipTok = 0, clipNow = null, clipLang = null;
  const loadClips = () => { if (clipLang === FTS.lang) return; clipLang = FTS.lang; FTS.clips = null; const l = clipLang;
    try { fetch('assets/voice/' + l + '/index.json?v=3').then((r) => r.json()).then((j) => { if (clipLang === l) FTS.clips = j; }).catch(() => {}); } catch (e) {} };
  const hasClips = (lines) => FTS.clips && [].concat(lines).every((t) => FTS.clips[String(t)]);
  FTS.canSpeak = function () { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance) || !!FTS.clips; };
  FTS.stopSpeak = function () {
    clipTok++; try { if (clipNow) clipNow.pause(); } catch (e) {} clipNow = null;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  };
  function playClips(lines) {
    const mine = ++clipTok, urls = [].concat(lines).map((t) => 'assets/voice/' + FTS.lang + '/' + FTS.clips[String(t)] + '.mp3?v=3'); let i = 0;
    try { if (clipNow) clipNow.pause(); } catch (e) {}
    const next = () => {
      if (mine !== clipTok || i >= urls.length) return;
      const a = new Audio(urls[i++]); clipNow = a; a.onended = next; a.onerror = next;
      const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
    };
    next();
  }
  // says the lines in order; force = even when the voice is switched off (the Listen button)
  FTS.speak = function (lines, force) {
    if (!FTS.canSpeak() || (!force && !FTS.voiceOn())) return;
    if (hasClips(lines)) { playClips(lines); return; }
    if (!window.speechSynthesis) return;
    try {
      const synth = window.speechSynthesis; synth.cancel(); try { synth.resume(); } catch (e) {}
      // (a line started in the same instant as cancel() is dropped by some browsers, so the new speech starts a moment later)
      setTimeout(() => {
        const loc = FTS.L.locale, code = FTS.lang, voices = synth.getVoices() || [];
        const voice = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === loc.toLowerCase()) || voices.find((v) => v.lang.toLowerCase().indexOf(code) === 0);
        [].concat(lines).forEach((t) => {
          const u = new SpeechSynthesisUtterance(String(t).replace(/____/g, ' ... ').replace(/[\u201c\u201d\u00ab\u00bb\u201e]/g, '').replace(/\s*\u00b7\s*/g, '. '));
          u.lang = loc; if (voice) u.voice = voice; u.rate = 0.88; u.pitch = 1.05;
          synth.speak(u);
        });
      }, 80);
    } catch (e) {}
  };
  FTS.setLang(FTS.pickLang(), false);
})();
