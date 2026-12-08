#!/usr/bin/env python3
"""Stack the Stable: turn the Firefly skies and star layers into the small files the game loads.

  ~/.fts-art-venv/bin/python tools/game-art/cut-sky.py [OUT_DIR]     (default src/play2/assets)

sky1..sky4.jpg   720 x 1280, a soft gradient each (the game cross-fades them as the tower climbs)
stars1.jpg, stars2.jpg   1080 x 1388 star fields on black (the game adds them over the sky and drifts them)
Sky 2 and sky 4 had hills drawn along the bottom, so those are cropped off; sky 4 is flipped so its gold glow is at the TOP.
A little noise is added so the gradients don't show bands on a phone.
"""
import os, sys
import numpy as np
from PIL import Image

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def dither(im, amount=1.6):
    a = np.asarray(im, dtype=np.float32) + rng.normal(0, amount, (im.height, im.width, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

# name, source, share of the height to keep from the top (drops the hills), flip upside down?
SKIES = [('sky1', 'jr-game-sky-1.png', 1.0, False), ('sky2', 'jr-game-sky-2.png', 0.80, False),
         ('sky3', 'jr-game-sky-3.png', 1.0, False), ('sky4', 'jr-game-sky-4.png', 0.62, True)]
for name, src, keep, flip in SKIES:
    im = Image.open(os.path.join(ART, src)).convert('RGB')
    im = im.crop((0, 0, im.width, int(im.height * keep)))
    if flip: im = im.transpose(Image.FLIP_TOP_BOTTOM)
    im = dither(im.resize((720, 1280), Image.LANCZOS))
    p = os.path.join(OUT, name + '.jpg'); im.save(p, quality=86, optimize=True, progressive=True)
    print(name, os.path.getsize(p) // 1024, 'KB')
for name, src in (('stars1', 'jr-game-stars-1.png'), ('stars2', 'jr-game-stars-2.png')):
    im = Image.open(os.path.join(ART, src)).convert('RGB').resize((1080, 1388), Image.LANCZOS)
    p = os.path.join(OUT, name + '.jpg'); im.save(p, quality=84, optimize=True, progressive=True)
    print(name, os.path.getsize(p) // 1024, 'KB')
