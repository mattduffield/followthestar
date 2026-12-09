#!/usr/bin/env python3
"""Compose the finished demo video from the recording, the voice clips and the QR code.
  /tmp/qrenv/bin/python3.15 tools/demo-video/compose.py games|journey
Layout (1920x1080, for a TV): the recording (a phone-shaped window for the games, full width for the journey), the Say line as a
caption, a small QR in the corner all the time, and a big QR for the last line plus a few seconds more."""
import json, os, subprocess, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
name = sys.argv[1]
SKY = os.path.expanduser("~/Documents/_dev/followthestar/src/play/assets/sky1.jpg")
D = os.path.expanduser(f"~/Movies/FollowTheStar-demo/{name}")
T = json.load(open(f"{D}/lines.json")); LINES, DUR = T["lines"], T["dur"]
BEATS = json.load(open(f"{D}/beats.json"))
CFG = {
  "games": dict(title="Play the Games", sub="Stack the Stable · Picture Puzzle · Memory Match", cta="Scan to play", qr="play", url="followthestar.church/play", phone=True),
  "journey": dict(title="The Journey", sub="Follow the wise men to Bethlehem", cta="Scan to follow along", qr="journey", url="followthestar.church/journey", phone=False),
}[name]
QR = Image.open(os.path.expanduser(f"~/Movies/FollowTheStar-demo/qr/{CFG['qr']}.png")).convert("RGB")
BOLD = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"; REG = "/System/Library/Fonts/Supplemental/Arial.ttf"
f = lambda p, s: ImageFont.truetype(p, s)
GOLD = (255, 219, 89, 255); W, H = 1920, 1080
PRE, TAIL = 0.4, 6.0                       # the video starts just before the first line; the end card holds a few seconds
LEAD = 0.15
start = BEATS[0] - PRE
t = lambda b: b - start
end = t(BEATS[-1]) + DUR[-1] + TAIL
# right-hand panel x range
PX0 = 800 if CFG["phone"] else 80

def panel(i, big):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if CFG["phone"]:
        d.rounded_rectangle((120, 40, 700, 1040), 44, outline=(11, 13, 44, 255), width=20)      # a hollow phone frame: the game shows through
        d.rounded_rectangle((118, 38, 702, 1042), 46, outline=GOLD, width=4)
    # title block
    x0 = PX0 if CFG["phone"] else 80
    d.text((x0, 70), "Follow the Star", font=f(BOLD, 96), fill=GOLD)
    d.text((x0, 190), CFG["title"], font=f(BOLD, 64), fill=(255, 255, 255, 255))
    d.text((x0, 270), CFG["sub"], font=f(REG, 36), fill=(220, 220, 248, 255))
    if CFG["phone"]:
        # caption
        if i is not None and not big:
            y = 400
            for ln in textwrap.wrap(LINES[i], 30):
                d.text((x0, y), ln, font=f(BOLD, 56), fill=(255, 255, 255, 255)); y += 76
    else:
        if i is not None and not big:
            lines = textwrap.wrap(LINES[i], 62); y = H - 70 - 62 * len(lines)
            d.rounded_rectangle((60, y - 20, 1500, H - 30), 24, fill=(7, 11, 34, 210))
            for ln in lines:
                d.text((90, y), ln, font=f(BOLD, 46), fill=(255, 255, 255, 255)); y += 62
    # QR: small in the corner, big on the last line
    if big:
        q = QR.resize((480, 480), Image.NEAREST); bx, by = (PX0 + 150 if CFG["phone"] else 1000), 340
        d.rounded_rectangle((bx - 30, by - 30, bx + 510, by + 640), 28, fill=(255, 255, 255, 255))
        im.paste(q, (bx, by))
        d.text((bx + 240, by + 500), CFG["cta"], font=f(BOLD, 52), fill=(11, 13, 44, 255), anchor="mt")
        d.text((bx + 240, by + 565), CFG["url"], font=f(REG, 34), fill=(60, 60, 90, 255), anchor="mt")
    else:
        q = QR.resize((230, 230), Image.NEAREST); bx, by = W - 290, H - 410
        d.rounded_rectangle((bx - 20, by - 20, bx + 250, by + 330), 20, fill=(255, 255, 255, 255))
        im.paste(q, (bx, by))
        d.text((bx + 115, by + 242), CFG["cta"], font=f(BOLD, 28), fill=(11, 13, 44, 255), anchor="mt")
    return im

ov = []
for i in range(len(LINES)):
    big = i == len(LINES) - 1
    p = f"/tmp/ov-{name}-{i}.png"; panel(i, big).save(p)
    a = t(BEATS[i]); b = t(BEATS[i + 1]) if i + 1 < len(LINES) else end
    ov.append((p, a if i else 0, b))
# a bigger QR for the last line, held to the end
last_big = f"/tmp/ov-{name}-big.png"; panel(len(LINES) - 1, True).save(last_big)

# ffmpeg: sky background, phone recording, overlays, audio
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/raw.webm", "-r", "30", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", f"{D}/raw.mp4"], check=True)
inputs = ["-loop", "1", "-i", SKY, "-ss", f"{start:.2f}", "-i", f"{D}/raw.mp4"]
for p, a, b in ov: inputs += ["-loop", "1", "-i", p]
for i in range(len(LINES)): inputs += ["-i", f"{D}/{i:02d}.wav"]
n = len(LINES)
fc = [f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},gblur=sigma=14,eq=brightness=-0.25[bg]"]
if CFG["phone"]:
    fc.append(f"[1:v]scale=540:960,fps=30,tpad=stop_mode=clone:stop_duration={TAIL + 2},format=yuv420p[rec]")
    fc.append("[bg][rec]overlay=140:60:eof_action=pass[b0]")
    cur = "b0"
else:
    fc.append(f"[1:v]scale=1920:1080,fps=30,tpad=stop_mode=clone:stop_duration={TAIL + 2},format=yuv420p[rec]")
    fc.append("[rec]null[b0]"); cur = "b0"
# phone frame goes over the recording's edges? the frame is drawn under; the overlays carry it
for k, (p, a, b) in enumerate(ov):
    fc.append(f"[{cur}][{2 + k}:v]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[o{k}]"); cur = f"o{k}"
auds = []
for i in range(n):
    ms = int(max(0, t(BEATS[i]) + LEAD) * 1000)
    fc.append(f"[{2 + n + i}:a]adelay={ms}|{ms}[a{i}]"); auds.append(f"[a{i}]")
fc.append("".join(auds) + f"amix=inputs={n}:normalize=0,loudnorm=I=-16:TP=-1.5,apad=pad_dur=2[aout]")
out = f"{D}/../FollowTheStar-{name}-demo.mp4"
cmd = ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", f"[{cur}]", "-map", "[aout]",
       "-t", f"{end:.2f}", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "160k", out]
print(" ".join(cmd[:6]), "...", out)
subprocess.run(cmd, check=True)
print("wrote", os.path.realpath(out), f"{end:.1f}s")
