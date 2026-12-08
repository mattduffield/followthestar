// MenuScene: the title, the rules, the level, Start, and the language.
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const W = FTS.W, H = FTS.H, save = FTS.load(), L = FTS.L, F = FTS.FONT;
    GameScene.makeSky(this).set(0, 0);
    this.add.image(W - 150, 130, 'cloud2').setScale(0.6).setAlpha(0.85).setDepth(-45);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);

    const title = this.add.text(W / 2, 300, FTS.t('title'), {fontFamily: F.display, fontSize: '112px', fontStyle: 'bold', color: '#ffdb59', align: 'center', wordWrap: {width: 960}, lineSpacing: 6}).setOrigin(0.5);
    FTS.ui.fit(title, 270, 60);
    const tag = this.add.text(W / 2, 520, FTS.t('tagline'), {fontFamily: F.display, fontSize: '44px', color: '#e8e6ff', align: 'center', wordWrap: {width: 900}}).setOrigin(0.5);

    // the rules, one under another, each as tall as its words need
    let y = 640;
    for (let i = 1; i <= 5; i++) {
      this.add.text(135, y + 4, String(i), {fontFamily: F.body, fontSize: '40px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(0.5, 0);
      const t = this.add.text(195, y, FTS.t('rule' + i), {fontFamily: F.body, fontSize: '37px', color: '#ffffff', wordWrap: {width: 790}, lineSpacing: 4}).setOrigin(0, 0);
      y += Math.max(58, t.height + 16);
    }

    // the level
    this.add.text(W / 2, y + 28, FTS.t('chooseLevel'), {fontFamily: F.body, fontSize: '30px', fontStyle: 'bold', color: '#f4d18b'}).setOrigin(0.5, 0);
    const by = y + 84, bw = 300, bh = 96;
    L.levels.forEach((lv, i) => {
      const x = W / 2 + (i - 1) * (bw + 28), on = FTS.level === i;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xffdb59 : 0x0b0d2c, on ? 1 : 0.6).fillRoundedRect(x - bw / 2, by, bw, bh, 28);
      g.lineStyle(4, 0xffdb59, on ? 1 : 0.6).strokeRoundedRect(x - bw / 2, by, bw, bh, 28);
      const t = this.add.text(x, by + bh / 2, lv.name, {fontFamily: F.body, fontSize: '38px', fontStyle: 'bold', color: on ? '#2b1a08' : '#fff5dc'}).setOrigin(0.5);
      let px = 38; while (t.width > bw - 28 && px > 22) { px -= 2; t.setFontSize(px); }
      const hit = this.add.rectangle(x, by + bh / 2, bw, bh, 0xffffff, 0.001).setInteractive({useHandCursor: true});
      hit.on('pointerdown', () => { FTS.setLevel(i); this.scene.restart(); });
    });
    this.add.text(W / 2, by + bh + 14, L.levels[FTS.level].hint, {fontFamily: F.body, fontSize: '30px', color: '#dcdcf8'}).setOrigin(0.5, 0);

    const pip = this.add.sprite(150, 1720, 'pip', 0).setOrigin(0.5, 240 / 256).setScale(0.85);
    this.tweens.add({targets: pip, scaleY: 0.88, scaleX: 0.83, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
    FTS.ui.plaque(this, W / 2 + 40, 1640, FTS.t('start'), () => this.scene.start('Game'), 10, false);

    const n = save.stars.filter(Boolean).length;
    if (n) this.add.text(W / 2, 1752, FTS.t('starsFound', {n, m: FTS.STARS.length, h: save.best}), {fontFamily: F.body, fontSize: '28px', color: '#f4d18b', align: 'center', wordWrap: {width: 980}}).setOrigin(0.5, 0);

    // the language: tap one
    const labels = FTS.CODES.map((c) => window.FTS_LANGS[c].name);
    const items = labels.map((name, i) => this.add.text(0, 0, name, {fontFamily: F.body, fontSize: '32px', fontStyle: FTS.CODES[i] === FTS.lang ? 'bold' : 'normal', color: FTS.CODES[i] === FTS.lang ? '#ffdb59' : '#cfd3f5'}).setOrigin(0, 0.5));
    const gap = 46, total = items.reduce((a, t) => a + t.width, 0) + gap * (items.length - 1);
    let x = (W - total) / 2;
    items.forEach((t, i) => {
      t.setPosition(x, 1830); x += t.width + gap;
      if (FTS.CODES[i] === FTS.lang) this.add.rectangle(t.x + t.width / 2, 1848, t.width, 3, 0xffdb59).setOrigin(0.5, 0);
      t.setInteractive({useHandCursor: true}).on('pointerdown', () => { if (FTS.CODES[i] !== FTS.lang) { FTS.setLang(FTS.CODES[i], true); this.scene.restart(); } });
      t.input.hitArea.setTo(-16, -22, t.width + 32, t.height + 44);
    });
    this.add.text(W / 2, 1872, L.bibleNotice || L.bible, {fontFamily: F.body, fontSize: '19px', color: '#cfd3f5', align: 'center', wordWrap: {width: 1000}}).setOrigin(0.5, 0).setAlpha(0.85);
  }
}
