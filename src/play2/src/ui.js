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
  text(scene, x, y, str, o = {}) {
    return scene.add.text(x, y, str, Object.assign({fontFamily: FTS.FONT.display, fontSize: '40px', color: FTS.ui.DARK, align: 'center', wordWrap: {width: 600}, lineSpacing: 8}, o.style || {}))
      .setOrigin(o.ox === undefined ? 0.5 : o.ox, o.oy === undefined ? 0 : o.oy).setScrollFactor(0).setDepth(o.depth || 92);
  }
};
