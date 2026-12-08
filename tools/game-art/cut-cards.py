#!/usr/bin/env python3
"""Stack the Stable: the eight verse pictures, shrunk to 400 x 400 with rounded corners and a thin brown frame (WebP).

  ~/.fts-art-venv/bin/python tools/game-art/cut-cards.py [OUT_DIR]     (default src/play2/assets)

card1.webp .. card8.webp, from jr-game-card-1.png .. -8.png (one picture for each star, in the order of the STARS list).
"""
import os, sys
from PIL import Image, ImageDraw

ART = os.path.expanduser('~/Documents/followthestar-art/firefly')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/play2/assets'
os.makedirs(OUT, exist_ok=True)
S, R, B = 400, 36, 6          # size, corner radius, frame width
SS = 4                         # draw the mask 4x bigger and shrink it, so the corners are smooth

for i in range(1, 9):
    im = Image.open(os.path.join(ART, f'jr-game-card-{i}.png')).convert('RGB').resize((S, S), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (S * SS, S * SS), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S * SS - 1, S * SS - 1), radius=R * SS, fill=255)
    mask = mask.resize((S, S), Image.LANCZOS)
    frame = Image.new('L', (S * SS, S * SS), 0)
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle((0, 0, S * SS - 1, S * SS - 1), radius=R * SS, fill=255)
    d.rounded_rectangle((B * SS, B * SS, (S - B) * SS - 1, (S - B) * SS - 1), radius=(R - B) * SS, fill=0)
    frame = frame.resize((S, S), Image.LANCZOS)
    im.paste(Image.new('RGBA', (S, S), (122, 74, 28, 255)), (0, 0), frame)   # the frame
    im.putalpha(mask)
    p = os.path.join(OUT, f'card{i}.webp'); im.save(p, 'WEBP', quality=84, method=6)
    print(f'card{i}', os.path.getsize(p) // 1024, 'KB')

# the same eight pictures, larger and square-cornered, for the picture puzzle (loaded only when the puzzle is opened)
for i in range(1, 9):
    im = Image.open(os.path.join(ART, f'jr-game-card-{i}.png')).convert('RGB').resize((720, 720), Image.LANCZOS)
    p = os.path.join(OUT, f'pz{i}.webp'); im.save(p, 'WEBP', quality=82, method=6)
    print(f'pz{i}', os.path.getsize(p) // 1024, 'KB')
