#!/usr/bin/env python3
"""Stack the Stable: cut the four clouds and the star out of their white backgrounds (WebP with transparency).

  ~/.fts-art-venv/bin/python tools/game-art/cut-extras.py [OUT_DIR]     (default src/play2/assets)

cloud1..cloud4.webp (about 420 wide), star.webp (192 x 192). The soft grey shadows Firefly draws beside them are dropped.
Preview on a dark sky: /tmp/extras-preview.png
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
os.makedirs(OUT, exist_ok=True)

def load(name):
    a = np.array(Image.open(os.path.join(ART, name)).convert('RGB'))
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    return a, np.median(border, axis=0)

def finish(a, mask, width, path):
    mask = ndi.binary_erosion(mask, iterations=2)
    im = Image.fromarray(np.dstack([a, (mask * 255).astype(np.uint8)]), 'RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    h = round(im.height * width / im.width)
    im = im.convert('RGBa').resize((width, h), Image.LANCZOS).convert('RGBA')
    im.save(path, 'WEBP', quality=90, method=6)
    print(os.path.basename(path), im.size, os.path.getsize(path) // 1024, 'KB')
    return im

made = []
# the star: it is the only saturated thing on the sheet (the shadow beside it is grey)
a, bg = load('jr-game-star.png')
mx = a.max(axis=2).astype(float); mn = a.min(axis=2).astype(float)
sat = (mx - mn) / np.maximum(mx, 1)
m = ndi.binary_fill_holes(ndi.binary_opening(sat > 0.35, iterations=2))
lab, n = ndi.label(m); sizes = ndi.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sizes)))
made.append(finish(a, m, 192, os.path.join(OUT, 'star.webp')))

# the clouds: not white (tight tolerance, they have pale tops), then the four biggest pieces, top row left to right, bottom row left to right
a, bg = load('jr-game-clouds.png')
d = np.abs(a.astype(int) - bg).max(axis=2)
lab, _ = ndi.label(d <= 10)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
fg = ndi.binary_opening(~np.isin(lab, list(edge)), iterations=3)
# drop the soft grey shadow: low colour and not dark
mx = a.max(axis=2).astype(float); mn = a.min(axis=2).astype(float)
sat = (mx - mn) / np.maximum(mx, 1)
fg &= ~((sat < 0.06) & (mx > 150) & (mx < 246))
fg = ndi.binary_opening(ndi.binary_closing(fg, iterations=3), iterations=3)
lab, n = ndi.label(fg)
objs = ndi.find_objects(lab)
items = [(sl, i) for i, sl in enumerate(objs, 1) if (lab[sl] == i).sum() > 200000]
items.sort(key=lambda t: (round((t[0][0].start + t[0][0].stop) / 2 / (a.shape[0] / 2)), t[0][1].start))
print(len(items), 'clouds found')
for k, (sl, i) in enumerate(items[:4], 1):
    made.append(finish(a[sl], lab[sl] == i, 420, os.path.join(OUT, f'cloud{k}.webp')))

W = 1800; x = y = row = 10
prev = Image.new('RGBA', (W, 520), (30, 40, 90, 255))
for im in made:
    if x + im.width > W: x, y, row = 10, y + row + 10, 0
    prev.alpha_composite(im, (x, y)); x += im.width + 20; row = max(row, im.height)
prev.save('/tmp/extras-preview.png')
