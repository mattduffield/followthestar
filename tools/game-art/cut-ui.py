#!/usr/bin/env python3
"""Stack the Stable: cut the parchment (verse card) and the plaque (button) out of their sheets (WebP with transparency).

  ~/.fts-art-venv/bin/python tools/game-art/cut-ui.py [OUT_DIR]     (default src/play2/assets)

Both are the only coloured things on their sheet (the shadows Firefly adds are grey), so the cut keeps what has colour.
Writes parchment.webp (about 880 wide) and plaque.webp (520 wide); preview in /tmp/ui-preview.png.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
os.makedirs(OUT, exist_ok=True)

def cut(src, sat_min, width, name):
    a = np.array(Image.open(os.path.join(ART, src)).convert('RGB'))
    mx = a.max(axis=2).astype(float); mn = a.min(axis=2).astype(float)
    sat = (mx - mn) / np.maximum(mx, 1)
    m = ndi.binary_opening(sat > sat_min, iterations=2)
    lab, n = ndi.label(ndi.binary_closing(m, iterations=4))
    sizes = ndi.sum(m, lab, range(1, n + 1))
    m = ndi.binary_fill_holes(lab == (1 + int(np.argmax(sizes)))) & ndi.binary_dilation(m, iterations=6)
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_erosion(m, iterations=2)
    im = Image.fromarray(np.dstack([a, (m * 255).astype(np.uint8)]), 'RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    h = round(im.height * width / im.width)
    im = im.convert('RGBa').resize((width, h), Image.LANCZOS).convert('RGBA')
    p = os.path.join(OUT, name + '.webp'); im.save(p, 'WEBP', quality=90, method=6)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')
    return im

pa = cut('jr-game-parchment.png', 0.14, 880, 'parchment')
pl = cut('jr-game-plaque.png', 0.30, 520, 'plaque')
prev = Image.new('RGBA', (1500, pa.height + 20), (30, 40, 90, 255))
prev.alpha_composite(pa, (10, 10)); prev.alpha_composite(pl, (930, 60))
prev.save('/tmp/ui-preview.png')
