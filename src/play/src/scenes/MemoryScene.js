// MemoryScene: flip two cards at a time and find the matching pictures. The level sets the number of cards
// it STARTS with (6, 12, 16, 20); every game won makes the next one bigger (6, 8, 12, 16, 20 cards). Each match names the scene (and says it, if the voice is on).
class MemoryScene extends Phaser.Scene {
  constructor() { super('Memory'); }

  init(data) { this.rung = data && data.rung !== undefined ? data.rung : [0, 2, 3, 4][FTS.level]; }     // 0..4 = 6, 8, 12, 16, 20 cards

  create() {
    const W = FTS.W, H = FTS.H, F = FTS.FONT, ui = FTS.ui;
    GameScene.makeSky(this).set(0.25, 0);
    this.add.image(W / 2, H, 'hillsFar').setOrigin(0.5, 1).setDepth(-50);
    ui.backButton(this, () => this.scene.start('Hub'));
    const [cols, rows] = [[3, 2], [4, 2], [4, 3], [4, 4], [5, 4]][Math.min(4, this.rung)];
    const pairs = cols * rows / 2;
    this.moves = 0; this.found = 0; this.first = null; this.busy = false; this.pairs = pairs;
    this.add.text(W / 2 + 40, 110, FTS.t('memoryHint'), {fontFamily: F.body, fontSize: '34px', color: '#e8e6ff', align: 'center', wordWrap: {width: 760}}).setOrigin(0.5);
    this.movesTxt = this.add.text(W - 60, 200, FTS.t('moves', {n: 0}), {fontFamily: F.body, fontSize: '36px', fontStyle: 'bold', color: '#ffdb59'}).setOrigin(1, 0.5);
    this.caption = this.add.text(W / 2, 1530, '', {fontFamily: F.display, fontSize: '50px', fontStyle: 'bold', color: '#ffdb59', align: 'center', wordWrap: {width: 940}}).setOrigin(0.5, 0);

    // eight verse pictures, then the star and the sheep when more pairs are needed
    const faces = ['card1', 'card2', 'card3', 'card4', 'card5', 'card6', 'card7', 'card8', 'star', 'pieces:lamb_1'];
    const chosen = Phaser.Utils.Array.Shuffle(faces.slice(0, 8)).slice(0, Math.min(pairs, 8)).concat(pairs > 8 ? faces.slice(8, pairs) : []);
    const deck = Phaser.Utils.Array.Shuffle(chosen.concat(chosen));
    const gap = 18, cs = Math.min(220, Math.floor((940 - (cols - 1) * gap) / cols));
    const gw = cols * cs + (cols - 1) * gap, gh = rows * cs + (rows - 1) * gap;
    const x0 = (W - gw) / 2 + cs / 2, y0 = 940 - gh / 2 + cs / 2 + 40;
    this.cards = deck.map((face, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      return this.makeCard(x0 + c * (cs + gap), y0 + r * (cs + gap), cs, face);
    });
    if (new URLSearchParams(location.search).has('test')) window.__memory = this;
  }

  makeCard(x, y, size, face) {
    const back = this.add.graphics();
    back.fillStyle(0x1b2260, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 24); back.lineStyle(6, 0xffdb59, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 24);
    const star = this.add.image(0, 0, 'star').setDisplaySize(size * 0.5, size * 0.5);
    const front = this.add.graphics();
    front.fillStyle(0xfff3d6, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 24); front.lineStyle(6, 0xc98a2b, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 24);
    const img = FTS.ui.picture(this, face); img.setScale((size - 26) / Math.max(img.width, img.height));
    const fr = this.add.container(0, 0, [front, img]).setVisible(false);
    const c = this.add.container(x, y, [back, star, fr]).setSize(size, size).setInteractive({useHandCursor: true});
    const card = {c, face, up: false, matched: false, back: [back, star], front: fr, size};
    c.on('pointerdown', () => this.tap(card));
    return card;
  }

  flip(card, up, then) {
    card.up = up;
    this.tweens.add({targets: card.c, scaleX: 0, duration: 110, onComplete: () => {
      card.back.forEach((o) => o.setVisible(!up)); card.front.setVisible(up);
      this.tweens.add({targets: card.c, scaleX: 1, duration: 110, onComplete: then});
    }});
  }

  tap(card) {
    if (this.busy || card.up || card.matched) return;
    if (navigator.vibrate) navigator.vibrate(8);
    FTS.sfx.flip();
    if (!this.first) { this.first = card; this.flip(card, true); return; }
    const a = this.first; this.first = null; this.busy = true; this.moves++;
    this.movesTxt.setText(FTS.t('moves', {n: this.moves}));
    this.flip(card, true, () => {
      if (a.face === card.face) {
        a.matched = card.matched = true; this.found++;
        [a, card].forEach((k) => this.tweens.add({targets: k.c, scale: 1.1, duration: 160, yoyo: true}));
        const m = /^card(\d)$/.exec(a.face);
        const cap = m ? FTS.L.stars[+m[1] - 1] : (a.face === 'star' ? '★' : FTS.L.pieces.lamb);
        this.caption.setText(cap); FTS.speak(cap);
        if (navigator.vibrate) navigator.vibrate([10, 30, 10]);
        FTS.sfx.match();
        this.busy = false;
        if (this.found === this.pairs) this.time.delayedCall(900, () => this.win());
      } else {
        this.time.delayedCall(900, () => { this.flip(a, false); this.flip(card, false, () => { this.busy = false; }); });
      }
    });
  }

  win() {
    const W = FTS.W, ui = FTS.ui, key = 'fts-mem-r' + this.rung, best = FTS.get(key, 0);
    if (!best || this.moves < best) FTS.set(key, this.moves);
    const bestNow = Math.min(best || 1e9, this.moves);
    FTS.sfx.win(); FTS.speak(FTS.t('memoryDone'));
    this.add.rectangle(0, 0, W, FTS.H, 0x02030f, 0.62).setOrigin(0).setDepth(89).setInteractive();
    const pc = ui.parchment(this, W / 2, 840, 0.95), y0 = pc.inner(0.215) + 80;
    const head = ui.text(this, W / 2, y0, FTS.t('memoryDone'), {style: {fontSize: '54px', fontStyle: 'bold', wordWrap: {width: 620}}}); ui.fit(head, 150, 30);
    ui.text(this, W / 2, y0 + 170, String(this.moves), {style: {fontSize: '150px', fontStyle: 'bold', color: '#8a4a14'}});
    ui.text(this, W / 2, y0 + 350, FTS.t('moves', {n: this.moves}) + ' · ' + FTS.t('best', {n: bestNow}), {style: {fontFamily: FTS.FONT.body, fontSize: '34px', wordWrap: {width: 620}}});
    ui.plaque(this, W / 2, pc.top + pc.h + 120, FTS.t('playAgain'), () => this.scene.restart({rung: Math.min(4, this.rung + 1)}));
    ui.plaque(this, W / 2, pc.top + pc.h + 320, FTS.t('menu'), () => this.scene.start('Hub'));
  }
}
