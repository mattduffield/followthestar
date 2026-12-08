// BootScene: loads the pieces atlas and the physics outlines, waits for the fonts, then shows the menu.
// Backgrounds that don't have art yet are drawn in code (see GameScene.drawBackdrop).
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const w = FTS.W;
    const bar = this.add.rectangle(w / 2, FTS.H / 2, 0, 14, 0xffdb59);
    this.load.on('progress', (p) => { bar.width = 560 * p; });
    this.load.atlas('pieces', 'assets/pieces.png', 'assets/pieces.json');
    this.load.spritesheet('pip', 'assets/pip.png', {frameWidth: 256, frameHeight: 256});   // 0 stand, 1 cheer, 2 oops, 3 wave, 4 look up, 5 laugh
    for (let i = 1; i <= 4; i++) this.load.image('sky' + i, 'assets/sky' + i + '.jpg');
    this.load.image('stars1', 'assets/stars1.jpg');
    this.load.image('stars2', 'assets/stars2.jpg');
    this.load.image('platform', 'assets/platform.webp');
    this.load.image('stable', 'assets/stable.webp');
    this.load.image('hillsFar', 'assets/hills-far.webp');
    this.load.image('hillsNear', 'assets/hills-near.webp');
    for (let i = 1; i <= 4; i++) this.load.image('cloud' + i, 'assets/cloud' + i + '.webp');
    this.load.image('star', 'assets/star.webp');
    this.load.image('parchment', 'assets/parchment.webp');
    this.load.image('plaque', 'assets/plaque.webp');
    for (let i = 1; i <= 8; i++) this.load.image('card' + i, 'assets/card' + i + '.webp');   // the verse pictures, one for each star
    this.load.json('shapes', 'assets/shapes.json');
  }

  create() {
    const go = () => this.scene.start('Menu');
    // the title and numbers use Merienda; wait for it so the first screen isn't in the wrong font
    if (document.fonts && document.fonts.load) {
      const cyr = 'Привіт';   // the Cyrillic letters are a separate download (Kurale, under Merienda's name)
      Promise.race([Promise.all([document.fonts.load('700 40px Merienda'), document.fonts.load('700 40px Merienda', cyr), document.fonts.load('700 40px Inter'), document.fonts.load('700 40px Inter', cyr)]), new Promise((r) => setTimeout(r, 2500))]).then(go, go);
    } else go();
  }
}
