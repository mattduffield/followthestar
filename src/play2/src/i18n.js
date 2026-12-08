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

  FTS.level = FTS.get('fts-level', 0);
  FTS.setLevel = function (n) { FTS.level = n; FTS.set('fts-level', n); };
  FTS.setLang(FTS.pickLang(), false);
})();
