#!/usr/bin/env python3
"""Compose the finished demo video from the recording, the voice clips and the QR code.
  /tmp/qrenv/bin/python3.15 tools/demo-video/compose.py games|journey
Layout (1920x1080, for a TV): the recording (a phone-shaped window for the games, full width for the journey), the Say line as a
caption, a small QR in the corner all the time, and a big QR for the last line plus a few seconds more."""
import json, os, re, subprocess, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
name = sys.argv[1]
SKY = os.path.expanduser("~/Documents/_dev/followthestar/src/play/assets/sky1.jpg")
D = os.path.expanduser(f"~/Movies/FollowTheStar-demo/{name}")
T = json.load(open(f"{D}/lines.json")); LINES, DUR = T["lines"], T["dur"]
BEATS = json.load(open(f"{D}/beats.json"))
CFG = {
  "games": dict(title="Play the Games", sub="Stack the Stable · Picture Puzzle · Memory Match", cta="Scan to play", qr="play", url="followthestar.church/play", phone=True),
  "journey": dict(title="The Journey", sub="Follow the wise men to Bethlehem", cta="Scan to follow", qr="journey", url="followthestar.church/journey", phone=False),
}[name]
QR = Image.open(os.path.expanduser(f"~/Movies/FollowTheStar-demo/qr/{CFG['qr']}.png")).convert("RGB")
BOLD = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"; REG = "/System/Library/Fonts/Supplemental/Arial.ttf"
f = lambda p, s: ImageFont.truetype(p, s)
GOLD = (255, 219, 89, 255); W, H = 1920, 1080
GAP, LEAD, TAIL = 0.45, 0.2, 7.0

# ---- timeline: every line gets its own stretch of video; the recording is sped up where it is quiet and held where it is short
n = len(LINES)
spans = []
for i in range(n):
    s0 = BEATS[i] if i else BEATS[0] - 0.3
    e0 = BEATS[i + 1] if i + 1 < n else BEATS[-1] + 2.0
    spans.append((s0, e0))
FX = json.load(open(f"{D}/fx.json")) if os.path.exists(f"{D}/fx.json") else []
fxat = {}                                  # beat index -> (wav, seconds): the game's own spoken reading, heard before the narration line
for k, f_ in enumerate(FX):
    idx = min(range(n), key=lambda b: abs(BEATS[b] - f_["t"]))
    wav = f"{D}/fx{k}.wav"
    if not os.path.exists(wav):                       # voiced once in the same Chatterbox stock voice as the narration (tts.py), then reused
        txt = re.sub(r"^Bible question\s*·\s*(Little Lamb|Shepherd|Priest|Wise Man)\s*", "", f_["text"])
        json.dump([txt], open(f"/tmp/fx{k}.json", "w"))
        os.makedirs(f"/tmp/fxo{k}", exist_ok=True)
        subprocess.run([os.path.expanduser("~/chatterbox-venv/bin/python"), os.path.join(os.path.dirname(os.path.abspath(__file__)), "tts.py"), "stock", f"/tmp/fx{k}.json", f"/tmp/fxo{k}", "0.65", "0.4"], check=True)
        os.replace(f"/tmp/fxo{k}/00.wav", wav)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
    fxat[idx] = (wav, dur, k)
pre = [fxat[i][1] + 0.9 if i in fxat else 0.0 for i in range(n)]
need = [pre[i] + DUR[i] + GAP + (0.3 if i == 0 else 0) for i in range(n)]
speed, outlen, hold = [], [], []
for (s0, e0), nd in zip(spans, need):
    R = e0 - s0; sp = min(5.0, max(0.7, R / nd)); L = R / sp
    speed.append(sp); outlen.append(max(L, nd)); hold.append(max(0.0, nd - L))
cum = [sum(outlen[:i]) for i in range(n)]
end = sum(outlen) + TAIL
print("video", f"{end:.0f}s;", "speed-ups", [round(x, 1) for x in speed])
# right-hand panel x range
PX0 = 800 if CFG["phone"] else 80

