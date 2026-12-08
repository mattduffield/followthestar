#!/usr/bin/env python3
"""Stack the Stable: build the pieces atlas for Phaser.

  python3 tools/game-art/build-atlas.py placeholder SRC_DIR   # draw stand-in pieces into SRC_DIR
  python3 tools/game-art/build-atlas.py pack SRC_DIR [OUT_DIR] # pack SRC_DIR/*.png into the atlas

SRC_DIR holds one trimmed PNG per sprite, named like the frame: hay_1.png, lamb_2.png ...
OUT_DIR (default src/play2/assets) gets:
  pieces.png        the atlas image (<= 2048 wide, 2px padding, edge pixels repeated)
  pieces.json       Phaser "JSON Hash" atlas
  shapes.json       physics outline per frame: convex, <= 8 points, pixels from the frame's top-left

The sizes below are the final game sizes (game px, canvas 1080x1920) from the Firefly prompt sheet.
"""
import json, os, sys
from PIL import Image, ImageDraw

PAD = 2
MAX_W = 2048
MAX_HULL = 8

# name: (width, height, how many variants)
SPEC = {
    'hay':      (222, 114, 2),
    'beam':     (354, 48, 2),
    'stone':    (162, 156, 2),
    'lamb':     (162, 102, 2),
    'lantern':  (72, 126, 2),
    'gift':     (114, 114, 3),   # gold, frankincense, myrrh
    'manger':   (264, 96, 1),
    'jar':      (108, 132, 1),
}

# ---------- stand-in art (so the game and the pipeline work before the Firefly art arrives) ----------
def placeholder(src):
    os.makedirs(src, exist_ok=True)
    fills = {'hay': ('#e8c35a', '#a6822a'), 'beam': ('#9a6a3a', '#5e3b1c'), 'stone': ('#a9a39a', '#6f6a62'),
             'lamb': ('#f4f0e6', '#b8b2a2'), 'lantern': ('#ffd36b', '#7a5a1c'), 'manger': ('#b07a45', '#6a431f'),
             'jar': ('#c7753f', '#7b3f1c')}
    gifts = [('#f2c230', '#9a7410'), ('#d9b36c', '#80622a'), ('#8a4f7a', '#4c2442')]
    for name, (w, h, n) in SPEC.items():
        for v in range(1, n + 1):
            im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            a, b = gifts[v - 1] if name == 'gift' else fills[name]
            box = (1, 1, w - 2, h - 2)
            if name == 'lamb':
                d.rounded_rectangle((1, h * .2, w - 2, h * .88), radius=h * .3, fill=a, outline=b, width=3)
                d.ellipse((w * .72, 1, w - 2, h * .5), fill='#4a4036')
            elif name == 'lantern':
                d.rounded_rectangle((w * .15, 1, w * .85, h - 2), radius=10, fill=a, outline=b, width=3)
            elif name == 'jar':
                d.rounded_rectangle((w * .1, h * .15, w * .9, h - 2), radius=w * .3, fill=a, outline=b, width=3)
                d.rectangle((w * .3, 1, w * .7, h * .22), fill=b)
            elif name == 'manger':
                d.polygon([(1, 1), (w - 2, 1), (w * .85, h - 2), (w * .15, h - 2)], fill=a, outline=b)
            elif name == 'stone':
                d.rounded_rectangle(box, radius=34, fill=a, outline=b, width=3)
            else:
                d.rounded_rectangle(box, radius=10, fill=a, outline=b, width=3)
                if name == 'gift':
                    d.rectangle((w * .45, 1, w * .55, h - 2), fill=b)
                    d.rectangle((1, h * .45, w - 2, h * .55), fill=b)
            im.save(os.path.join(src, f'{name}_{v}.png'))
    print('placeholder art ->', src)

# ---------- physics outline ----------
def hull(points):
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def simplify(poly, n, keep=()):
    """Drop the corner that changes the shape least until n points are left (never one in `keep`)."""
    poly = list(poly)
    def area(i):
        a, b, c = poly[i-1], poly[i], poly[(i+1) % len(poly)]
        return abs((b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])) / 2
    while len(poly) > n:
        cand = [i for i in range(len(poly)) if tuple(poly[i]) not in keep]
        if not cand: break
        poly.pop(min(cand, key=area))
    return poly

