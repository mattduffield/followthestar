// PuzzleScene: drag the pieces of one of the eight verse pictures into place. The level sets the number of pieces
// (4, 9, 16, 25) it STARTS with; every picture finished makes the next one harder (up to 25), so it grows with the player.
// Finishing the picture opens its verse. Pieces snap into place when they are close.
class PuzzleScene extends Phaser.Scene {
  constructor() { super('Puzzle'); }

  init(data) {
    this.rung = data && data.rung !== undefined ? data.rung : FTS.level;      // how big the grid is: 0 = 2x2 ... 3 = 5x5
    const done = FTS.get('fts-puzzles', []);
    let pool = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => done.indexOf(i) < 0);
    if (!pool.length) pool = [0, 1, 2, 3, 4, 5, 6, 7];
    if (data && data.pic !== undefined && !(data.next)) pool = [data.pic];
    this.pic = Phaser.Utils.Array.GetRandom(pool.length > 1 && this.lastPic !== undefined ? pool.filter((i) => i !== this.lastPic) : pool);
    this.key = 'pz' + (this.pic + 1);
  }

  preload() { if (!this.textures.exists(this.key)) this.load.image(this.key, 'assets/' + this.key + '.webp'); }

  create() {
    const W = FTS.W, H = FTS.H, F = FTS.FONT, ui = FTS.ui;
    GameScene.makeSky(this).set(0.25, 0);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);
    ui.backButton(this, () => this.scene.start('Hub'));
    const [cols, rows] = [[2, 2], [3, 3], [4, 4], [5, 5]][Math.min(3, this.rung)];
    const cs = 720 / cols, bx = (W - 720) / 2, by = 330;
    this.total = cols * rows; this.locked = 0;
    this.add.text(W / 2 + 40, 110, FTS.t('puzzleHint'), {fontFamily: F.body, fontSize: '34px', color: '#e8e6ff', align: 'center', wordWrap: {width: 760}}).setOrigin(0.5);
    this.count = this.add.text(W - 60, 200, '0 / ' + this.total, {fontFamily: F.body, fontSize: '36px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(1, 0.5);

    // the board: a faint picture to follow (fainter on harder levels) and the grid
    this.add.rectangle(W / 2, by + 360, 740, 740, 0x070b22, 0.7).setStrokeStyle(6, 0xffdb59, 0.9).setDepth(0);
    const ghost = this.add.image(W / 2, by + 360, this.key).setAlpha([0.4, 0.26, 0.16, 0][FTS.level]).setDepth(1);
    const grid = this.add.graphics().setDepth(1).lineStyle(2, 0xffdb59, 0.35);
    for (let i = 1; i < cols; i++) grid.lineBetween(bx + i * cs, by, bx + i * cs, by + 720);
    for (let j = 1; j < rows; j++) grid.lineBetween(bx, by + j * cs, bx + 720, by + j * cs);
    this.ghost = ghost;

    const tex = this.textures.get(this.key);
    const snap = cs * (FTS.level === 0 ? 0.6 : 0.42);
    // the loose pieces sit in neat slots under the board, in a shuffled order, each a little off-centre
    const trayTop = by + 720 + 70, trayH = H - 70 - trayTop, step = cs + 8;
    const tcols = Math.max(1, Math.floor((W - 40) / step)), trows = Math.max(Math.ceil(this.total / tcols), Math.floor(trayH / step));
    const ystep = Math.min(step, trayH / trows);   // always a slot for every piece: squeeze the rows a little if the tray is short
    const slots = Phaser.Utils.Array.Shuffle(Array.from({length: tcols * trows}, (_, i) => i));
    const tw = tcols * step;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const name = 'p' + r + '_' + c;
      if (!tex.has(name)) tex.add(name, 0, c * cs, r * cs, cs, cs);
      const tx = bx + c * cs + cs / 2, ty = by + r * cs + cs / 2;
      const slot = slots[r * cols + c] % (tcols * trows);
      const x = (W - tw) / 2 + (slot % tcols) * step + step / 2 + Phaser.Math.Between(-4, 4), y = trayTop + Math.floor(slot / tcols) * ystep + ystep / 2 + Phaser.Math.Between(-4, 4);
      const p = this.add.image(x, y, this.key, name).setDepth(5).setInteractive({draggable: true, useHandCursor: true});
      p.setData({tx, ty});
      // a thin edge so a piece can be seen on the picture
      p.postFX && p.postFX.addGlow(0x000000, 2, 0, false, 0.1, 6);
    }
    this.input.on('dragstart', (ptr, o) => { o.setDepth(20); this.tweens.add({targets: o, scale: 1.05, duration: 90}); });
    this.input.on('drag', (ptr, o, x, y) => { o.x = x; o.y = y; });
    this.input.on('dragend', (ptr, o) => {
      this.tweens.add({targets: o, scale: 1, duration: 90});
      const tx = o.getData('tx'), ty = o.getData('ty');
      if (Phaser.Math.Distance.Between(o.x, o.y, tx, ty) < snap) {
        o.disableInteractive(); o.setDepth(3);
        this.tweens.add({targets: o, x: tx, y: ty, duration: 120, ease: 'Sine.out'});
        if (navigator.vibrate) navigator.vibrate(12);
        FTS.sfx.snap();
        this.locked++; this.count.setText(this.locked + ' / ' + this.total);
        if (this.locked === this.total) this.time.delayedCall(350, () => this.win());
      } else { o.setDepth(5); o.x = Phaser.Math.Clamp(o.x, cs / 2, W - cs / 2); o.y = Phaser.Math.Clamp(o.y, 200, H - cs / 2); }
    });
    if (new URLSearchParams(location.search).has('test')) window.__puzzle = this;
  }

  win() {
    const W = FTS.W;
    this.ghost.setAlpha(1);
    const done = FTS.get('fts-puzzles', []); if (done.indexOf(this.pic) < 0) { done.push(this.pic); FTS.set('fts-puzzles', done); }
    if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
    FTS.sfx.win();
    for (let i = 0; i < 26; i++) {      // a burst of little stars
      const s = this.add.image(W / 2, 700, 'star').setScale(0.14).setDepth(30);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2), d = Phaser.Math.Between(240, 520);
      this.tweens.add({targets: s, x: W / 2 + Math.cos(a) * d, y: 700 + Math.sin(a) * d, angle: 360, alpha: 0, duration: 1100, ease: 'Cubic.out', onComplete: () => s.destroy()});
    }
    this.time.delayedCall(1200, () => {
      FTS.ui.verseCard(this, this.pic, FTS.t('nextPicture'), (parts) => { parts.forEach((o) => o.destroy()); this.lastPic = this.pic; this.scene.restart({next: true, rung: Math.min(3, this.rung + 1)}); });
    });
  }
}
