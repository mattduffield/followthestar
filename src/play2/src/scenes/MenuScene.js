// MenuScene: the title, the rules, Start.
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    const W = FTS.W, H = FTS.H, save = FTS.load();
    GameScene.makeSky(this).set(0, 0);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);
    const font = (px, c = '#ffdb59', w = 700) => ({fontFamily: 'Merienda, Georgia, serif', fontSize: px + 'px', fontStyle: w === 700 ? 'bold' : 'normal', color: c, align: 'center'});
    this.add.text(W / 2, 360, 'Stack the Stable', font(120)).setOrigin(0.5).setWordWrapWidth(900);
    this.add.text(W / 2, 640, 'Build the stable up to the star.', {...font(44, '#e8e6ff', 400), wordWrap: {width: 900}}).setOrigin(0.5);
    const rules = ['Tap to drop the piece.', 'Turn it with the ↻ button to make it fit.', 'Don’t let pieces fall. You get 3 tries.', 'Reach a star to unlock a Bible verse.'];
    rules.forEach((r, i) => {
      this.add.text(150, 830 + i * 120, String(i + 1), {fontFamily: 'Inter, Arial', fontSize: '46px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(0.5);
      this.add.text(210, 830 + i * 120, r, {fontFamily: 'Inter, Arial', fontSize: '42px', color: '#ffffff', wordWrap: {width: 720}, lineSpacing: 6}).setOrigin(0, 0.5);
    });
    const pip = this.add.sprite(W / 2, 1500, 'pip', 0).setOrigin(0.5, 240 / 256).setScale(1.15);
    this.tweens.add({targets: pip, scaleY: 1.19, scaleX: 1.13, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
    const n = save.stars.filter(Boolean).length;
    if (n) this.add.text(W / 2, 1800, 'Stars found: ' + n + ' of ' + FTS.STARS.length + ' · Best height ' + save.best, font(38, '#aeb1de', 400)).setOrigin(0.5);
    this.button(W / 2, 1650, 'Start', () => this.scene.start('Game'));
  }

  button(x, y, label, fn) {
    const g = this.add.rectangle(x, y, 560, 150, 0xffdb59).setInteractive({useHandCursor: true});
    const t = this.add.text(x, y, label, {fontFamily: 'Inter, Arial, sans-serif', fontSize: '64px', fontStyle: 'bold', color: '#2b1a08'}).setOrigin(0.5);
    g.on('pointerdown', () => { this.tweens.add({targets: [g, t], scale: 0.95, duration: 70, yoyo: true, onComplete: fn}); });
    return g;
  }
}
