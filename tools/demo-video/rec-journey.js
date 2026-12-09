// Records the Journey demo: the real page at 1920x1080 (/journey/?test), driven with a visible cursor. Same beat/timeline contract as
// rec.js: ~/Movies/FollowTheStar-demo/journey/raw.webm + beats.json, then compose.py builds the mp4.   node tools/demo-video/rec-journey.js
const path = require('path'), os = require('os'), fs = require('fs');
const { chromium } = require(path.join(os.homedir(), 'Documents/_dev/node-playwright/node_modules/playwright'));
const BASE = process.env.BASE || 'http://localhost:8765';
const dir = path.join(os.homedir(), 'Movies/FollowTheStar-demo', 'journey');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CURSOR = `(() => { const add = () => { if (document.getElementById('__c')) return;
  const c = document.createElement('div'); c.id = '__c';
  c.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;background:rgba(255,219,89,.55);box-shadow:0 0 10px rgba(0,0,0,.6);pointer-events:none;z-index:99999;transition:transform .05s;opacity:0';
  document.documentElement.appendChild(c);
  const st = document.createElement('style'); st.textContent = '@keyframes __r{from{transform:scale(.4);opacity:.9}to{transform:scale(2.6);opacity:0}}'; document.head.appendChild(st);
  const mv = (e) => { c.style.opacity = 1; c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; c.style.transform = e.buttons ? 'scale(.8)' : 'scale(1)'; };
  addEventListener('mousemove', mv, true);
  }; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add); else add(); })();`;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-zero-copy'] });
  const vdir = fs.mkdtempSync(path.join(os.tmpdir(), 'ftsvid-'));
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: vdir, size: { width: 1920, height: 1080 } } });
  await ctx.addInitScript({ content: CURSOR });
  await ctx.addInitScript({ content: `if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init','1'); localStorage.setItem('fts-lang','en'); }` });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  const t0 = Date.now(), beats = [];
  const now = () => (Date.now() - t0) / 1000;
  const move = async (x, y, steps = 30) => { await p.mouse.move(x, y, { steps }); };
  const tapAt = async (x, y) => { await move(x, y, 24); await sleep(250); await p.mouse.down(); await sleep(90); await p.mouse.up(); await sleep(400); };
  const center = async (sel) => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tapSel = async (sel) => { const [x, y] = await center(sel); await tapAt(x, y); };
  const beat = async (i, act) => { console.log('beat', i, now().toFixed(1)); beats.push(now()); await act(); };
  await p.goto(BASE + '/journey/?test'); await p.addStyleTag({ content: '#test-panel, #plan-table { display: none !important }' }); await sleep(5000);   // test mode on (every night open), its developer panel hidden
  // 0  hello
  await beat(0, async () => { await move(960, 600, 10); await sleep(2500); });
  // 1  the wise men on their camels
  await beat(1, async () => { await move(380, 800); await sleep(800); await move(700, 760, 40); await sleep(800); await move(1020, 720, 40); await sleep(1500); });
  // 2  the bar at the top: where they are tonight
  await beat(2, async () => { await move(710, 30, 30); await sleep(500); await move(1190, 30, 70); await sleep(900); await move(1040, 24, 30); await sleep(2500); });
  // 3  a new sky every night: go back through the nights, then return to tonight
  await beat(3, async () => {
    const [px, py] = await center('#prev');
    for (let k = 0; k < 4; k++) { await tapAt(px, py); await sleep(1400); }
    await tapSel('#tonight-btn'); await sleep(900);
  });
  // 4  the Bible reading, below the show
  await beat(4, async () => {
    await move(960, 600, 20);
    await p.evaluate(() => document.querySelector('#today .verse').scrollIntoView({ behavior: 'smooth', block: 'center' })); await sleep(4200);
  });
  // 5  find Pip
  await beat(5, async () => {
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(1500);
    await move(300, 900, 30); await sleep(600); await move(385, 950, 30); await sleep(800);
    await p.mouse.down(); await sleep(90); await p.mouse.up(); await sleep(900);
    if (!(await p.evaluate(() => { const c = document.getElementById('pip-card'); return c && !c.hidden; }))) { await p.evaluate(() => document.getElementById('pip-key').click()); await sleep(900); }
    await sleep(1800);
  });
  // 6  Pip's Journal and the sketch
  await beat(6, async () => {
    if (await p.evaluate(() => { const c = document.getElementById('pip-card'); return c && !c.hidden; })) await tapSel('#pip-close');
    await tapSel('#journal-btn'); await sleep(1200);
    const ask = await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.offsetParent && /not now/i.test(b.textContent)));
    if (ask) { await p.locator('button', { hasText: /not now/i }).first().click(); await sleep(600); }
    await sleep(1200);
    for (const t of ['Treasures', 'Field Guide', 'Sketchbook']) { await p.locator('[role=tab]', { hasText: t }).first().click().catch(() => {}); await sleep(900); }
    await tapSel('#jclose'); await sleep(700);
    await tapSel('#sketch-btn'); await sleep(2500);
    await p.keyboard.press('Escape'); await sleep(500);
  });
  // 7  four languages
  await beat(7, async () => {
    await tapSel('.langpick summary'); await sleep(900);
    for (const l of ['es', 'ru', 'uk', 'en']) { const li = p.locator(`.langpick a[hreflang=${l}]`); const [x, y] = await center(`.langpick a[hreflang=${l}]`); await move(x, y, 14); await sleep(700); }
    await tapSel('.langpick summary'); await sleep(500);
  });
  // 8  scan the code (QR card is added when composing)
  await beat(8, async () => { await p.keyboard.press('Escape'); await sleep(4000); });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'beats.json'), JSON.stringify(beats)); fs.writeFileSync(path.join(dir, 'fx.json'), '[]');
  await ctx.close();
  const v = fs.readdirSync(vdir).find((f) => f.endsWith('.webm'));
  fs.copyFileSync(path.join(vdir, v), path.join(dir, 'raw.webm'));
  await browser.close();
  console.log('beats', beats.map((b) => b.toFixed(1)).join(' '), 'total', now().toFixed(1));
})();
