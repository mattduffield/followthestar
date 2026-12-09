// GameScene: swing a piece, tap to drop it, Matter keeps the tower honest.
// World: x 0..1080, the platform top is at PLAT_Y, "up" is negative y. The camera climbs with the tower.
const PLAT_Y = 1500;       // top of the platform
const DROP_GAP = 300;      // how far above the tower top the held piece swings (a short fall lands softly, so pieces stay where they land)
const CAM_TOP_AT = 1100;   // where the tower top sits on screen once the camera starts climbing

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
    this.cfg = FTS.LEVELS[FTS.level];
    this.unlimited = this.cfg.lives === 0;
    this.maxLives = this.unlimited ? 99 : this.cfg.lives;
    this.lives = this.unlimited ? 99 : this.cfg.lives;
    this.dragMode = this.cfg.drag;
    this.dragging = false; this.dragX = FTS.W / 2; this.topS = PLAT_Y;
    this.over = false; this.modal = false;
    this.level = FTS.level;     // 0 Little Lamb, 1 Shepherd, 2 Priest, 3 Wise Man
    this.dropCount = 0; this.streak = 0; this.steady = 0; this.pendingQ = false; this.askedHarder = false;
    this.bodies = [];          // pieces on the tower: {sp, born, counted}
    this.runH = 0;
    this.maxH = 0;
    this.starTimer = 0;
    this.reached = new Set();
    this.angle = 0;            // held piece turn, in quarter turns
    this.clock = 0;
    this.shapes = this.cache.json.get('shapes');
    // a steadier simulation: more solving passes per step, so stacked pieces rest instead of creeping and sliding
    const eng = this.matter.world.engine;
    eng.positionIterations = 12; eng.velocityIterations = 8; eng.constraintIterations = 4;
    this.matter.world.on('collisionstart', (ev) => ev.pairs.forEach((pr) => [pr.bodyA, pr.bodyB].forEach((bd) => { if (bd.gameObject && bd.gameObject.setData) { if (!bd.gameObject.getData('touched') && this.bodies.some((b) => b.sp === bd.gameObject)) FTS.sfx.land(ev.pairs[0] ? Math.abs(bd.velocity.y) : 3, bd.gameObject.frame && bd.gameObject.frame.name); bd.gameObject.setData('touched', true); } })));
    this.cameras.main.setBounds(-2000, -100000, 4000, 100000 + FTS.H + 600);

    this.sky = GameScene.makeSky(this);
    this.skyP = 0;
    this.drawPlatform();
    this.buildHud();
    FTS.ui.backButton(this, () => { FTS.stopSpeak(); this.scene.start('Hub'); }, 80, 350);   // a way out to the main menu
    FTS.ui.soundButton(this, 215, 350);
    this.starMark = this.add.container(W / 2, 0).setDepth(5);
    this.drawStarMarker();

    this.rotBtn = this.add.circle(110, FTS.H - 330, 70, 0x070b22, 0.75).setStrokeStyle(6, 0xffdb59).setScrollFactor(0).setDepth(50).setInteractive();
    this.add.text(110, FTS.H - 332, '↻', {fontFamily: 'Inter, Arial', fontSize: '84px', color: '#ffdb59'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
    this.rotBtn.on('pointerdown', () => { this.turns++; this.angle = this.turns % 4; this.tweenHeld(); });
    // drag levels: the piece follows your finger and drops when you let go (a quick tap drops it where you tapped);
    // the hardest level swings the piece and a tap drops it
    this.input.on('pointerdown', (p, over) => {
      if (over.length || this.modal || this.over) return;
      if (!this.dragMode) { this.drop(); return; }
      if (!this.held) return;
      this.dragging = true; this.dragX = p.x; this.held.x = this.clampX(p.x);
    });
    this.input.on('pointermove', (p) => { if (this.dragging) this.dragX = p.x; });
    this.input.on('pointerup', (p) => { if (this.dragging) { this.dragging = false; if (this.held) { this.held.x = this.clampX(p.x); this.drop(); } } });
    this.input.keyboard.on('keydown-SPACE', () => this.drop());
    this.input.keyboard.on('keydown-LEFT', () => { this.dragX = (this.held ? this.held.x : 540) - 40; if (this.held) this.held.x = this.clampX(this.dragX); });
    this.input.keyboard.on('keydown-RIGHT', () => { this.dragX = (this.held ? this.held.x : 540) + 40; if (this.held) this.held.x = this.clampX(this.dragX); });
    this.input.keyboard.on('keydown-R', () => { this.turns++; this.angle = this.turns % 4; this.tweenHeld(); });

    // Pip stands beside the platform and reacts; he scrolls away as the tower climbs
    this.pip = this.add.sprite(W / 2 + 390, PLAT_Y + 30, 'pip', 4).setOrigin(0.5, 240 / 256).setDepth(2).setFlipX(true);
    this.matter.add.rectangle(W / 2, PLAT_Y + 60, 560, 120, {isStatic: true, friction: 1, label: 'platform'});

    this.guide = this.add.graphics().setDepth(9);   // the dotted line that shows where the held piece will land
    this.spawnHeld();
    this.camY = 0;
    this.setLives();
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
    // clouds: they drift sideways and sink more slowly than the tower rises (half speed), so they feel high up
    const rnd = new Phaser.Math.RandomDataGenerator(['fts-clouds']);
    [-1500, -1150, -800, -450, -100, 250, 600, 950, 1250].forEach((y, i) => {
      const c = this.add.image(rnd.between(120, W - 120), y, 'cloud' + (1 + (i % 4))).setScrollFactor(0, 0.5).setDepth(-45)
        .setScale(rnd.realInRange(0.38, 0.8)).setAlpha(0.85).setFlipX(rnd.pick([true, false]));
      this.tweens.add({targets: c, x: c.x + rnd.pick([-1, 1]) * rnd.between(60, 140), duration: rnd.between(16000, 30000), yoyo: true, repeat: -1, ease: 'Sine.inOut'});
      this.hills.push(c);   // dims with the hills as it gets dark
    });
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
    const star = this.add.image(0, -30, 'star').setScale(0.55);
    const lab = this.add.text(-470, -34, FTS.t('starOf', {n: i + 1, m: FTS.STARS.length}), {fontFamily: FTS.FONT.body, fontSize: '28px', fontStyle: 'bold', color: '#ffdb59'});
    this.starMark.add([g, star, lab]);
    this.starMark.y = PLAT_Y - FTS.STARS[i].h;
    this.tweens.add({targets: star, scale: 0.68, angle: {from: -6, to: 6}, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut'});
  }

  buildHud() {
    const W = FTS.W, F = FTS.FONT, f = (px, c, w = 'bold', fam = F.display) => ({fontFamily: fam, fontSize: px + 'px', fontStyle: w, color: c});
    const fix = (o) => { o.setScrollFactor(0).setDepth(60); if (o.setShadow) o.setShadow(0, 3, '#000000', 6, false, true); return o; };
    // the numbers sit on dark panels so they can be read against any sky
    const panel = (x, y, w, h) => { const g = this.add.graphics().setScrollFactor(0).setDepth(59); g.fillStyle(0x050818, 0.78).fillRoundedRect(x, y, w, h, 26); g.lineStyle(3, 0xffdb59, 0.55).strokeRoundedRect(x, y, w, h, 26); return g; };
    panel(20, 20, 330, 250);
    fix(this.add.text(48, 38, FTS.t('height'), f(26, '#f4d18b', 'bold', F.body)));
    this.hTxt = fix(this.add.text(48, 66, '0', f(116, '#ffe680'))); this.hTxt.setStroke('#2a1a00', 8);
    this.bTxt = fix(this.add.text(48, 206, FTS.t('best', {n: this.save.best}), f(34, '#e6e8ff', 'normal', F.body)));
    panel(368, 20, 284, 150);                                       // the next piece
    fix(this.add.text(510, 34, FTS.t('next'), f(24, '#f4d18b', 'bold', F.body))).setOrigin(0.5, 0);
    this.nextImg = fix(this.add.image(510, 108, 'pieces', 'hay_1')).setVisible(false);
    this.triesPanel = panel(W - 20 - 400, 20, 400, 216);
    this.triesLabel = fix(this.add.text(W - 48, 38, FTS.t('tries'), f(26, '#f4d18b', 'bold', F.body))).setOrigin(1, 0);
    this.lTxt = fix(this.add.text(W - 48, 72, '', f(76, '#ffe680', 'bold', F.body))).setOrigin(1, 0);
    this.steadyTxt = fix(this.add.text(W - 48, 168, '', f(32, '#9fe6a0', 'bold', F.body))).setOrigin(1, 0);
    this.vBox = fix(this.add.rectangle(36, FTS.H - 250, W - 72, 214, 0x070b22, 0.8).setOrigin(0).setStrokeStyle(3, 0xffdb59, 0.35));
    this.vTitle = fix(this.add.text(64, FTS.H - 236, '', f(30, '#ffdb59', 'bold', F.body)));
    this.vTxt = fix(this.add.text(64, FTS.H - 194, '', {...f(36, '#e8e6ff', 'normal', F.body), wordWrap: {width: W - 130}, lineSpacing: 6}));
  }

  setLives() {
    const n = Math.max(0, this.lives);
    this.lTxt.setText(this.unlimited ? '' : '★'.repeat(n) + '☆'.repeat(Math.max(0, this.maxLives - n)));
    if (this.triesLabel) this.triesLabel.setVisible(!this.unlimited);
    if (this.triesPanel) this.triesPanel.setVisible(!this.unlimited || this.steady > 0);
    this.steadyTxt.setText(this.steady > 0 ? FTS.t('steady', {n: this.steady}) : '');
  }

  // ---------- the held piece ----------
  pickType() {
    const keys = Object.keys(FTS.TYPES);
    let tot = 0; keys.forEach((k) => { tot += FTS.TYPES[k].weight; });
    let r = Math.random() * tot;
    for (const k of keys) { r -= FTS.TYPES[k].weight; if (r <= 0) return k; }
    return keys[0];
  }

  // rolls the next piece ahead of time, so the player can see what is coming and plan where to put this one
  rollPiece() {
    const type = this.pickType(), variant = 1 + Math.floor(Math.random() * FTS.TYPES[type].frames);
    return {type, variant, frame: type + '_' + variant};
  }

  showNext() {
    if (!this.nextImg) return;
    const f = this.textures.getFrame('pieces', this.nextPick.frame), k = Math.min(1, 230 / f.width, 96 / f.height);
    this.nextImg.setFrame(this.nextPick.frame).setScale(k).setVisible(true);
  }

  spawnHeld() {
    if (this.over) return;
    if (!this.nextPick) this.nextPick = this.rollPiece();
    const pk = this.nextPick; this.nextPick = this.rollPiece();
    this.type = pk.type; this.variant = pk.variant; this.frame = pk.frame;
    this.showNext();
    this.angle = 0; this.turns = 0;
    this.held = this.add.image(this.dragMode && this.lastX ? this.lastX : FTS.W / 2, this.holdY(), 'pieces', this.frame).setDepth(10);
    const t = FTS.TYPES[this.type], L = FTS.L;
    const nm = this.type === 'gift' ? L.gifts[this.variant - 1] : L.pieces[this.type];
    this.vTitle.setText(nm.toUpperCase() + ' · ' + FTS.refLine([t.vref]));
    this.vTxt.setFontSize(36).setText(FTS.verseText([t.vref]));
    FTS.ui.fit(this.vTxt, 140, 24);
    this.held.setAlpha(0); this.tweens.add({targets: this.held, alpha: 1, duration: 160});
  }

  tweenHeld() {
    if (!this.held) return;
    this.tweens.add({targets: this.held, angle: this.turns * 90, duration: 120, ease: 'Sine.out'});
    if (navigator.vibrate) navigator.vibrate(8);
  }

  clampX(x) {
    const fr = this.held ? this.held.frame : null, wide = fr ? (this.angle % 2 ? fr.height : fr.width) : 200;
    return Phaser.Math.Clamp(x, wide / 2 + 30, FTS.W - wide / 2 - 30);
  }

  towerTop() { // world y of the top of the tower (PLAT_Y when empty)
    // A piece joins the tower once it has touched something and come to rest, and stays in it until it falls off.
    // (Before, a piece that wobbled for a moment dropped out, and the height, camera and held piece jumped.)
    let top = PLAT_Y;
    for (const b of this.bodies) {
      const bd = b.sp.body; if (!bd) continue;
      if (!b.counted && b.sp.getData('touched') && this.time.now - b.born > 700 && bd.speed < 1.5) b.counted = true;
      if (b.counted) top = Math.min(top, bd.bounds.min.y);
    }
    return top;
  }

  holdY() { return (this.topY === undefined ? PLAT_Y : this.topY) - DROP_GAP; }

  drop() {
    if (this.over || this.modal || !this.held || this.dropping) return;
    const h = this.held, ang = this.angle * 90;
    this.lastX = h.x; this.dragging = false; FTS.sfx.drop();
    const verts = this.shapes[this.frame].map(([x, y]) => ({x, y}));
    const sp = this.matter.add.sprite(h.x, h.y, 'pieces', this.frame, {
      shape: {type: 'fromVerts', verts},
      density: FTS.TYPES[this.type].dens, friction: 1, frictionStatic: 3, restitution: 0, frictionAir: 0.012, slop: 0.02
    });
    sp.setDepth(8).setAngle(ang);
    sp.setVelocity(0, 0);
    this.bodies.push({sp, born: this.time.now});
    h.destroy(); this.held = null; this.dropping = true;
    this.time.delayedCall(650, () => { this.dropping = false; this.spawnHeld(); });
    if (navigator.vibrate) navigator.vibrate(12);
    this.dropCount++;
    if (this.steady > 0) { this.steady--; this.setLives(); }
    if (this.dropCount % FTS.QUESTION_EVERY === 0) this.time.delayedCall(1500, () => this.askQuestion());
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
    this.reached.add(i); this.save.stars[i] = true; FTS.store(this.save);
    this.pipReact(1, true);
    this.drawStarMarker();
    if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
    FTS.sfx.star();
    this.openModal();   // the verse card: the game waits while it is read
    FTS.ui.verseCard(this, i, FTS.t('keepStacking'), (parts) => this.closeModal(parts));
  }

  // ---------- modal cards: the game waits while one is open ----------
  openModal() { this.modal = true; this.matter.world.pause(); }
  closeModal(parts) {
    FTS.stopSpeak();
    parts.forEach((o) => o.destroy());
    this.modal = false; this.matter.world.resume();
    if (this.pendingQ) { this.pendingQ = false; this.time.delayedCall(400, () => this.askQuestion()); }
  }

  // ---------- the Bible questions ----------
  pickQuestion() {
    const key = 'fts-seen-' + this.level;
    let seen = FTS.get(key, []);
    let pool = FTS.QSET.filter((q) => q.tier === this.level && seen.indexOf(q.id) < 0);
    if (!pool.length) { seen = []; pool = FTS.QSET.filter((q) => q.tier === this.level); }
    const q = Phaser.Utils.Array.GetRandom(pool);
    seen.push(q.id); FTS.set(key, seen);
    return q;
  }

  askQuestion() {
    if (this.over) return;
    if (this.modal) { this.pendingQ = true; return; }
    const W = FTS.W, ui = FTS.ui, L = FTS.L, q = this.pickQuestion(), data = L.questions[q.id], pic = !!q.img;
    this.openModal();
    const parts = [];
    const add = (o) => { parts.push(o); return o; };
    add(this.add.rectangle(0, 0, W, FTS.H, 0x02030f, 0.62).setOrigin(0).setScrollFactor(0).setDepth(89).setInteractive());
    const pc = ui.parchment(this, W / 2, 860, 1.2); add(pc.card);
    const y0 = pc.inner(0.215);
    add(this.add.image(W / 2, pc.top + 24, 'star').setScale(0.7).setScrollFactor(0).setDepth(93));
    const kick = add(ui.text(this, W / 2, y0 - 4, FTS.t('question') + ' · ' + L.levels[this.level].name, {style: {fontFamily: FTS.FONT.body, fontSize: '26px', fontStyle: 'bold', color: '#8a4a14', wordWrap: {width: 700}}}));
    const fill = !pic && !data.q;
    const qText = (data.lead ? data.lead + '\n' : '') + (fill ? FTS.quoted(data.clause) : data.q);
    const qt = add(ui.text(this, W / 2, y0 + 46, qText, {style: fill ? {fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: '40px', wordWrap: {width: 740}, lineSpacing: 8} : {fontSize: '42px', fontStyle: 'bold', wordWrap: {width: 740}, lineSpacing: 8}}));
    ui.fit(qt, 250, 26);
    const items = pic ? q.img : data.a;
    const order = Phaser.Utils.Array.Shuffle(items.map((_, i) => i));   // index 0 is the right answer
    let y = qt.y + qt.height + 30;
    const buttons = [];
    if (pic) {
      const n = order.length, size = n === 2 ? 290 : 216, gap = 26, rowW = n * size + (n - 1) * gap;
      order.forEach((ai, slot) => {
        const t = ui.tile(this, W / 2 - rowW / 2 + size / 2 + slot * (size + gap), y, size, items[ai], () => choose(slot));
        buttons.push(t); add(t.c);
      });
      y += size + 20;
    } else {
      order.forEach((ai, slot) => {
        const b = ui.answer(this, W / 2, y, 740, items[ai], () => choose(slot));
        buttons.push(b); add(b.c); y += b.h + 20;
      });
    }
    // centre the question and answers on the paper part of the card
    { const shift = Math.max(0, (pc.h * 0.56 - (y - y0)) / 2) - 6; [kick, qt, ...buttons.map((b) => b.c)].forEach((o) => { o.y += shift; }); }
    // read it aloud (when the voice is on), and a Listen button to hear it again
    const said = pic || fill ? [qText] : [qText, ...order.map((ai) => items[ai])];
    FTS.speak(said);
    if (FTS.canSpeak()) add(ui.speaker(this, W / 2 + 305, pc.top + pc.h * 0.30, () => FTS.speak(said, true)));
    let done = false, missed = false;
    const choose = (slot) => {
      if (done) return;
      const good = order[slot] === 0;
      if (navigator.vibrate) navigator.vibrate(good ? [10, 30, 10] : 30);
      if (good) FTS.sfx.good(); else FTS.sfx.bad();
      if (pic && !good) {                       // Little Lamb: try again, nothing is lost
        missed = true; buttons[slot].mark(false); buttons[slot].shake(); FTS.speak(FTS.t('tryAgain'));
        return;
      }
      done = true;
      buttons[slot].mark(good); if (!good) buttons[order.indexOf(0)].mark(true);
      this.streak = good && !missed ? this.streak + 1 : 0;
      this.time.delayedCall(900, () => feedback(good));
    };
    const feedback = (good) => {
      qt.destroy(); buttons.forEach((b) => b.c.destroy());
      kick.y = y0 - 4;
      const head = add(ui.text(this, W / 2, y0 + 70, good ? (pic ? FTS.t('great') : FTS.t('correct')) : FTS.t('notQuite'), {style: {fontSize: '64px', fontStyle: 'bold', color: good ? '#2f6b2f' : '#8a3a1c', wordWrap: {width: 740}}}));
      let yy = head.y + head.height + 30;
      const go = () => this.closeModal(parts);
      let harder = false, verseShown = false;
      const showVerse = (withLead) => {
        verseShown = true;
        let top = yy;
        if (withLead) { const lead = add(ui.text(this, W / 2, yy, FTS.t('bibleSays'), {style: {fontFamily: FTS.FONT.body, fontSize: '32px', fontStyle: 'bold', color: '#8a4a14', wordWrap: {width: 720}}})); top = lead.y + lead.height + 16; }
        const v = add(ui.text(this, W / 2, top, FTS.quoted(FTS.verseText(q.verses)), {style: {fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: '38px', wordWrap: {width: 740}, lineSpacing: 8}}));
        ui.fit(v, 330, 24);
        const r = add(ui.text(this, W / 2, v.y + v.height + 14, FTS.refLine(q.verses), {style: {fontFamily: FTS.FONT.body, fontSize: '30px', fontStyle: 'bold', color: '#8a4a14', wordWrap: {width: 720}}}));
        yy = r.y + r.height + 24;
      };
      const line = (txt, color) => { const t = add(ui.text(this, W / 2, yy, txt, {style: {fontFamily: FTS.FONT.body, fontSize: '38px', fontStyle: 'bold', color, wordWrap: {width: 720}}})); yy += t.height + 18; };
      let spoken = [];
      if (good) {
        this.steady = 3;
        if (this.streak % 3 === 0 && this.streak > 0 && !this.unlimited && this.lives < FTS.MAX_LIVES) { this.lives++; this.maxLives = Math.max(this.maxLives, this.lives); }
        this.setLives();
        if (this.streak >= 2) line(FTS.t('streak', {n: this.streak}), '#8a4a14');
        line(FTS.t('steadyMsg'), '#2f6b2f');
        if (this.streak % 3 === 0 && this.streak > 0 && !this.unlimited) line('★ ' + FTS.t('bonusTry'), '#8a4a14');
        if (pic) { showVerse(false); spoken = [FTS.t('great'), FTS.verseText(q.verses)]; } else spoken = [FTS.t('correct')];
        harder = this.streak >= 3 && this.level < 3 && !this.askedHarder;
        if (harder) { this.askedHarder = true; line(FTS.t('harder'), '#4a2a10'); spoken.push(FTS.t('harder')); }
        this.pipReact(1, true);
      } else {
        showVerse(true); spoken = [FTS.t('notQuite'), FTS.t('bibleSays'), FTS.verseText(q.verses)];
      }
      FTS.speak(spoken);
      if (FTS.canSpeak()) add(ui.speaker(this, W / 2 + 305, pc.top + pc.h * 0.30, () => FTS.speak(spoken, true)));
      { const texts = parts.filter((o) => o.type === 'Text' && o !== kick && o.depth === 92); const bot = Math.max(...texts.map((o) => o.y + o.height));
        const top = Math.min(...texts.map((o) => o.y)), shift = Math.max(Math.max(0, (pc.h * 0.56 - (bot - (y0 + 40))) / 2) - 10, kick.y + kick.height + 28 - top); texts.forEach((o) => { o.y += shift; }); }
      if (harder) {
        add(ui.plaque(this, W / 2 - 262, pc.top + pc.h + 150, FTS.t('yes'), () => { FTS.setLevel(this.level + 1); this.level = FTS.level; this.cfg = FTS.LEVELS[this.level]; go(); }).setScale(0.96));
        add(ui.plaque(this, W / 2 + 262, pc.top + pc.h + 150, FTS.t('stay'), go).setScale(0.96));
      } else {
        add(ui.plaque(this, W / 2, pc.top + pc.h + 150, FTS.t('continue'), go));
      }
    };
    parts.forEach((o) => { o.setAlpha(0); this.tweens.add({targets: o, alpha: 1, duration: 220}); });
  }

  // ---------- the end ----------
  gameOver() {
    this.over = true;
    if (this.held) { this.held.destroy(); this.held = null; }
    this.save.best = Math.max(this.save.best, Math.round(this.maxH)); FTS.store(this.save);
    const W = FTS.W, ui = FTS.ui, found = this.save.stars.filter(Boolean).length, m = FTS.STARS.length;
    this.add.rectangle(0, 0, W, FTS.H, 0x02030f, 0.62).setOrigin(0).setScrollFactor(0).setDepth(89).setInteractive();
    const pc = ui.parchment(this, W / 2, 840, 0.95), y0 = pc.inner(0.215) + 80;
    const head = ui.text(this, W / 2, y0, FTS.t('towerFell'), {style: {fontSize: '56px', fontStyle: 'bold', wordWrap: {width: 620}}});
    ui.fit(head, 130, 32);
    ui.text(this, W / 2, y0 + 110, String(Math.round(this.maxH)), {style: {fontSize: '150px', fontStyle: 'bold', color: '#8a4a14'}});
    ui.text(this, W / 2, y0 + 290, FTS.t('heightThisTime', {n: this.save.best}), {style: {fontFamily: FTS.FONT.body, fontSize: '34px', wordWrap: {width: 620}}});
    const next = this.save.stars.findIndex((x) => !x);
    const msg = found >= m ? FTS.t('allStars', {n: found}) : FTS.t('starsFoundOver', {n: found, m}) + '\n' + FTS.t('nextStar', {h: FTS.STARS[Math.max(0, next)].h});
    ui.text(this, W / 2, y0 + 360, msg, {style: {fontFamily: FTS.FONT.body, fontSize: '38px', wordWrap: {width: 620}}});
    ui.plaque(this, W / 2, pc.top + pc.h + 120, FTS.t('playAgain'), () => this.scene.restart());
    ui.plaque(this, W / 2, pc.top + pc.h + 320, FTS.t('menu'), () => this.scene.start('Menu'));
  }

  update(time, delta) {
    if (this.over || this.modal) return;
    this.clock += delta / 1000;
    const W = FTS.W;

    // fell off?
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.sp.y > PLAT_Y + 200 && this.lives > 0) {
        b.sp.destroy(); this.bodies.splice(i, 1);
        if (this.unlimited) { this.pipReact(2, false); continue; }          // Little Lamb: a fallen piece just goes away
        if (this.time.now - (this.lastLoss || -9999) < 2200) continue;   // a whole collapse costs one try, not one for every piece that falls
        this.lastLoss = this.time.now;
        this.lives--;
        this.setLives();
        this.cameras.main.shake(180, 0.004); FTS.sfx.fall();
        this.pipReact(2, false);
        if (navigator.vibrate) navigator.vibrate(40);
        if (this.lives <= 0) { this.over = true; this.time.delayedCall(500, () => { this.over = false; this.gameOver(); }); return; }
      }
    }

    // a piece does not tumble in the air; once it has touched something it also loses its spin quickly
    for (const b of this.bodies) {
      if (!b.sp.body) continue;
      if (!b.sp.getData('touched')) b.sp.setAngularVelocity(0);
      else {
        const bd = b.sp.body;
        if (this.time.now - b.born < 2500) b.sp.setAngularVelocity(bd.angularVelocity * 0.9);
        // a gentle push toward lying flat: a piece that is nearly square to the ground settles square, as a kid would nudge it
        const near = Math.round(bd.angle / (Math.PI / 2)) * (Math.PI / 2), diff = near - bd.angle;
        if (Math.abs(diff) < 0.3 && Math.abs(diff) > 0.01 && bd.speed < 2.5 && Math.abs(bd.angularVelocity) < 0.05) b.sp.setAngularVelocity(diff * 0.1);
      }
    }

    // height
    const rawTop = this.towerTop();
    // the top rises quickly and sinks slowly, so nothing on screen jumps when a piece shifts
    this.topS += (rawTop - this.topS) * Math.min(1, delta / (rawTop < this.topS ? 120 : 900));
    this.topY = this.topS;
    this.runH = PLAT_Y - this.topY;
    if (this.runH > this.maxH) this.maxH = this.runH;
    this.hTxt.setText(String(Math.round(this.runH)));
    const ni = this.nextStar();
    if (ni >= 0 && this.runH >= FTS.STARS[ni].h) { this.starTimer += delta / 1000; if (this.starTimer > 1.1) { this.reachStar(ni); this.starTimer = 0; } } else this.starTimer = Math.max(0, this.starTimer - delta / 500);

    // the camera climbs with the tower
    const want = Math.min(0, this.topY - CAM_TOP_AT);
    if (Math.abs(want - this.camY) > 6) this.camY += (want - this.camY) * Math.min(1, delta / 650);
    this.cameras.main.scrollY = this.camY;
    this.skyP += ((this.runH / FTS.STARS[FTS.STARS.length - 1].h) - this.skyP) * Math.min(1, delta / 1500);
    this.sky.set(this.skyP, this.camY);
    const dim = Math.round(255 - 95 * Phaser.Math.Clamp(this.skyP * 1.6, 0, 1));
    this.hills.forEach((h) => h.setTint(Phaser.Display.Color.GetColor(dim, dim, Math.min(255, dim + 20))));

    // the landing guide: straight down from the held piece to whatever is under it
    this.guide.clear();
    if (this.held) {
      const hx = this.held.x, hw = (this.angle % 2 ? this.held.height : this.held.width) / 2;
      let floor = PLAT_Y;
      for (const b of this.bodies) { const bb = b.sp.body && b.sp.body.bounds; if (bb && bb.max.x > hx - hw * 0.6 && bb.min.x < hx + hw * 0.6 && bb.min.y < floor && bb.min.y > this.held.y) floor = bb.min.y; }
      const y0 = this.held.y + (this.angle % 2 ? this.held.width : this.held.height) / 2 + 8;
      this.guide.lineStyle(5, 0xffdb59, 0.5);
      for (let y = y0; y < floor - 6; y += 30) this.guide.lineBetween(hx, y, hx, Math.min(y + 16, floor - 6));
    }

    // the held piece swings above the tower
    if (this.held) {
      if (this.dragMode) {
        if (this.dragging) this.held.x += (this.clampX(this.dragX) - this.held.x) * Math.min(1, delta / 50);
        else this.held.x = this.clampX(this.held.x);
      } else {
        const speed = (0.62 + Math.min(0.5, this.maxH / 5000)) * (this.steady > 0 ? 0.65 : 1);   // radians of swing = speed * 2.1 per second
        const fr = this.held.frame, wide = (this.angle % 2 ? fr.height : fr.width);
        const amp = W / 2 - wide / 2 - 50;
        this.held.x = W / 2 + Math.sin(this.clock * speed * 2.1) * amp;
      }
      const targetY = this.topY - DROP_GAP;
      this.held.y += (targetY - this.held.y) * Math.min(1, delta / 250);
    }
  }
}
