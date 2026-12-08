#!/usr/bin/env python3
"""Stack the Stable: cut Pip out of the Firefly sheet into a 3 x 2 spritesheet of 256 x 256 frames.

  ~/.fts-art-venv/bin/python tools/game-art/cut-pip.py [OUT_DIR]     (default src/play2/assets)

Frames (left to right, top to bottom): 0 stand (delighted), 1 cheer, 2 oops, 3 wave, 4 sit and look up, 5 laugh.
Every frame uses the same scale (the tallest pose, the cheer, is 232 px) and the feet stand on y = 240.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
SHEET = 'jr-game-pip-2.png'
F, FEET, TALL = 256, 240, 232
# (cell column 0-3, row 0-1, flip to face right?)
FRAMES = [(3, 0, False), (1, 0, False), (2, 0, False), (3, 1, False), (2, 1, False), (0, 1, False)]
TOL = 28

im = Image.open(os.path.join(ART, SHEET)).convert('RGB')
a = np.array(im); H, W, _ = a.shape
border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
bg = np.median(border, axis=0)
near = np.abs(a.astype(int) - bg).max(axis=2) <= TOL
lab, _ = ndi.label(near)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
fg = ~np.isin(lab, list(edge))
fg = ndi.binary_opening(fg, iterations=2)

# find the eight mice as blobs (closing joins a tail or a foot to its body), then sort them top row, left to right
lab, n = ndi.label(ndi.binary_closing(fg, iterations=10))
objs = ndi.find_objects(lab)
blobs = []
for i, sl in enumerate(objs, 1):
    if (lab[sl] == i).sum() < 30000: continue
    blobs.append(((sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2, i, sl))
ROW_SPLIT = H * 0.5
top = sorted([b for b in blobs if b[0] < ROW_SPLIT], key=lambda b: b[1])
bot = sorted([b for b in blobs if b[0] >= ROW_SPLIT], key=lambda b: b[1])
ordered = top + bot
print(len(top), 'mice on the top row,', len(bot), 'on the bottom')
cut = []
for col, row, flip in FRAMES:
    cy, cx, i, sl = (top if row == 0 else bot)[col]
    m = ndi.binary_erosion((lab[sl] == i) & fg[sl], iterations=2)
    rgba = np.dstack([a[sl], (m * 255).astype(np.uint8)])
    p = Image.fromarray(rgba, 'RGBA'); p = p.crop(p.getchannel('A').getbbox())
    cut.append(p)
print('heights', [p.height for p in cut], 'widths', [p.width for p in cut])

scale = TALL / cut[1].height
sheet = Image.new('RGBA', (F * 3, F * 2), (0, 0, 0, 0))
for i, p in enumerate(cut):
    q = p.convert('RGBa').resize((round(p.width * scale), round(p.height * scale)), Image.LANCZOS).convert('RGBA')
    if q.width > F - 4 or q.height > F - 8:
        s = min((F - 4) / q.width, (F - 8) / q.height)
        q = q.convert('RGBa').resize((round(q.width * s), round(q.height * s)), Image.LANCZOS).convert('RGBA')
    x = (i % 3) * F + (F - q.width) // 2
    y = (i // 3) * F + FEET - q.height
    sheet.alpha_composite(q, (x, y))
os.makedirs(OUT, exist_ok=True)
sheet.save(os.path.join(OUT, 'pip.png'), optimize=True)
prev = Image.new('RGBA', sheet.size, (60, 60, 80, 255)); prev.alpha_composite(sheet); prev.save('/tmp/pip-preview.png')
print('pip.png', sheet.size, os.path.getsize(os.path.join(OUT, 'pip.png')) // 1024, 'KB')
