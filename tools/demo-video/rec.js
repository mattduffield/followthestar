// Records the games demo: a phone-sized window (540x960 = the game's 9:16) driven with real pointer taps and drags and a visible
// tap indicator. Each Say line starts at its beat; a beat lasts at least as long as its voice clip. Output:
//   ~/Movies/FollowTheStar-demo/<name>/raw.webm + beats.json     (python3 tools/demo-video/compose.py then builds the final mp4)
//   node tools/demo-video/rec.js games [BASE=http://localhost:8765]
const path = require('path'), os = require('os'), fs = require('fs');
const { chromium } = require(path.join(os.homedir(), 'Documents/_dev/node-playwright/node_modules/playwright'));
const name = process.argv[2] || 'games';
const BASE = process.env.BASE || 'http://localhost:8765';
const dir = path.join(os.homedir(), 'Movies/FollowTheStar-demo', name);
const lj = path.join(dir, 'lines.json');
const DUR = fs.existsSync(lj) && !Array.isArray(JSON.parse(fs.readFileSync(lj))) ? JSON.parse(fs.readFileSync(lj)).dur : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CURSOR = `(() => { const add = () => { if (document.getElementById('__c')) return;
  const c = document.createElement('div'); c.id = '__c';
  c.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;background:rgba(255,219,89,.55);box-shadow:0 0 10px rgba(0,0,0,.6);pointer-events:none;z-index:99999;transition:transform .05s;opacity:0';
  document.documentElement.appendChild(c);
  const st = document.createElement('style'); st.textContent = '@keyframes __r{from{transform:scale(.4);opacity:.9}to{transform:scale(2.6);opacity:0}}'; document.head.appendChild(st);
  const mv = (e) => { c.style.opacity = 1; c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; c.style.transform = e.buttons ? 'scale(.8)' : 'scale(1)'; };
  addEventListener('mousemove', mv, true);
  addEventListener('mousedown', (e) => { mv(e); const r = document.createElement('div'); r.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;width:60px;height:60px;margin:-30px;border-radius:50%;border:4px solid #ffdb59;pointer-events:none;z-index:99998;animation:__r .6s ease-out forwards'; document.documentElement.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
  }; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add); else add(); })();`;

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const vdir = fs.mkdtempSync(path.join(os.tmpdir(), 'ftsvid-'));
  const ctx = await browser.newContext({ viewport: { width: 540, height: 960 }, recordVideo: { dir: vdir, size: { width: 540, height: 960 } } });
  await ctx.addInitScript({ content: CURSOR });
  await ctx.addInitScript({ content: `if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init','1'); localStorage.setItem('fts-lang','en'); localStorage.setItem('fts-level2','1'); localStorage.setItem('fts-voice','0'); localStorage.setItem('fts-sound','0'); localStorage.removeItem('fts-stack2'); localStorage.removeItem('fts-seen-0'); localStorage.removeItem('fts-seen-1'); localStorage.removeItem('fts-puzzles'); }` });
  // the puzzle pieces' soft edge (a GPU glow) is far too heavy for the software renderer used to record: leave it out of the take only
  await ctx.route(/PuzzleScene\.js/, async (route) => { const r = await route.fetch(); let b = await r.text(); b = b.replace(/p\.postFX && p\.postFX\.addGlow\([^;]*;/, ''); await route.fulfill({ response: r, body: b }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const t0 = Date.now(), beats = [];
  const now = () => (Date.now() - t0) / 1000;
  const mx = (x) => x / 2, my = (y) => y / 2;          // game units (1080x1920) -> window pixels
  const move = async (x, y, steps = 18) => { await p.mouse.move(mx(x), my(y), { steps }); };
  const tap = async (x, y) => { await move(x, y); await sleep(250); await p.mouse.down(); await sleep(90); await p.mouse.up(); await sleep(350); };
  const drag = async (x0, y0, x1, y1) => { await move(x0, y0, 12); await p.mouse.down(); await sleep(120); await move(x1, y1, 24); await sleep(200); await p.mouse.up(); };
  const ev = (f, a) => p.evaluate(f, a);
  // a beat: the Say line starts now and the action runs while it is spoken; the next beat waits for both
  const beat = async (i, act) => {
    console.log('beat', i, now().toFixed(1));
    const start = now(); beats.push(start);
    const need = DUR ? DUR[i] + 0.5 : 5;
    await act();
    const left = need - (now() - start);
    if (left > 0) await sleep(left * 1000);
  };
  const waitFor = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(fn)) return true; await sleep(150); } return false; };
  const pieceDrop = async (dx) => {           // the held piece: press near the middle, drag to x, let go
    await waitFor(() => window.__stack2 && window.__stack2.held && !window.__stack2.dropping && !window.__stack2.modal, 15000);
    await drag(540, 700, 540 + dx, 700);
    await sleep(1300);
  };
  // the right answer: make the answers keep their order (the right one is first), then tap the first answer
  const answerRight = async () => {
    await waitFor(() => window.__stack2 && window.__stack2.modal, 12000);
    await sleep(1500);
    const pos = await ev(() => {
      const s = window.__stack2; const cs = s.children.list.filter((o) => o.input && o.depth === 92 && o.type === 'Container');
      cs.sort((a, b) => a.y - b.y || a.x - b.x); return cs.length ? { x: cs[0].x, y: cs[0].y } : null;
    });
    // the shuffle put the right answer anywhere; find it by the game's own order list when exposed, otherwise tap the first card
    return pos;
  };

  await p.goto(BASE + '/play/?test&lang=en');
  await waitFor(() => window.Phaser && window.FTS && document.querySelector('canvas'), 15000); await sleep(1800);

  // 0  Hello and welcome
  await beat(0, async () => { await sleep(300); });
  // 1  While you wait, play a game: the three games
  await beat(1, async () => { await move(540, 525, 30); await sleep(600); await move(540, 855, 30); await sleep(600); await move(540, 1185, 30); });
  // a question (answer cards on screen): when a star card comes first, read it for a moment and carry on stacking
  const untilQuestion = async (drops) => {
    for (let k = 0; k < 14; k++) {
      const st = await ev(() => { const s = window.__stack2; if (!s) return 'none'; if (!s.modal) return 'play'; return s.children.list.some((o) => o.input && o.depth === 92 && o.type === 'Container') ? 'question' : 'card'; });
      if (st === 'question') return true;
      if (st === 'card') { await sleep(2500); await tap(540, 1725); await sleep(800); continue; }
      await pieceDrop(drops[k % drops.length]);
    }
    return false;
  };
  // 2  Stack the Stable: open it, start, drag pieces
  await beat(2, async () => {
    await tap(540, 525); await sleep(900);
    await tap(580, 1640); await sleep(1500);
    await pieceDrop(0); await pieceDrop(-60);
  });
  await ev(() => { window.__sh = Phaser.Utils.Array.Shuffle; Phaser.Utils.Array.Shuffle = (a) => a; });
  await untilQuestion([40, 0, 30, -30, 20]);                // the stacking goes on quietly until the question comes up
  // 3  A Bible question
  await beat(3, async () => {
    await sleep(1800);
    const pos = await ev(() => { const cs = window.__stack2.children.list.filter((o) => o.input && o.depth === 92 && o.type === 'Container'); cs.sort((a, b) => a.y - b.y || a.x - b.x); return cs.length ? { x: cs[0].x, y: cs[0].y } : null; });
    if (pos) await tap(pos.x, pos.y);
    await sleep(2500);
  });
  await ev(() => { Phaser.Utils.Array.Shuffle = window.__sh; });
  const cont = async () => { await tap(540, 1725); await sleep(700); };
  // 4  reach a star: the verse card (the star is awarded by the game's own routine; the card is what a player gets)
  await beat(4, async () => {
    await cont();                                   // Continue after "Correct!"
    await sleep(300);
    await ev(() => { const s = window.__stack2; s.reachStar(s.nextStar()); });
    await sleep(4500);
    await p.screenshot({ path: '/tmp/rec-b.png' });
    await cont(); await sleep(400);
  });
  const hub = async () => { await p.goto(BASE + '/play/?test&lang=en'); await waitFor(() => window.Phaser && window.FTS && document.querySelector('canvas'), 15000); await sleep(1500); };
  // 5  Little Lamb: pictures and a voice
  await beat(5, async () => {
    await hub();
    await tap(160, 1494); await sleep(700);         // Little Lamb
    await tap(540, 525); await sleep(900);
    await tap(580, 1640); await sleep(1500);
    await ev(() => { window.__sh = Phaser.Utils.Array.Shuffle; Phaser.Utils.Array.Shuffle = (a) => a; });
    for (let i = 0; i < 5; i++) await pieceDrop([0, 30, -40, 20, 0][i]);
    await waitFor(() => window.__stack2 && window.__stack2.modal, 12000); await sleep(2500);
    const pos = await ev(() => { const cs = window.__stack2.children.list.filter((o) => o.input && o.depth === 92 && o.type === 'Container'); cs.sort((a, b) => a.y - b.y || a.x - b.x); return cs.length ? { x: cs[0].x, y: cs[0].y } : null; });
    await p.screenshot({ path: '/tmp/rec-c.png' });
    if (pos) await tap(pos.x, pos.y);
    await sleep(2500);
    await ev(() => { Phaser.Utils.Array.Shuffle = window.__sh; });
    await p.screenshot({ path: '/tmp/rec-d.png' });
  });
  // 6  Picture Puzzle
  await beat(6, async () => {
    await hub(); await tap(540, 855); await sleep(1500);
    await p.screenshot({ path: '/tmp/rec-e.png' });
    const pcs = await ev(() => window.__puzzle.children.list.filter((o) => o.input && o.input.draggable).map((o) => ({ x: o.x, y: o.y, tx: o.getData('tx'), ty: o.getData('ty') })));
    pcs.sort((a, b) => a.ty - b.ty || a.tx - b.tx);
    for (const pc of pcs) { console.log('piece', JSON.stringify(pc)); await drag(pc.x, pc.y, pc.tx, pc.ty); await sleep(700); }
    await sleep(1500);
    await p.screenshot({ path: '/tmp/rec-f.png' });
  });
  // 7  Memory Match
  await beat(7, async () => {
    await sleep(1500);
    await hub(); await tap(540, 1185); await sleep(1500);
    const cards = await ev(() => window.__memory.cards.map((c) => ({ x: c.c.x, y: c.c.y, f: JSON.stringify(c.face) })));
    const seen = new Set();
    // one wrong try first, then the pairs
    const faces = [...new Set(cards.map((c) => c.f))];
    const a = cards.find((c) => c.f === faces[0]), b = cards.find((c) => c.f === faces[1]);
    await tap(a.x, a.y); await sleep(500); await tap(b.x, b.y); await sleep(1800);
    for (const f of faces) { const pair = cards.filter((c) => c.f === f); await tap(pair[0].x, pair[0].y); await sleep(450); await tap(pair[1].x, pair[1].y); await sleep(1500); }
    await p.screenshot({ path: '/tmp/rec-g.png' });
  });
  // 8  levels and languages
  await beat(8, async () => {
    await sleep(2500);
    await hub();
    for (const x of [415, 668, 921, 160]) { await tap(x, 1494); await sleep(900); }
    await tap(200, 1830); await sleep(500);
  });
  // 9  scan the code (the QR card is added when composing)
  await beat(9, async () => { await sleep(500); });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'beats.json'), JSON.stringify(beats));
  await p.screenshot({ path: '/tmp/rec-last.png' });
  await ctx.close();
  const v = fs.readdirSync(vdir).find((f) => f.endsWith('.webm'));
  fs.copyFileSync(path.join(vdir, v), path.join(dir, 'raw.webm'));
  await browser.close();
  console.log('beats', beats.map((b) => b.toFixed(1)).join(' '), 'total', now().toFixed(1));
})();
