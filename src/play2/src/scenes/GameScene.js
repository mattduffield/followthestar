// GameScene: swing a piece, tap to drop it, Matter keeps the tower honest.
// World: x 0..1080, the platform top is at PLAT_Y, "up" is negative y. The camera climbs with the tower.
const PLAT_Y = 1500;       // top of the platform
const DROP_GAP = 480;      // how far above the tower top the held piece swings
const CAM_TOP_AT = 1100;   // where the tower top sits on screen once the camera starts climbing
const LIVES = 3;

class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  // The sky: four gradients fixed to the screen that cross-fade as the tower climbs (dusk, night, deep night, golden glow),
  // with two star fields added over them that drift slowly. p is 0 at the bottom and 1 at the last star.
  static makeSky(scene) {
    const skies = [1, 2, 3, 4].map((n) => scene.add.image(FTS.W / 2, FTS.H / 2, 'sky' + n).setDisplaySize(FTS.W, FTS.H).setScrollFactor(0).setDepth(-100 + n * 0.1));
    const dust = scene.add.tileSprite(0, 0, FTS.W, FTS.H, 'stars2').setOrigin(0).setScrollFactor(0).setDepth(-98).setBlendMode(Phaser.BlendModes.ADD);
    const big = scene.add.tileSprite(0, 0, FTS.W, FTS.H, 'stars1').setOrigin(0).setScrollFactor(0).setDepth(-97).setBlendMode(Phaser.BlendModes.ADD);
    const pulse = {k: 0.6};
    scene.tweens.add({targets: pulse, k: 1, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
    return {
      set(p, scroll) {
        const u = Phaser.Math.Clamp(p, 0, 1) * 3;
        skies.forEach((im, i) => im.setAlpha(Math.max(0, 1 - Math.abs(u - i))));
        const night = (0.04 + 0.42 * Phaser.Math.Clamp((p - 0.1) / 0.5, 0, 1)) * (1 - 0.8 * Phaser.Math.Clamp((p - 0.7) / 0.3, 0, 1));   // the stars come out as it gets dark and thin out in the golden glow
        dust.setAlpha(night * 0.8); big.setAlpha(night * pulse.k);
        dust.tilePositionY = -scroll * 0.06; big.tilePositionY = -scroll * 0.14;
      }
    };
  }

  create() {
    const W = FTS.W;
    this.save = FTS.load();
    this.lives = LIVES;
    this.over = false;
    this.bodies = [];          // pieces on the tower: {sp, born, counted}
    this.runH = 0;
    this.maxH = 0;
    this.starTimer = 0;
    this.reached = new Set();
    this.angle = 0;            // held piece turn, in quarter turns
    this.clock = 0;
    this.shapes = this.cache.json.get('shapes');
    this.cameras.main.setBounds(-2000, -100000, 4000, 100000 + FTS.H + 600);

    this.sky = GameScene.makeSky(this);
    this.skyP = 0;
    this.drawPlatform();
    this.buildHud();
    this.starMark = this.add.container(W / 2, 0).setDepth(5);
    this.drawStarMarker();

    this.rotBtn = this.add.circle(110, FTS.H - 330, 70, 0x070b22, 0.75).setStrokeStyle(6, 0xffdb59).setScrollFactor(0).setDepth(50).setInteractive();
    this.add.text(110, FTS.H - 332, '↻', {fontFamily: 'Inter, Arial', fontSize: '84px', color: '#ffdb59'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
    this.rotBtn.on('pointerdown', () => { this.turns++; this.angle = this.turns % 4; this.tweenHeld(); });
    this.input.on('pointerdown', (p, over) => { if (!over.length) this.drop(); });
    this.input.keyboard.on('keydown-SPACE', () => this.drop());
    this.input.keyboard.on('keydown-R', () => { this.turns++; this.angle = this.turns % 4; this.tweenHeld(); });

    // Pip stands beside the platform and reacts; he scrolls away as the tower climbs
    this.pip = this.add.sprite(W / 2 + 390, PLAT_Y + 30, 'pip', 4).setOrigin(0.5, 240 / 256).setDepth(2).setFlipX(true);
    this.matter.add.rectangle(W / 2, PLAT_Y + 60, 560, 120, {isStatic: true, friction: 1, label: 'platform'});

    this.spawnHeld();
    this.camY = 0;
    if (new URLSearchParams(location.search).has('test')) window.__stack2 = this;
  }

  // ---------- drawing (stand-ins until the Firefly art arrives) ----------
  // The ground: far and near hills that drift slower than the tower (so they feel distant), the stable behind the stack,
  // and the platform the first piece lands on. The pieces rest on PLAT_Y, which is the middle of the platform's planks.
  drawPlatform() {
    const W = FTS.W;
    const fill = this.textures.getPixel(540, 320, 'hillsFar');   // the dark purple at the bottom of the far hills continues below them
    this.hills = [];
    this.add.rectangle(0, PLAT_Y + 150, W, 1000, Phaser.Display.Color.GetColor(fill.red, fill.green, fill.blue)).setOrigin(0, 0).setScrollFactor(0, 0.18).setDepth(-60);
    this.hills.push(this.add.image(W / 2, PLAT_Y + 160, 'hillsFar').setOrigin(0.5, 1).setScrollFactor(0, 0.18).setDepth(-50));
    this.hills.push(this.add.image(W / 2, PLAT_Y + 25, 'hillsNear').setOrigin(0.5, 1).setScrollFactor(0, 0.35).setDepth(-40));
    this.stable = this.add.image(W / 2, PLAT_Y - 38, 'stable').setOrigin(0.5, 1).setDepth(0);
    this.add.image(W / 2, PLAT_Y - 55, 'platform').setOrigin(0.5, 0).setDepth(1);
  }

  drawStarMarker() {
    this.starMark.removeAll(true);
    const i = this.nextStar();
    if (i < 0) return;
    const g = this.add.graphics();
    g.lineStyle(4, 0xffdb59, 0.7);
    for (let x = -480; x < 480; x += 36) g.lineBetween(x, 0, x + 18, 0);
    const star = this.add.star(0, -20, 5, 24, 56, 0xffdb59).setStrokeStyle(4, 0xfff3b0);
    const lab = this.add.text(-470, -34, 'STAR ' + (i + 1), {fontFamily: 'Inter, Arial', fontSize: '28px', fontStyle: 'bold', color: '#ffdb59'});
    this.starMark.add([g, star, lab]);
    this.starMark.y = PLAT_Y - FTS.STARS[i].h;
    this.tweens.add({targets: star, scale: 1.2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
  }

  buildHud() {
    const W = FTS.W, f = (px, c, w = 'bold', fam = 'Merienda, Georgia, serif') => ({fontFamily: fam, fontSize: px + 'px', fontStyle: w, color: c});
    const fix = (o) => { o.setScrollFactor(0).setDepth(60); if (o.setShadow) o.setShadow(0, 3, '#000000', 8, false, true); return o; };
    fix(this.add.text(40, 36, 'HEIGHT', f(26, '#f4d18b', 'bold', 'Inter, Arial')));
    this.hTxt = fix(this.add.text(40, 66, '0', f(110, '#ffdb59')));
    this.bTxt = fix(this.add.text(40, 206, 'Best ' + this.save.best, f(34, '#cfd3f5', 'normal', 'Inter, Arial')));
    fix(this.add.text(W - 40, 36, 'TRIES', f(26, '#f4d18b', 'bold', 'Inter, Arial'))).setOrigin(1, 0);
    this.lTxt = fix(this.add.text(W - 40, 70, '★★★', f(80, '#ffdb59', 'bold', 'Inter, Arial'))).setOrigin(1, 0);
    this.vBox = fix(this.add.rectangle(36, FTS.H - 250, W - 72, 214, 0x070b22, 0.8).setOrigin(0).setStrokeStyle(3, 0xffdb59, 0.35));
    this.vTitle = fix(this.add.text(64, FTS.H - 236, '', f(30, '#ffdb59', 'bold', 'Inter, Arial')));
    this.vTxt = fix(this.add.text(64, FTS.H - 194, '', {...f(36, '#e8e6ff', 'normal', 'Inter, Arial'), wordWrap: {width: W - 130}, lineSpacing: 6}));
    this.banner = this.add.container(W / 2, -400).setScrollFactor(0).setDepth(70);
    const bg = this.add.rectangle(0, 0, W - 72, 420, 0xffdb59).setStrokeStyle(4, 0xfff3b0);
    this.bT = this.add.text(0, -150, '', {...f(46, '#2b1a08'), align: 'center', wordWrap: {width: W - 150}}).setOrigin(0.5);
    this.bV = this.add.text(0, 10, '', {...f(34, '#2b1a08', 'normal', 'Inter, Arial'), align: 'center', wordWrap: {width: W - 160}, lineSpacing: 6}).setOrigin(0.5);
    this.bR = this.add.text(0, 162, '', f(34, '#2b1a08', 'bold', 'Inter, Arial')).setOrigin(0.5);
    this.banner.add([bg, this.bT, this.bV, this.bR]);
  }

  // ---------- the held piece ----------
  pickType() {
    const keys = Object.keys(FTS.TYPES);
    let tot = 0; keys.forEach((k) => { tot += FTS.TYPES[k].weight; });
    let r = Math.random() * tot;
    for (const k of keys) { r -= FTS.TYPES[k].weight; if (r <= 0) return k; }
    return keys[0];
  }

  spawnHeld() {
    if (this.over) return;
    this.type = this.pickType();
    this.variant = 1 + Math.floor(Math.random() * FTS.TYPES[this.type].frames);
    this.frame = this.type + '_' + this.variant;
    this.angle = 0; this.turns = 0;
    this.held = this.add.image(FTS.W / 2, this.holdY(), 'pieces', this.frame).setDepth(10);
    const t = FTS.TYPES[this.type];
    const nm = this.type === 'gift' ? FTS.GIFT_NAMES[this.variant - 1] : t.name;
    this.vTitle.setText(nm.toUpperCase() + ' · ' + t.ref);
    this.vTxt.setText(t.text);
    this.held.setAlpha(0); this.tweens.add({targets: this.held, alpha: 1, duration: 160});
  }

  tweenHeld() {
    if (!this.held) return;
    this.tweens.add({targets: this.held, angle: this.turns * 90, duration: 120, ease: 'Sine.out'});
    if (navigator.vibrate) navigator.vibrate(8);
  }

  towerTop() { // world y of the top of the settled tower (PLAT_Y when empty)
    let top = PLAT_Y;
    for (const b of this.bodies) {
      if (!b.sp.body) continue;
      if (this.time.now - b.born < 900) continue;
      if (b.sp.body.speed > 0.7) continue;
      top = Math.min(top, b.sp.body.bounds.min.y);
    }
    return top;
  }

  holdY() { return (this.topY === undefined ? PLAT_Y : this.topY) - DROP_GAP; }

  drop() {
    if (this.over || !this.held || this.dropping) return;
    const h = this.held, ang = this.angle * 90;
    const verts = this.shapes[this.frame].map(([x, y]) => ({x, y}));
    const sp = this.matter.add.sprite(h.x, h.y, 'pieces', this.frame, {
      shape: {type: 'fromVerts', verts},
      density: FTS.TYPES[this.type].dens, friction: 0.9, frictionStatic: 1.2, restitution: 0, frictionAir: 0.004
    });
    sp.setDepth(8).setAngle(ang);
    sp.setVelocity(0, 0);
    this.bodies.push({sp, born: this.time.now});
    h.destroy(); this.held = null; this.dropping = true;
    this.time.delayedCall(650, () => { this.dropping = false; this.spawnHeld(); });
    if (navigator.vibrate) navigator.vibrate(12);
  }

  // Pip shows a frame for a moment, then goes back to looking up; a hop when he is happy
  pipReact(frame, hop) {
    if (!this.pip) return;
    this.pip.setFrame(frame);
    if (hop) this.tweens.add({targets: this.pip, y: this.pip.y - 50, duration: 180, yoyo: true, repeat: 2, ease: 'Sine.out'});
    this.time.delayedCall(2200, () => { if (this.pip && !this.over) this.pip.setFrame(4); });
  }

  // ---------- stars ----------
  nextStar() { for (let i = 0; i < FTS.STARS.length; i++) if (!this.save.stars[i] && !this.reached.has(i)) return i; return -1; }

  reachStar(i) {
    const st = FTS.STARS[i];
    this.reached.add(i); this.save.stars[i] = true; FTS.store(this.save);
    this.bT.setText('★ Star ' + (i + 1) + ' of ' + FTS.STARS.length + ': ' + st.t);
    this.bV.setText('“' + st.v + '”'); this.bR.setText(st.ref + ' · KJV');
    this.pipReact(1, true);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({targets: this.banner, y: 520, duration: 500, ease: 'Back.out', hold: 0});
    this.time.delayedCall(6500, () => { if (this.banner) this.tweens.add({targets: this.banner, y: -400, duration: 400}); });
    if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
    this.drawStarMarker();
  }

  // ---------- the end ----------
  gameOver() {
    this.over = true;
    if (this.held) { this.held.destroy(); this.held = null; }
    this.save.best = Math.max(this.save.best, Math.round(this.maxH)); FTS.store(this.save);
    const W = FTS.W, found = this.save.stars.filter(Boolean).length;
    const fix = (o) => o.setScrollFactor(0).setDepth(80);
    fix(this.add.rectangle(0, 0, W, FTS.H, 0x030514, 0.7).setOrigin(0));
    fix(this.add.rectangle(W / 2, 930, 900, 960, 0x0e0c2a, 0.96).setStrokeStyle(4, 0xffdb59, 0.6));
    const t = (y, s, px, c, w = 'bold', fam = 'Merienda, Georgia, serif') => fix(this.add.text(W / 2, y, s, {fontFamily: fam, fontSize: px + 'px', fontStyle: w, color: c, align: 'center', wordWrap: {width: 800}})).setOrigin(0.5);
    t(580, 'The tower fell!', 76, '#ffdb59');
    t(740, String(Math.round(this.maxH)), 150, '#ffdb59');
    t(850, 'Height this time · Best ' + this.save.best, 36, '#aeb1de', 'normal', 'Inter, Arial');
    t(960, found >= FTS.STARS.length ? 'You found all ' + found + ' stars!' : found + ' of ' + FTS.STARS.length + ' stars found. Next star at ' + FTS.STARS[Math.max(0, this.save.stars.findIndex((x, i) => !x))].h + '.', 40, '#dcdcf8', 'normal', 'Inter, Arial');
    const btn = (y, label, fill, color, fn) => {
      const g = fix(this.add.rectangle(W / 2, y, 700, 130, fill, fill === 0 ? 0 : 1)).setInteractive();
      if (fill === 0) g.setStrokeStyle(4, 0xffdb59, 0.7);
      fix(this.add.text(W / 2, y, label, {fontFamily: 'Inter, Arial', fontSize: '54px', fontStyle: 'bold', color})).setOrigin(0.5);
      g.on('pointerdown', fn);
    };
    btn(1130, 'Play again', 0xffdb59, '#2b1a08', () => this.scene.restart());
    btn(1290, 'Menu', 0, '#ffdb59', () => this.scene.start('Menu'));
  }

  update(time, delta) {
    if (this.over) return;
    this.clock += delta / 1000;
    const W = FTS.W;

    // fell off?
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.sp.y > PLAT_Y + 200 && this.lives > 0) {
        b.sp.destroy(); this.bodies.splice(i, 1);
        this.lives--;
        this.lTxt.setText('★'.repeat(Math.max(0, this.lives)) + '☆'.repeat(LIVES - Math.max(0, this.lives)));
        this.cameras.main.shake(180, 0.004);
        this.pipReact(2, false);
        if (navigator.vibrate) navigator.vibrate(40);
        if (this.lives <= 0) { this.over = true; this.time.delayedCall(500, () => { this.over = false; this.gameOver(); }); return; }
      }
    }

    // height
    this.topY = this.towerTop();
    this.runH = PLAT_Y - this.topY;
    if (this.runH > this.maxH) this.maxH = this.runH;
    this.hTxt.setText(String(Math.round(this.runH)));
    const ni = this.nextStar();
    if (ni >= 0 && this.runH >= FTS.STARS[ni].h) { this.starTimer += delta / 1000; if (this.starTimer > 1.1) { this.reachStar(ni); this.starTimer = 0; } } else this.starTimer = Math.max(0, this.starTimer - delta / 500);

    // the camera climbs with the tower
    const want = Math.min(0, this.topY - CAM_TOP_AT);
    this.camY += (want - this.camY) * Math.min(1, delta / 400);
    this.cameras.main.scrollY = this.camY;
    this.skyP += ((this.runH / FTS.STARS[FTS.STARS.length - 1].h) - this.skyP) * Math.min(1, delta / 1500);
    this.sky.set(this.skyP, this.camY);
    const dim = Math.round(255 - 95 * Phaser.Math.Clamp(this.skyP * 1.6, 0, 1));
    this.hills.forEach((h) => h.setTint(Phaser.Display.Color.GetColor(dim, dim, Math.min(255, dim + 20))));

    // the held piece swings above the tower
    if (this.held) {
      const speed = 1.15 + Math.min(1.1, this.maxH / 2200);
      const fr = this.held.frame, wide = (this.angle % 2 ? fr.height : fr.width);
      const amp = W / 2 - wide / 2 - 50;
      this.held.x = W / 2 + Math.sin(this.clock * speed * 2.1) * amp;
      const targetY = this.topY - DROP_GAP;
      this.held.y += (targetY - this.held.y) * Math.min(1, delta / 250);
    }
  }
}
