#!/usr/bin/env python3
"""Stack the Stable: cut the ground pictures out of their white backgrounds (WebP with transparency).

  ~/.fts-art-venv/bin/python tools/game-art/cut-scenery.py [OUT_DIR]     (default src/play2/assets)

hills-far.webp, hills-near.webp  1080 wide strips (the far ones are solid at the bottom edge)
stable.webp                      the stable that stands behind the tower
platform.webp                    what the first piece lands on
Also prints the sizes, and writes /tmp/scenery-preview.png (on a dark sky) to check the edges by eye.
"""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
os.makedirs(OUT, exist_ok=True)

# name, source, tolerance for "this is the white background", final width, keep the bottom edge solid (touches the image edge)?, drop pale shadow?
JOBS = [
    ('hills-far',  'jr-game-hills-far.png',   30, 1080, True),
    ('hills-near', 'jr-game-hills-near.png',  40, 1180, False, 0, 12),
    ('stable',     'jr-game-stable-back.png', 40, 700,  False),
    ('platform',   'jr-game-platform.png',    40, 620,  False, 45),
]

def cut(src, tol, keep_bottom, hole_tol=0, trim=0):
    a = np.array(Image.open(os.path.join(ART, src)).convert('RGB'))
    border = np.concatenate([a[:8].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    if not keep_bottom: border = np.concatenate([border, a[-8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    near = np.abs(a.astype(int) - bg).max(axis=2) <= tol
    lab, _ = ndi.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]] + ([] if keep_bottom else [lab[-1]])))) - {0}
    fg = ~np.isin(lab, list(edge))
    fg = ndi.binary_opening(fg, iterations=2)
    if hole_tol:   # the grey-pink shadow under the platform, between its two rocks: low colour, so straw and rocks stay
        mx = a.max(axis=2).astype(float); mn = a.min(axis=2).astype(float)
        sat = (mx - mn) / np.maximum(mx, 1)
        ys, xs = np.where(fg); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        R, C = np.mgrid[0:fg.shape[0], 0:fg.shape[1]]
        gap = (R > y0 + 0.60 * (y1 - y0)) & (C > x0 + 0.24 * (x1 - x0)) & (C < x0 + 0.74 * (x1 - x0))
        fg &= ~(gap & (sat < hole_tol / 100.0) & (mx > 110))
        fg = ndi.binary_opening(fg, iterations=2)
    # keep the biggest piece plus anything big near it (a platform and its rocks), drop specks and stray shadow
    l2, n = ndi.label(ndi.binary_closing(fg, iterations=6))
    sizes = ndi.sum(fg, l2, range(1, n + 1))
    big = [i + 1 for i, s in enumerate(sizes) if s > 0.04 * max(sizes)]
    fg &= np.isin(l2, big)
    fg = ndi.binary_erosion(fg, iterations=2, border_value=1)
    rgba = np.dstack([a, (fg * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    return im.crop((0, 0, im.width, im.height - trim)) if trim else im

meta = {}
tiles = []
for name, src, tol, width, kb, *extra in JOBS:
    im = cut(src, tol, kb, *extra)
    h = round(im.height * width / im.width)
    im = im.convert('RGBa').resize((width, h), Image.LANCZOS).convert('RGBA')
    p = os.path.join(OUT, name + '.webp'); im.save(p, 'WEBP', quality=88, method=6)
    meta[name] = [width, h]
    print(name, (width, h), os.path.getsize(p) // 1024, 'KB')
    tiles.append((name, im))
json.dump(meta, open('/tmp/scenery-sizes.json', 'w'))
W = 1300; y = 10
prev = Image.new('RGBA', (W, 1500), (30, 40, 90, 255))
for name, im in tiles:
    prev.alpha_composite(im, (10, y)); y += im.height + 20
prev.crop((0, 0, W, y)).save('/tmp/scenery-preview.png')
