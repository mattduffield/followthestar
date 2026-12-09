// Shared pieces of interface: the wooden plaque button and the parchment card.
FTS.ui = {
  DARK: '#4a2a10',
  // a wooden plaque with a label; fn runs after a little press animation. fixed: stays on screen when the camera climbs.
  plaque(scene, x, y, label, fn, depth = 90, fixed = true) {
    const img = scene.add.image(0, 0, 'plaque');
    const txt = scene.add.text(0, -4, label, {fontFamily: FTS.FONT.body, fontSize: '54px', fontStyle: 'bold', color: '#fff5dc', stroke: '#5a2a0a', strokeThickness: 7}).setOrigin(0.5);
    { let px = 54; while (txt.width > 390 && px > 30) { px -= 2; txt.setFontSize(px); } }   // a long word in another language still fits the plaque
    const c = scene.add.container(x, y, [img, txt]).setDepth(depth).setSize(img.width, img.height);
    if (fixed) c.setScrollFactor(0);
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', () => scene.tweens.add({targets: c, scale: c.scale * 0.94, duration: 70, yoyo: true, onComplete: fn}));
    return c;
  },
  // a parchment card centred on (x, y); returns its parts: {card, top (y of the top edge), h (height on screen), inner(fy) -> y at that fraction of the height}
  parchment(scene, x, y, scale = 1, depth = 90) {
    const card = scene.add.image(x, y, 'parchment').setScale(scale).setScrollFactor(0).setDepth(depth);
    const h = card.height * scale, top = y - h / 2;
    return {card, top, h, w: card.width * scale, inner: (f) => top + h * f};
  },
  // shrink a text until it is no taller than maxH
  fit(t, maxH, minPx = 24) {
    let px = parseInt(t.style.fontSize, 10);
    while (t.height > maxH && px > minPx) { px -= 2; t.setFontSize(px); }
    return t;
  },
  // an answer button: a rounded brown plate with a gold edge, as tall as its words need; returns {c (container), h}
  answer(scene, x, y, w, label, fn, depth = 92) {
    const t = scene.add.text(0, 0, label, {fontFamily: FTS.FONT.body, fontSize: '38px', fontStyle: 'bold', color: '#fff5dc', align: 'center', wordWrap: {width: w - 56}, lineSpacing: 4}).setOrigin(0.5);
    FTS.ui.fit(t, 120, 26);
    const h = Math.max(104, t.height + 38);
    const bg = scene.add.graphics();
    const draw = (fill) => { bg.clear(); bg.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 26); bg.lineStyle(5, 0xffdb59, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 26); };
    draw(0x8a4a1c);
    const c = scene.add.container(x, y + h / 2, [bg, t]).setSize(w, h).setScrollFactor(0).setDepth(depth);
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', fn);
    return {c, h, mark(good) { draw(good ? 0x3f8a3f : 0x9a3b2a); }};
  },
  // a picture from a spec: "pieces:manger_1" (atlas frame), "pip:0" (a Pip frame), or the name of a loaded image
  picture(scene, spec) {
    const [k, f] = spec.split(':');
    return f === undefined ? scene.add.image(0, 0, k) : scene.add.image(0, 0, k, isNaN(+f) ? f : +f);
  },
  // a big square picture to tap (for children who cannot read yet); returns {c, h, mark(good), shake()}
  tile(scene, x, y, size, spec, fn, depth = 92) {
    const bg = scene.add.graphics();
    const draw = (fill, edge) => { bg.clear(); bg.fillStyle(fill, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 28); bg.lineStyle(7, edge, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 28); };
    draw(0xfff3d6, 0xc98a2b);
    const img = FTS.ui.picture(scene, spec);
    img.setScale((size - 44) / Math.max(img.width, img.height));
    const c = scene.add.container(x, y + size / 2, [bg, img]).setSize(size, size).setScrollFactor(0).setDepth(depth);
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', fn);
    return {c, h: size, mark(good) { draw(good ? 0xcdeccb : 0xf2c4b8, good ? 0x3f8a3f : 0x9a3b2a); },
            shake() { scene.tweens.add({targets: c, x: c.x + 14, duration: 60, yoyo: true, repeat: 3, onComplete: () => { c.x = x; } }); }};
  },
  // a round "listen" button (a little loudspeaker)
  speaker(scene, x, y, fn, depth = 95) {
    const g = scene.add.graphics();
    g.fillStyle(0x8a4a1c, 1).fillCircle(0, 0, 46); g.lineStyle(5, 0xffdb59, 1).strokeCircle(0, 0, 46);
    g.fillStyle(0xfff5dc, 1).fillRect(-22, -9, 11, 18).fillTriangle(-11, -9, 6, -24, 6, 24).fillTriangle(-11, 9, -11, -9, 6, 24);
    g.lineStyle(5, 0xfff5dc, 1).beginPath().arc(8, 0, 13, -0.9, 0.9).strokePath().beginPath().arc(8, 0, 25, -0.8, 0.8).strokePath();
    const c = scene.add.container(x, y, [g]).setSize(100, 100).setScrollFactor(0).setDepth(depth);
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', () => { scene.tweens.add({targets: c, scale: 0.9, duration: 70, yoyo: true}); fn(); });
    return c;
  },
  // the four level buttons with the hint of the chosen one under them; returns the y below it. onChange runs after a tap.
  levelRow(scene, y, onChange) {
    const W = FTS.W, F = FTS.FONT, L = FTS.L;
    scene.add.text(W / 2, y, FTS.t('chooseLevel'), {fontFamily: F.body, fontSize: '30px', fontStyle: 'bold', color: '#f4d18b'}).setOrigin(0.5, 0);
    const by = y + 56, bw = 235, bh = 96;
    L.levels.forEach((lv, i) => {
      const x = W / 2 + (i - 1.5) * (bw + 18), on = FTS.level === i;
      const g = scene.add.graphics();
      g.fillStyle(on ? 0xffdb59 : 0x0b0d2c, on ? 1 : 0.6).fillRoundedRect(x - bw / 2, by, bw, bh, 28);
      g.lineStyle(4, 0xffdb59, on ? 1 : 0.6).strokeRoundedRect(x - bw / 2, by, bw, bh, 28);
      const t = scene.add.text(x, by + bh / 2, lv.name, {fontFamily: F.body, fontSize: '38px', fontStyle: 'bold', color: on ? '#2b1a08' : '#fff5dc'}).setOrigin(0.5);
      let px = 38; while (t.width > bw - 28 && px > 22) { px -= 2; t.setFontSize(px); }
      scene.add.rectangle(x, by + bh / 2, bw, bh, 0xffffff, 0.001).setInteractive({useHandCursor: true}).on('pointerdown', () => { FTS.setLevel(i); onChange(); });
    });
    scene.add.text(W / 2, by + bh + 14, L.levels[FTS.level].hint, {fontFamily: F.body, fontSize: '30px', color: '#dcdcf8', align: 'center', wordWrap: {width: 980}}).setOrigin(0.5, 0);
    return by + bh + 60;
  },
  // the four language names along the bottom, and the Bible's name under them
  langRow(scene, y, onChange) {
    const W = FTS.W, F = FTS.FONT, L = FTS.L;
    const items = FTS.CODES.map((c) => scene.add.text(0, 0, window.FTS_LANGS[c].name, {fontFamily: F.body, fontSize: '32px', fontStyle: c === FTS.lang ? 'bold' : 'normal', color: c === FTS.lang ? '#ffdb59' : '#cfd3f5'}).setOrigin(0, 0.5));
    const gap = 46, total = items.reduce((a, t) => a + t.width, 0) + gap * (items.length - 1);
    let x = (W - total) / 2;
    items.forEach((t, i) => {
      t.setPosition(x, y); x += t.width + gap;
      if (FTS.CODES[i] === FTS.lang) scene.add.rectangle(t.x + t.width / 2, y + 18, t.width, 3, 0xffdb59).setOrigin(0.5, 0);
      t.setInteractive({useHandCursor: true}).on('pointerdown', () => { if (FTS.CODES[i] !== FTS.lang) { FTS.setLang(FTS.CODES[i], true); onChange(); } });
      t.input.hitArea.setTo(-16, -22, t.width + 32, t.height + 44);
    });
    scene.add.text(W / 2, y + 42, L.bibleNotice || L.bible, {fontFamily: F.body, fontSize: '19px', color: '#cfd3f5', align: 'center', wordWrap: {width: 1000}}).setOrigin(0.5, 0).setAlpha(0.85);
  },
  // a round arrow at the top left
  backButton(scene, fn, x = 90, y = 110) {
    const g = scene.add.graphics();
    g.fillStyle(0x070b22, 0.75).fillCircle(0, 0, 58); g.lineStyle(6, 0xffdb59, 1).strokeCircle(0, 0, 58);
    g.lineStyle(10, 0xffdb59, 1).beginPath().moveTo(18, 0).lineTo(-20, 0).moveTo(-4, -20).lineTo(-22, 0).lineTo(-4, 20).strokePath();
    const c = scene.add.container(x, y, [g]).setSize(120, 120).setScrollFactor(0).setDepth(80);
    c.setInteractive({useHandCursor: true}); c.on('pointerdown', fn);
    return c;
  },
  // a round sound on/off button (a note, crossed out when off) for use during a game; flips the sound effects in place
  soundButton(scene, x, y) {
    const g = scene.add.graphics();
    const c = scene.add.container(x, y, [g]).setSize(120, 120).setScrollFactor(0).setDepth(80);
    const draw = () => {
      const on = FTS.sfx.on(); g.clear();
      g.fillStyle(0x070b22, 0.75).fillCircle(0, 0, 58); g.lineStyle(6, 0xffdb59, on ? 1 : 0.55).strokeCircle(0, 0, 58);
      const a = on ? 1 : 0.5;
      g.fillStyle(0xfff5dc, a).fillCircle(-9, 14, 11).fillRect(2, -24, 5, 40).fillRect(2, -24, 18, 7);
      if (!on) { g.lineStyle(8, 0xff8a7a, 1).beginPath().moveTo(-34, -34).lineTo(34, 34).strokePath(); }
    };
    draw();
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', () => { const on = FTS.sfx.on(); FTS.sfx.set(!on); if (!on) FTS.sfx.good(); draw(); });
    return c;
  },
  // the parchment card for star i: the picture, the name, the verse and its reference, a Listen button and a plaque; returns the parts
  verseCard(scene, i, label, onClose) {
    const W = FTS.W, ui = FTS.ui, L = FTS.L, st = FTS.STARS[i];
    const dim = scene.add.rectangle(0, 0, W, FTS.H, 0x02030f, 0.62).setOrigin(0).setScrollFactor(0).setDepth(89).setInteractive();
    const pc = ui.parchment(scene, W / 2, 860, 1.2);
    const star = scene.add.image(W / 2, pc.top + 24, 'star').setScale(0.7).setScrollFactor(0).setDepth(93);
    const y0 = pc.inner(0.215);
    const pic = scene.add.image(W / 2, y0 + 195, 'card' + (i + 1)).setDisplaySize(390, 390).setScrollFactor(0).setDepth(92);
    const kick = ui.text(scene, W / 2, y0 + 410, FTS.t('starOf', {n: i + 1, m: FTS.STARS.length}), {style: {fontFamily: FTS.FONT.body, fontSize: '24px', fontStyle: 'bold', color: '#8a4a14', wordWrap: {width: 700}}});
    const title = ui.text(scene, W / 2, kick.y + 30, L.stars[i], {style: {fontSize: '44px', fontStyle: 'bold', wordWrap: {width: 720}}});
    const verse = ui.text(scene, W / 2, title.y + title.height + 16, FTS.quoted(FTS.verseText([st.vref])), {style: {fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: '36px', wordWrap: {width: 720}, lineSpacing: 8}});
    ui.fit(verse, 250, 24);
    const ref = ui.text(scene, W / 2, verse.y + verse.height + 14, FTS.refLine([st.vref]), {style: {fontFamily: FTS.FONT.body, fontSize: '30px', fontStyle: 'bold', color: '#8a4a14', wordWrap: {width: 700}}});
    const blockH = ref.y + ref.height - y0, free = pc.h * 0.56, shift = Math.max(0, (free - blockH) / 2) - 6;
    [pic, kick, title, verse, ref].forEach((o) => { o.y += shift; });
    const parts = [dim, pc.card, star, pic, kick, title, verse, ref];
    const sayIt = [L.stars[i], FTS.verseText([st.vref]), FTS.refText([st.vref])];
    FTS.speak(sayIt);
    if (FTS.canSpeak()) parts.push(ui.speaker(scene, W / 2 + 330, pc.top + 120, () => FTS.speak(sayIt, true)));
    const go = ui.plaque(scene, W / 2, pc.top + pc.h + 150, label, () => { FTS.stopSpeak(); onClose(parts); });
    parts.push(go);
    parts.forEach((o) => { o.setAlpha(0); scene.tweens.add({targets: o, alpha: 1, duration: 260}); });
    scene.tweens.add({targets: pc.card, scale: {from: 1.08, to: 1.2}, duration: 320, ease: 'Back.out'});
    return parts;
  },
  text(scene, x, y, str, o = {}) {
    return scene.add.text(x, y, str, Object.assign({fontFamily: FTS.FONT.display, fontSize: '40px', color: FTS.ui.DARK, align: 'center', wordWrap: {width: 600}, lineSpacing: 8}, o.style || {}))
      .setOrigin(o.ox === undefined ? 0.5 : o.ox, o.oy === undefined ? 0 : o.oy).setScrollFactor(0).setDepth(o.depth || 92);
  }
};