def panel(i, big):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if CFG["phone"]:
        d.rounded_rectangle((120, 40, 700, 1040), 44, outline=(11, 13, 44, 255), width=20)      # a hollow phone frame: the game shows through
        d.rounded_rectangle((118, 38, 702, 1042), 46, outline=GOLD, width=4)
    # title block
    x0 = PX0 if CFG["phone"] else 80
    if CFG["phone"]:
        d.text((x0, 70), "Follow the Star", font=f(BOLD, 96), fill=GOLD)
        d.text((x0, 190), CFG["title"], font=f(BOLD, 64), fill=(255, 255, 255, 255))
        d.text((x0, 270), CFG["sub"], font=f(REG, 36), fill=(220, 220, 248, 255))
    else:
        d.rounded_rectangle((174, 16, 1746, 902), 10, outline=GOLD, width=4)      # a gold frame round the page
    if CFG["phone"]:
        # caption
        if i is not None and not big:
            y = 400
            for ln in textwrap.wrap(LINES[i], 25):
                d.text((x0, y), ln, font=f(BOLD, 56), fill=(255, 255, 255, 255)); y += 76
    else:
        if i is not None and not big:
            lines = textwrap.wrap(LINES[i], 68); y = 926 + (2 - len(lines)) * 24
            d.rounded_rectangle((40, 914, 1740, 1062), 24, fill=(7, 11, 34, 235))
            for ln in lines:
                d.text((70, y), ln, font=f(BOLD, 44), fill=(255, 255, 255, 255)); y += 58
    # QR: small in the corner, big on the last line
    if big:
        q = QR.resize((480, 480), Image.NEAREST); bx, by = (PX0 + 150 if CFG["phone"] else 720), 340
        d.rounded_rectangle((bx - 30, by - 30, bx + 510, by + 640), 28, fill=(255, 255, 255, 255))
        im.paste(q, (bx, by))
        d.text((bx + 240, by + 500), CFG["cta"], font=f(BOLD, 52), fill=(11, 13, 44, 255), anchor="mt")
        d.text((bx + 240, by + 565), CFG["url"], font=f(REG, 34), fill=(60, 60, 90, 255), anchor="mt")
    elif CFG["phone"]:
        q = QR.resize((230, 230), Image.NEAREST); bx, by = W - 290, H - 410
        d.rounded_rectangle((bx - 20, by - 20, bx + 250, by + 330), 20, fill=(255, 255, 255, 255))
        im.paste(q, (bx, by))
        d.text((bx + 115, by + 242), CFG["cta"], font=f(BOLD, 28), fill=(11, 13, 44, 255), anchor="mt")
    else:                                                    # the journey: a small QR in the right-hand margin
        q = QR.resize((130, 130), Image.NEAREST); bx, by = 1771, 770
        d.rounded_rectangle((bx - 10, by - 10, bx + 140, by + 168), 14, fill=(255, 255, 255, 255))
        im.paste(q, (bx, by))
        d.text((bx + 65, by + 138), "Scan me", font=f(BOLD, 22), fill=(11, 13, 44, 255), anchor="mt")
    return im


ov = []
for i in range(n):
    big = i == n - 1
    p = f"/tmp/ov-{name}-{i}.png"; panel(i, big).save(p)
    ov.append((p, cum[i] if i else 0, cum[i] + outlen[i] if i + 1 < n else end))

inputs = ["-loop", "1", "-i", SKY, "-i", f"{D}/raw.mp4"]   # input 0 is unused for the journey
for p, a, b in ov: inputs += ["-loop", "1", "-i", p]
for i in range(n): inputs += ["-i", f"{D}/{i:02d}.wav"]
inputs += ["-stream_loop", "-1", "-i", os.path.expanduser(f"~/Movies/FollowTheStar-demo/music-{name}.wav")]
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/raw.webm", "-r", "25", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", f"{D}/raw.mp4"], check=True) if not os.path.exists(f"{D}/raw.mp4") or os.path.getmtime(f"{D}/raw.mp4") < os.path.getmtime(f"{D}/raw.webm") else None
fc = [f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},gblur=sigma=14,eq=brightness=-0.25,fps=25[bg]"]
sz = "540:960" if CFG["phone"] else "1568:882"
segs = []
for i, ((s0, e0), f_, h_) in enumerate(zip(spans, speed, hold)):
    pad = f",tpad=stop_mode=clone:stop_duration={h_ + 0.05:.2f}" if h_ > 0.02 else ""
    fc.append(f"[1:v]trim=start={s0:.3f}:end={e0:.3f},setpts=(PTS-STARTPTS)/{f_:.4f},fps=25,scale={sz}{pad},setpts=PTS-STARTPTS[s{i}]")
    segs.append(f"[s{i}]")
fc.append("".join(segs) + f"concat=n={n}:v=1:a=0,tpad=stop_mode=clone:stop_duration={TAIL + 1:.1f},format=yuv420p[rec]")
fc.append("[bg][rec]overlay=" + ("140:60" if CFG["phone"] else "176:18") + ":eof_action=pass[b0]")
cur = "b0"
for k, (p, a, b) in enumerate(ov):
    fc.append(f"[{cur}][{2 + k}:v]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[o{k}]"); cur = f"o{k}"
auds = []
for i in range(n):
    ms = int((cum[i] + pre[i] + LEAD) * 1000)
    fc.append(f"[{2 + n + i}:a]adelay={ms}|{ms}[a{i}]"); auds.append(f"[a{i}]")
for i, (wav, dur, k) in fxat.items():                 # the question read aloud, as the game does it
    inputs += ["-i", wav]; idx = 2 + 2 * n + 1 + k; ms = int((cum[i] + 0.5) * 1000)
    fc.append(f"[{idx}:a]volume=0.9,adelay={ms}|{ms}[fx{k}]"); auds.append(f"[fx{k}]")
mus = 2 + 2 * n
NOMUSIC = len(sys.argv) > 2 and sys.argv[2] == "nomusic"   # default: a steady quiet music bed (no ducking, so it never swells)
fc.append("".join(auds) + f"amix=inputs={len(auds)}:normalize=0,aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur={end:.1f}[vox]")
fc.append(f"[{mus}:a]atrim=0:{end:.1f},volume={0 if NOMUSIC else 0.06},afade=t=out:st={end - 3:.1f}:d=3[mus]")
fc.append("[vox][mus]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5,apad=pad_dur=2[aout]")
out = f"{D}/../FollowTheStar-{name}-demo{'-nomusic' if NOMUSIC else ''}.mp4"
cmd = ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", f"[{cur}]", "-map", "[aout]",
       "-t", f"{end:.2f}", "-r", "25", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", out]
subprocess.run(cmd, check=True)
print("wrote", os.path.realpath(out), f"{end:.1f}s")
