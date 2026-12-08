// MenuScene: Stack the Stable's own menu: the rules, the level, Start.
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const W = FTS.W, H = FTS.H, save = FTS.load(), F = FTS.FONT;
    GameScene.makeSky(this).set(0, 0);
    this.add.image(W - 150, 130, 'cloud2').setScale(0.6).setAlpha(0.85).setDepth(-45);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);
    FTS.ui.backButton(this, () => this.scene.start('Hub'));

    const title = this.add.text(W / 2, 300, FTS.t('title'), {fontFamily: F.display, fontSize: '112px', fontStyle: 'bold', color: '#ffdb59', align: 'center', wordWrap: {width: 960}, lineSpacing: 6}).setOrigin(0.5);
    FTS.ui.fit(title, 270, 60);
    this.add.text(W / 2, 520, FTS.t('tagline'), {fontFamily: F.display, fontSize: '44px', color: '#e8e6ff', align: 'center', wordWrap: {width: 900}}).setOrigin(0.5);

    const drag = FTS.LEVELS[FTS.level].drag;
    let y = 640;
    for (let i = 1; i <= 5; i++) {
      this.add.text(135, y + 4, String(i), {fontFamily: F.body, fontSize: '40px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(0.5, 0);
      const t = this.add.text(195, y, FTS.t(i === 1 && drag ? 'ruleDrag' : (i === 3 && FTS.level === 0 ? 'rule3free' : 'rule' + i)), {fontFamily: F.body, fontSize: '37px', color: '#ffffff', wordWrap: {width: 790}, lineSpacing: 4}).setOrigin(0, 0);
      y += Math.max(58, t.height + 16);
    }
    FTS.ui.levelRow(this, y + 28, () => this.scene.restart());

    const pip = this.add.sprite(150, 1720, 'pip', 0).setOrigin(0.5, 240 / 256).setScale(0.85);
    this.tweens.add({targets: pip, scaleY: 0.88, scaleX: 0.83, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
    FTS.ui.plaque(this, W / 2 + 40, 1640, FTS.t('start'), () => this.scene.start('Game'), 10, false);
    const n = save.stars.filter(Boolean).length;
    if (n) this.add.text(W / 2, 1752, FTS.t('starsFound', {n, m: FTS.STARS.length, h: save.best}), {fontFamily: F.body, fontSize: '28px', color: '#f4d18b', align: 'center', wordWrap: {width: 980}}).setOrigin(0.5, 0);
    FTS.ui.langRow(this, 1830, () => this.scene.restart());
  }
}