def outline(im):
    """A convex outline with a FLAT bottom and a flat top: pieces that rest on a single low corner rock and slide, so the
    bottom and top few percent of the picture are squared off between their leftmost and rightmost pixels."""
    a = im.getchannel('A').point(lambda v: 255 if v > 128 else 0)
    w, h = a.size
    px = a.load()
    bb = a.getbbox(); y0, y1 = bb[1], bb[3]
    if (bb[2] - bb[0]) > 4 * (y1 - y0):   # a long plank: its picture is a little slanted, but the outline is a plain rectangle
        return [[bb[0], y0], [bb[2], y0], [bb[2], y1], [bb[0], y1]]
    band = max(3, int(0.09 * (y1 - y0)))
    def extent(rows):
        xs = [x for y in rows for x in range(w) if px[x, y]]
        return (min(xs), max(xs) + 1) if xs else None
    bot = extent(range(y1 - band, y1)); top = extent(range(y0, y0 + band))
    pts = []
    for y in range(y0 + band, y1 - band, 3):
        xs = [x for x in range(w) if px[x, y]]
        if xs: pts += [(min(xs), y), (max(xs) + 1, y)]
    for x in range(0, w, 3):
        ys = [y for y in range(y0 + band, y1 - band) if px[x, y]]
        if ys: pts += [(x, min(ys)), (x, max(ys) + 1)]
    corners = [(bot[0], y1), (bot[1], y1), (top[0], y0), (top[1], y0)]
    pts += corners
    return [[round(x, 1), round(y, 1)] for x, y in simplify(hull(pts), MAX_HULL, keep=set(corners))]

# ---------- packing ----------
def extrude(im):
    w, h = im.size
    out = Image.new('RGBA', (w + 2*PAD, h + 2*PAD), (0, 0, 0, 0))
    out.paste(im, (PAD, PAD))
    for i in range(PAD):
        out.paste(im.crop((0, 0, w, 1)), (PAD, i))
        out.paste(im.crop((0, h-1, w, h)), (PAD, PAD + h + i))
    for i in range(PAD):
        out.paste(out.crop((PAD, 0, PAD + 1, h + 2*PAD)), (i, 0))
        out.paste(out.crop((PAD + w - 1, 0, PAD + w, h + 2*PAD)), (PAD + w + i, 0))
    return out

def pack(src, out):
    files = sorted(f for f in os.listdir(src) if f.lower().endswith('.png') and not f.startswith('_'))   # _preview.png is for looking at, not for packing
    if not files: sys.exit('no PNGs in ' + src)
    items = [(os.path.splitext(f)[0], Image.open(os.path.join(src, f)).convert('RGBA')) for f in files]
    items.sort(key=lambda t: (-t[1].height, t[0]))
    x = y = row = 0
    place = []
    for name, im in items:
        w, h = im.width + 2*PAD, im.height + 2*PAD
        if x + w > MAX_W: x, y, row = 0, y + row, 0
        place.append((name, im, x, y)); x += w; row = max(row, h)
    H = 1
    while H < y + row: H *= 2
    if H > 2048: sys.exit('atlas would be taller than 2048 px: split it into two atlases')
    atlas = Image.new('RGBA', (MAX_W, H), (0, 0, 0, 0))
    frames, shapes = {}, {}
    for name, im, px, py in place:
        atlas.paste(extrude(im), (px, py))
        fx, fy = px + PAD, py + PAD
        frames[name] = {'frame': {'x': fx, 'y': fy, 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': False,
                        'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height},
                        'sourceSize': {'w': im.width, 'h': im.height}}
        shapes[name] = outline(im)
    os.makedirs(out, exist_ok=True)
    atlas.save(os.path.join(out, 'pieces.png'), optimize=True)
    json.dump({'frames': frames, 'meta': {'image': 'pieces.png', 'format': 'RGBA8888', 'size': {'w': MAX_W, 'h': H}, 'scale': '1'}},
              open(os.path.join(out, 'pieces.json'), 'w'), indent=1)
    json.dump(shapes, open(os.path.join(out, 'shapes.json'), 'w'))
    print(f'{len(frames)} frames -> {out}/pieces.png ({MAX_W}x{H}, {os.path.getsize(os.path.join(out, "pieces.png"))//1024} KB)')

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('placeholder', 'pack'): sys.exit(__doc__)
    if sys.argv[1] == 'placeholder': placeholder(sys.argv[2])
    else: pack(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'src/play2/assets')
