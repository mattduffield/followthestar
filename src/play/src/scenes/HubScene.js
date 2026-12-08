// HubScene: the first screen. Pick a game, a level, the voice and the language.
class HubScene extends Phaser.Scene {
  constructor() { super('Hub'); }

  create() {
    const W = FTS.W, H = FTS.H, F = FTS.FONT, ui = FTS.ui;
    GameScene.makeSky(this).set(0, 0);
    this.add.image(W - 150, 120, 'cloud2').setScale(0.6).setAlpha(0.85).setDepth(-45);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);
    // back to the website (an app on a phone's home screen has no address bar or back button)
    ui.backButton(this, () => { location.href = FTS.lang === 'en' ? '/' : '/' + FTS.lang + '/'; });
    this.add.text(W / 2, 170, 'Follow the Star', {fontFamily: F.display, fontSize: '92px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(0.5);
    this.add.text(W / 2, 285, FTS.t('chooseGame'), {fontFamily: F.display, fontSize: '46px', color: '#e8e6ff'}).setOrigin(0.5);

    const tiles = [
      {name: FTS.t('gameStack'), hint: FTS.t('tagline'), go: 'Menu', icon: (c) => { c.add(this.add.image(-6, 60, 'pieces', 'hay_1').setScale(0.7)); c.add(this.add.image(-6, -22, 'pieces', 'lamb_1').setScale(0.7)); c.add(this.add.image(60, -60, 'star').setScale(0.35)); }},
      {name: FTS.t('gamePuzzle'), hint: FTS.t('puzzleHint'), go: 'Puzzle', icon: (c) => { c.add(this.add.image(0, 0, 'card6').setDisplaySize(190, 190)); [[-60, -60], [60, 60]].forEach(([x, y]) => c.add(this.add.rectangle(x, y, 95, 95, 0x070b22, 0.5).setStrokeStyle(3, 0xffdb59, 0.8))); }},
      {name: FTS.t('gameMemory'), hint: FTS.t('memoryHint'), go: 'Memory', icon: (c) => { c.add(this.add.image(-62, 6, 'card4').setDisplaySize(124, 124).setAngle(-8)); c.add(this.cardBack(62, 6, 124, 8)); }}
    ];
    tiles.forEach((t, i) => {
      const y = 380 + i * 330, h = 290;
      const g = this.add.graphics();
      g.fillStyle(0x0b0d2c, 0.78).fillRoundedRect(90, y, W - 180, h, 36); g.lineStyle(5, 0xffdb59, 0.9).strokeRoundedRect(90, y, W - 180, h, 36);
      const icon = this.add.container(260, y + h / 2); t.icon(icon);
      const nm = this.add.text(430, y + h / 2 - 34, t.name, {fontFamily: F.display, fontSize: '54px', fontStyle: 'bold', color: '#ffdb59', wordWrap: {width: 520}, lineSpacing: 4}).setOrigin(0, 0.5);
      ui.fit(nm, 120, 30);
      const hint = this.add.text(430, nm.y + nm.height / 2 + 14, t.hint, {fontFamily: F.body, fontSize: '28px', color: '#dcdcf8', wordWrap: {width: 520}}).setOrigin(0, 0);
      ui.fit(hint, 90, 20);
      const hit = this.add.rectangle(W / 2, y + h / 2, W - 180, h, 0xffffff, 0.001).setInteractive({useHandCursor: true});
      hit.on('pointerdown', () => { FTS.sfx.tap(); this.tweens.add({targets: [g, icon], alpha: 0.6, duration: 80, yoyo: true, onComplete: () => this.scene.start(t.go)}); });
    });

    ui.levelRow(this, 1390, () => this.scene.restart());
    // the voice and the sound: two pills
    const pill = (cx, label, on, fn, icon) => {
      const t = this.add.text(0, 0, label, {fontFamily: F.body, fontSize: '34px', fontStyle: 'bold', color: on ? '#2b1a08' : '#fff5dc'}).setOrigin(0.5).setDepth(6);
      let px = 34; while (t.width > 290 && px > 20) { px -= 2; t.setFontSize(px); }
      const w = 460, bg = this.add.graphics();
      bg.fillStyle(on ? 0xffdb59 : 0x0b0d2c, on ? 1 : 0.6).fillRoundedRect(cx - w / 2, 1624, w, 88, 44); bg.lineStyle(4, 0xffdb59, 0.9).strokeRoundedRect(cx - w / 2, 1624, w, 88, 44);
      t.setPosition(cx + 30, 1668);
      icon(cx - w / 2 + 56, 1668);
      this.add.rectangle(cx, 1668, w, 88, 0xffffff, 0.001).setInteractive({useHandCursor: true}).on('pointerdown', fn);
    };
    const speakerIcon = (x, y) => ui.speaker(this, x, y, () => {}, 5).setScale(0.7).disableInteractive();
    const noteIcon = (x, y) => { const g = this.add.graphics().setDepth(5); g.fillStyle(0x8a4a1c, 1).fillCircle(x, y, 32); g.lineStyle(4, 0xffdb59, 1).strokeCircle(x, y, 32); g.fillStyle(0xfff5dc, 1).fillCircle(x - 6, y + 11, 8).fillRect(x - 0, y - 16, 4, 28).fillRect(x, y - 16, 13, 5); };
    const vOn = FTS.voiceOn(), sOn = FTS.sfx.on();
    const both = FTS.canSpeak();
    if (both) pill(W / 2 - 250, FTS.t(vOn ? 'voiceOn' : 'voiceOff'), vOn, () => { FTS.setVoice(!vOn); if (!vOn) FTS.speak(FTS.t('great'), true); this.scene.restart(); }, speakerIcon);
    pill(both ? W / 2 + 250 : W / 2, FTS.t(sOn ? 'soundOn' : 'soundOff'), sOn, () => { FTS.sfx.set(!sOn); if (!sOn) FTS.sfx.good(); this.scene.restart(); }, noteIcon);
    const pip = this.add.sprite(78, 1902, 'pip', 0).setOrigin(0.5, 240 / 256).setScale(0.5);
    this.tweens.add({targets: pip, scaleY: 0.52, scaleX: 0.49, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
    ui.langRow(this, 1830, () => this.scene.restart());
  }

  // the back of a memory card: dark blue with a gold star
  cardBack(x, y, size, r) {
    const g = this.add.graphics();
    g.fillStyle(0x1b2260, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 18); g.lineStyle(5, 0xffdb59, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 18);
    return this.add.container(x, y, [g, this.add.image(0, 0, 'star').setDisplaySize(size * 0.55, size * 0.55)]).setAngle(r);
  }
}
