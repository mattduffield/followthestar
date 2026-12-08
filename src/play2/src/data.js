// Stack the Stable: the pieces and the stars to reach. Every word the player reads (names, verses, questions) is in
// lang/xx.js, built from tools/game-text/ (see README). Sizes are game pixels on a 1080 x 1920 canvas and match the atlas frames.
window.FTS = {
  W: 1080, H: 1920,
  SAVE: 'fts-stack2',
  // frames: how many art variants exist (hay_1, hay_2 ...); dens: how heavy it is; weight: how often it comes; vref: the verse shown with it
  TYPES: {
    hay:     {frames: 2, dens: 0.0012, weight: 3, vref: 'Luke 2:7'},
    beam:    {frames: 2, dens: 0.0009, weight: 2, vref: 'Matthew 13:55'},
    stone:   {frames: 2, dens: 0.0022, weight: 2, vref: 'Luke 2:4'},
    lamb:    {frames: 2, dens: 0.0013, weight: 2, vref: 'Luke 2:8'},      // the art is a sheep
    gift:    {frames: 3, dens: 0.0016, weight: 3, vref: 'Matthew 2:11'},
    manger:  {frames: 1, dens: 0.0010, weight: 1, vref: 'Luke 2:7'},
    lantern: {frames: 2, dens: 0.0010, weight: 1, vref: 'Luke 2:9'}
  },
  // heights in game pixels, one star for each scene of the walk, and the verse each unlocks
  STARS: [
    {h: 300,  vref: 'Matthew 2:1'}, {h: 660,  vref: 'Luke 2:30'}, {h: 1050, vref: 'Matthew 2:2'}, {h: 1500, vref: 'Luke 2:10'},
    {h: 1980, vref: 'Luke 2:14'}, {h: 2520, vref: 'Luke 2:11'}, {h: 3120, vref: 'Luke 2:7'}, {h: 3780, vref: 'Matthew 2:11'}
  ],
  QUESTION_EVERY: 5,       // a Bible question after every 5th piece
  LIVES: 3, MAX_LIVES: 5,
  // by level: 0 Little Lamb, 1 Shepherd, 2 Priest, 3 Wise Man. drag: the piece follows your finger and drops when you let go
  // (the hardest level swings the piece instead). lives 0 = unlimited. grip: extra friction.
  LEVELS: [{drag: true, lives: 0}, {drag: true, lives: 5}, {drag: true, lives: 3}, {drag: false, lives: 3}],
  FONT: {display: 'Merienda, Georgia, serif', body: 'Inter, Arial, sans-serif'},
  load() {
    const s = {best: 0, stars: []};
    try { const o = JSON.parse(localStorage.getItem(this.SAVE)); if (o) { s.best = o.best | 0; s.stars = o.stars || []; } } catch (e) {}
    return s;
  },
  store(s) { try { localStorage.setItem(this.SAVE, JSON.stringify(s)); } catch (e) {} },
  get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
};
