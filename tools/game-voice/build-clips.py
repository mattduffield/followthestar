#!/usr/bin/env python3
"""Turns the recorded game lines into the small files the game plays: src/play/assets/voice/en/<name>.mp3 and index.json
({"the spoken text": "<name>"}). Run after gemini_batch.py game-<lang> (argument: en|es|ru|uk, default en)."""
import json, os, sys, hashlib, subprocess
LANG = sys.argv[1] if len(sys.argv) > 1 else "en"
src = os.path.expanduser("~/Movies/FollowTheStar-demo/game-voice" + ("" if LANG == "en" else "-" + LANG))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "src", "play", "assets", "voice", LANG)
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    os.remove(os.path.join(out, f))
d = json.load(open(os.path.join(src, "lines.json")))
index = {}
for i, text in enumerate(d["strings"]):
    name = hashlib.sha1(text.encode()).hexdigest()[:10]
    wav = os.path.join(src, f"{i:02d}.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", "loudnorm=I=-16:TP=-1.5,silenceremove=start_periods=1:start_threshold=-50dB",
                    "-ac", "1", "-ar", "32000", "-b:a", "40k", os.path.join(out, name + ".mp3")], check=True)
    index[text] = name
json.dump(index, open(os.path.join(out, "index.json"), "w"), ensure_ascii=False, indent=0)
print(len(index), "clips,", sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, "KB")
