// Shared pieces of interface: the wooden plaque button and the parchment card.
FTS.ui = {
  DARK: '#4a2a10',
  // a wooden plaque with a label; fn runs after a little press animation. fixed: stays on screen when the camera climbs.
  plaque(scene, x, y, label, fn, depth = 90, fixed = true) {
    const img = scene.add.image(0, 0, 'plaque');
    const txt = scene.add.text(0, -4, label, {fontFamily: 'Inter, Arial, sans-serif', fontSize: '54px', fontStyle: 'bold', color: '#fff5dc', stroke: '#5a2a0a', strokeThickness: 7}).setOrigin(0.5);
    const c = scene.add.container(x, y, [img, txt]).setDepth(depth).setSize(img.width, img.height);
    if (fixed) c.setScrollFactor(0);
    c.setInteractive({useHandCursor: true});
    c.on('pointerdown', () => scene.tweens.add({targets: c, scale: 0.94, duration: 70, yoyo: true, onComplete: fn}));
    return c;
  },
  // a parchment card centred on (x, y); returns its parts: {card, top (y of the top edge), h (height on screen), inner(fy) -> y at that fraction of the height}
  parchment(scene, x, y, scale = 1, depth = 90) {
    const card = scene.add.image(x, y, 'parchment').setScale(scale).setScrollFactor(0).setDepth(depth);
    const h = card.height * scale, top = y - h / 2;
    return {card, top, h, w: card.width * scale, inner: (f) => top + h * f};
  },
  text(scene, x, y, str, o = {}) {
    return scene.add.text(x, y, str, Object.assign({fontFamily: 'Merienda, Georgia, serif', fontSize: '40px', color: FTS.ui.DARK, align: 'center', wordWrap: {width: 600}, lineSpacing: 8}, o.style || {}))
      .setOrigin(o.ox === undefined ? 0.5 : o.ox, o.oy === undefined ? 0 : o.oy).setScrollFactor(0).setDepth(o.depth || 92);
  }
};
