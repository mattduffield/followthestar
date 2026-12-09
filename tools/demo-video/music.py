#!/usr/bin/env python3
"""Original background music for the demo videos (no licence to worry about): synthesized bells, a soft pad, a plucked bass and
a light shaker. 'games' is bright and bouncy, 'journey' is slow and warm.   ~/.fts-art-venv/bin/python music.py games|journey [seconds]"""
import sys, os, wave
import numpy as np
SR = 44100
name = sys.argv[1]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 240
rng = np.random.default_rng(7)
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def env(n, a, d):  # attack a s, exponential decay with time constant d
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def bell(note, dur, vel=1.0, bright=2.0, decay=0.9):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(note)
    mod = bright * np.exp(-t * 4) * np.sin(2 * np.pi * f * 3.5 * t)
    return vel * np.sin(2 * np.pi * f * t + mod) * env(n, 0.004, decay) * 0.5
def pluck(note, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(note)
    w = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
    return vel * w * env(n, 0.005, 0.28) * 0.6
def pad(notes, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for nt in notes:
        for det in (-0.07, 0.0, 0.07):
            f = midi(nt) * 2 ** (det / 12)
            out += np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    a = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.8)
    return vel * out * a / (len(notes) * 3) * 0.55
def shaker(dur, vel=1.0):
    n = int(dur * SR); x = rng.standard_normal(n); x = np.diff(x, prepend=0)   # bright noise
    return vel * x * env(n, 0.002, 0.03) * 0.12
def place(buf, snd, at):
    i = int(at * SR); j = min(len(buf), i + len(snd))
    if i < len(buf): buf[i:j] += snd[:j - i]

if name in ("xmas", "games", "journey"):
    # "Silent Night" (Gruber, public domain), slow and soft: a music-box melody over a warm pad. Melody as (note, eighths), 6 eighths a bar.
    E8 = 0.36
    G, A, B, C5, D5, E5, F5 = 67, 69, 71, 72, 74, 76, 77
    mel = [(G, 3), (A, 1), (G, 2), (E5 - 12, 6), (G, 3), (A, 1), (G, 2), (E5 - 12, 6),
           (D5, 3), (D5, 1), (B, 2), (C5, 6), (C5, 4), (G, 2), (A, 3), (A, 1), (C5, 2),
           (B, 1), (A, 1), (G, 4), (G, 3), (A, 1), (G, 2), (E5 - 12, 6), (A, 3), (C5, 1), (B, 1), (A, 1),
           (G, 3), (A, 1), (G, 2), (E5 - 12, 6), (D5, 3), (F5, 1), (D5, 1), (B, 1), (C5, 6), (C5, 6)]
    chords = [[48, 52, 55]] * 4 + [[43, 47, 50]] * 2 + [[48, 52, 55]] * 2 + [[53, 57, 60]] * 2 + [[48, 52, 55]] * 2
    def box(note, dur, vel):                                   # a soft music-box note
        n = int(dur * SR); t = np.arange(n) / SR; f = midi(note)
        w = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 5) + 0.08 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9)
        return vel * w * env(n, 0.01, 0.9) * 0.45
    loop_len = sum(d for _, d in mel) * E8 + 2.0; total = int(secs / loop_len) + 2
    buf = np.zeros(int((total * loop_len + 6) * SR))
    for rep in range(total):
        t = rep * loop_len
        for bi, ch in enumerate(chords): place(buf, pad(ch + [ch[0] + 12], 6 * E8 + 0.9, 0.55), t + bi * 6 * E8)
        for nt, d in mel:
            place(buf, box(nt, 2.8, 0.8), t); t += d * E8
elif name == "games":
    bpm = 116; beat = 60 / bpm; bar = 4 * beat
    chords = [([48, 52, 55], 36), ([47, 50, 55], 43), ([45, 48, 52], 45), ([53, 57, 60], 41)]     # C G Am F: pad notes, bass root
    A = [[76, 0, 79, 76, 0, 74, 72, 0], [74, 0, 79, 74, 0, 71, 74, 0], [76, 0, 81, 76, 0, 72, 76, 0], [72, 74, 76, 0, 74, 72, 0, 0]]
    B = [[79, 0, 76, 79, 0, 81, 79, 0], [78, 0, 74, 78, 0, 79, 74, 0], [81, 0, 79, 76, 0, 72, 76, 0], [77, 76, 74, 0, 72, 0, 74, 76]]
    nbars = int(secs / bar) + 2; buf = np.zeros(int((nbars * bar + 4) * SR))
    for b in range(nbars):
        pn, root = chords[b % 4]; mel = (A if (b // 4) % 2 == 0 else B)[b % 4]; t0 = b * bar
        place(buf, pad(pn, bar + 0.3, 0.8), t0)
        place(buf, pluck(root, beat * 0.9, 1.0), t0); place(buf, pluck(root, beat * 0.9, 0.8), t0 + 2 * beat)
        for k in range(8):
            place(buf, shaker(0.08, 0.9 if k % 2 == 0 else 0.5), t0 + k * beat / 2)
            if mel[k]: place(buf, bell(mel[k], 1.4, 0.75), t0 + k * beat / 2)
        for k, nt in enumerate((pn[0] + 12, pn[1] + 12, pn[2] + 12, pn[1] + 12)):            # a light arpeggio
            place(buf, pluck(nt, beat * 0.6, 0.35), t0 + (k * 2 + 1) * beat / 2)
else:
    bpm = 76; beat = 60 / bpm; bar = 4 * beat
    chords = [([50, 53, 57], 38), ([46, 50, 53], 34), ([53, 57, 60], 41), ([48, 52, 55], 36)]   # Dm Bb F C
    mel = [[74, 0, 0, 77, 0, 76, 0, 0], [74, 0, 0, 72, 0, 70, 0, 0], [77, 0, 0, 81, 0, 79, 0, 77], [76, 0, 0, 0, 72, 0, 0, 0]]
    nbars = int(secs / bar) + 2; buf = np.zeros(int((nbars * bar + 4) * SR))
    for b in range(nbars):
        pn, root = chords[b % 4]; t0 = b * bar
        place(buf, pad(pn, bar + 0.8, 1.0), t0)
        place(buf, pluck(root, beat * 1.6, 0.9), t0)
        for k in range(8):
            if mel[b % 4][k]: place(buf, bell(mel[b % 4][k], 2.6, 0.7, 1.5, 1.4), t0 + k * beat / 2)
        for k, nt in enumerate((pn[0] + 24, pn[2] + 12, pn[1] + 24, pn[2] + 12)):
            place(buf, bell(nt, 1.6, 0.18, 1.0, 0.8), t0 + (k * 2 + 1) * beat / 2)
        if b % 2 == 0: place(buf, shaker(0.6, 0.5) * np.linspace(0, 1, int(0.6 * SR)) if False else shaker(0.5, 0.35), t0 + 3.5 * beat)
buf = buf[: int(secs * SR)]
# gentle fade in and out, soft limit, stereo with a touch of delay for width
buf *= np.minimum(1, np.arange(len(buf)) / (2 * SR)) * np.minimum(1, (len(buf) - np.arange(len(buf))) / (3 * SR))
d = int(0.023 * SR); r = np.concatenate([np.zeros(d), buf[:-d]])
st = np.stack([buf + 0.25 * r, r + 0.25 * buf], axis=1)
st = np.tanh(st * 1.4) / np.tanh(1.4); st *= 0.8 / np.abs(st).max()
out = os.path.expanduser(f"~/Movies/FollowTheStar-demo/music-{name}.wav")
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print("wrote", out, f"{secs:.0f}s")
