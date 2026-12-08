#!/usr/bin/env python3
"""Stack the Stable: cut the Firefly sheets into one trimmed PNG per piece (game size).

  ~/.fts-art-venv/bin/python tools/game-art/cut-sheets.py [OUT_DIR]

Needs numpy, scipy, pillow (python3 -m venv ~/.fts-art-venv && ~/.fts-art-venv/bin/pip install numpy scipy pillow).
Reads the sheets from ~/Documents/followthestar-art/firefly, writes OUT_DIR/<frame>.png (default /tmp/fts-cut)
and OUT_DIR/_preview.png (all pieces on a checkerboard so the cut edges can be checked by eye).
Then:  python3 tools/game-art/build-atlas.py pack OUT_DIR
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fts-cut'

# sheet file -> [(frame name, which blob, max width, max height[, share of the height to keep from the top: drops the base slab under the stones])]
# blobs are numbered left to right inside each row (rows top to bottom); 'row' groups blobs whose centres are within ROW_TOL px
SHEETS = {
    'jr-game-pieces-1a.png': [('hay_1', 0, 222, 114), ('hay_2', 1, 222, 114)],
    'jr-game-pieces-1.png':  [('beam_1', 2, 354, 52), ('beam_2', 3, 354, 52)],
    'jr-game-pieces-2a.png': [('stone_1', 0, 170, 150, 0.835), ('stone_2', 1, 170, 160, 0.86), ('manger_1', 2, 300, 150), ('jar_1', 3, 130, 130)],
    'jr-game-pieces-4-redo.png': [('gift_1', 0, 125, 120), ('gift_2', 1, 140, 125), ('gift_3', 2, 90, 125)],
    'jr-game-pieces-3a.png': [('lamb_1', 0, 190, 130), ('lamb_2', 1, 190, 130), ('lantern_1', 2, 80, 130), ('lantern_2', 4, 80, 130)],
}
ROW_TOL = 250
MIN_BLOB = 40000     # px at sheet size; smaller bits (specks, a stray shadow) are ignored
TOL_EDGE = 28        # how far from the background colour a pixel may be and still count as background (reached from the border)
TOL_HOLE = 8         # enclosed holes (a jar handle, a lantern ring) are cut out only if they are this close to the background
HOLE_MIN = 400


def bg_mask(a):
    h, w, _ = a.shape
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    d = np.abs(a.astype(int) - bg).max(axis=2)
    near = d <= TOL_EDGE
    lab, n = ndi.label(near)
    edge_labels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    out = np.isin(lab, list(edge_labels))
    # enclosed holes that are really the background colour
    tight, n2 = ndi.label(d <= TOL_HOLE)
    sizes = ndi.sum(np.ones_like(tight), tight, range(1, n2 + 1))
    for i, s in enumerate(sizes, 1):
        if s >= HOLE_MIN: out |= (tight == i)
    return out


def blobs(fg):
    lab, n = ndi.label(ndi.binary_closing(fg, iterations=3))
    objs = ndi.find_objects(lab)
    items = []
    for i, sl in enumerate(objs, 1):
        m = lab[sl] == i
        if m.sum() < MIN_BLOB: continue
        cy = (sl[0].start + sl[0].stop) / 2; cx = (sl[1].start + sl[1].stop) / 2
        items.append((cy, cx, i, sl))
    items.sort(key=lambda t: t[0])
    rows, cur = [], []
    for it in items:
        if cur and abs(it[0] - cur[0][0]) > ROW_TOL: rows.append(cur); cur = []
        cur.append(it)
    if cur: rows.append(cur)
    out = []
    for r in rows: out += sorted(r, key=lambda t: t[1])
    return lab, out


def main():
    os.makedirs(OUT, exist_ok=True)
    made = []
    for sheet, wanted in SHEETS.items():
        im = Image.open(os.path.join(ART, sheet)).convert('RGB')
        a = np.array(im)
        fg = ~bg_mask(a)
        fg = ndi.binary_opening(fg, iterations=2)
        lab, items = blobs(fg)
        print(sheet, len(items), 'pieces found')
        for name, k, mw, mh, *keep in wanted:
            cy, cx, i, sl = items[k]
            mask = lab[sl] == i
            if keep:
                rows = np.where(mask.any(axis=1))[0]
                mask[rows[0] + int((rows[-1] - rows[0]) * keep[0]):] = False
            mask = ndi.binary_erosion(mask, iterations=2)          # lose the fringe of background colour at the edge
            alpha = (mask * 255).astype(np.uint8)
            rgba = np.dstack([a[sl], alpha])
            pim = Image.fromarray(rgba, 'RGBA')
            bb = pim.getchannel('A').getbbox(); pim = pim.crop(bb)
            s = min(mw / pim.width, mh / pim.height)
            size = (max(1, round(pim.width * s)), max(1, round(pim.height * s)))
            pim = pim.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')   # premultiplied, so no halo
            pim.save(os.path.join(OUT, name + '.png'))
            made.append((name, pim))
            print('  ', name, size)
    # preview on a checkerboard
    W = 1600; x = y = row = 10
    sheet = Image.new('RGBA', (W, 900), (255, 0, 255, 255))
    chk = Image.new('RGBA', (W, 900)); px = chk.load()
    for yy in range(900):
        for xx in range(W): px[xx, yy] = (60, 60, 70, 255) if ((xx // 20) + (yy // 20)) % 2 else (110, 110, 120, 255)
    for name, pim in made:
        if x + pim.width > W - 10: x, y, row = 10, y + row + 16, 0
        chk.alpha_composite(pim, (x, y)); x += pim.width + 16; row = max(row, pim.height)
    chk.crop((0, 0, W, y + row + 10)).save(os.path.join(OUT, '_preview.png'))

main()
