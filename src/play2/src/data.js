// Stack the Stable: the pieces, their verses (King James), and the stars to reach.
// Sizes are game pixels on a 1080 x 1920 canvas and match the atlas frames.
window.FTS = {
  W: 1080, H: 1920,
  SAVE: 'fts-stack2',
  // frames: how many art variants exist (hay_1, hay_2 ...); dens: how heavy it is; weight: how often it comes
  TYPES: {
    hay:     {frames: 2, dens: 0.0012, weight: 3, name: 'Hay bale', ref: 'Luke 2:7', text: '…and laid him in a manger; because there was no room for them in the inn.'},
    beam:    {frames: 2, dens: 0.0009, weight: 2, name: 'Carpenter’s beam', ref: 'Matthew 13:55', text: 'Is not this the carpenter’s son?'},
    stone:   {frames: 2, dens: 0.0022, weight: 2, name: 'Stone of Bethlehem', ref: 'Luke 2:4', text: '…unto the city of David, which is called Bethlehem;'},
    lamb:    {frames: 2, dens: 0.0013, weight: 2, name: 'Lamb', ref: 'Luke 2:8', text: 'And there were in the same country shepherds abiding in the field, keeping watch over their flock by night.'},
    gift:    {frames: 3, dens: 0.0016, weight: 3, name: 'Gift', ref: 'Matthew 2:11', text: '…they presented unto him gifts; gold, and frankincense, and myrrh.'},
    manger:  {frames: 1, dens: 0.0010, weight: 1, name: 'Manger', ref: 'Luke 2:7', text: '…wrapped him in swaddling clothes, and laid him in a manger…'},
    lantern: {frames: 2, dens: 0.0010, weight: 1, name: 'Lantern', ref: 'Luke 2:9', text: '…the glory of the Lord shone round about them:'}
  },
  GIFT_NAMES: ['Gift of gold', 'Gift of frankincense', 'Gift of myrrh'],
  // heights in game pixels, one star for each scene of the walk
  STARS: [
    {h: 300,  t: 'The Journey Begins', ref: 'Matthew 2:1', v: 'Now when Jesus was born in Bethlehem of Judaea in the days of Herod the king, behold, there came wise men from the east to Jerusalem,'},
    {h: 660,  t: 'The Temple', ref: 'Luke 2:30', v: 'For mine eyes have seen thy salvation,'},
    {h: 1050, t: 'Herod’s Palace', ref: 'Matthew 2:2', v: 'Where is he that is born King of the Jews? for we have seen his star in the east, and are come to worship him.'},
    {h: 1500, t: 'Shepherds and Angels', ref: 'Luke 2:10', v: 'And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.'},
    {h: 1980, t: 'Glory to God', ref: 'Luke 2:14', v: 'Glory to God in the highest, and on earth peace, good will toward men.'},
    {h: 2520, t: 'Bethlehem', ref: 'Luke 2:11', v: 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.'},
    {h: 3120, t: 'The Manger', ref: 'Luke 2:7', v: 'And she brought forth her firstborn son, and wrapped him in swaddling clothes, and laid him in a manger; because there was no room for them in the inn.'},
    {h: 3780, t: 'The Gifts', ref: 'Matthew 2:11', v: 'And when they were come into the house, they saw the young child with Mary his mother, and fell down, and worshipped him: and when they had opened their treasures, they presented unto him gifts; gold, and frankincense, and myrrh.'}
  ],
  load() {
    const s = {best: 0, stars: []};
    try { const o = JSON.parse(localStorage.getItem(this.SAVE)); if (o) { s.best = o.best | 0; s.stars = o.stars || []; } } catch (e) {}
    return s;
  },
  store(s) { try { localStorage.setItem(this.SAVE, JSON.stringify(s)); } catch (e) {} }
};
