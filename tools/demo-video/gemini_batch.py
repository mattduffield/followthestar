#!/usr/bin/env python3
"""Voice a list of lines with Gemini Zephyr (Whisper-checked), resumable, a few at a time.
  gemini_batch.py games|journey      -> ~/Movies/FollowTheStar-demo/<name>/NN.wav + lines.json (what compose.py reads)
  gemini_batch.py game-en|game-es|game-ru|game-uk -> ~/Movies/FollowTheStar-demo/game-voice/NN.wav + lines.json (needs /tmp/<lang>-strings.json from collect-strings.js <lang>)"""
import json, os, re, sys, wave
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemini_tts as g
name = sys.argv[1]; VOICE = "Zephyr"; LANG = name[-2:] if name.startswith("game-") else "en"
if name.startswith("game-"):
    strings = json.load(open(f"/tmp/{LANG}-strings.json"))
    W = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split()
    w = lambda n: W[int(n)] if int(n) <= 20 else n
    CV = {"es": "capítulo {c}, versículo {v}", "ru": "глава {c}, стих {v}", "uk": "розділ {c}, вірш {v}"}
    def sp(s):
        if LANG == "en":
            s = re.sub(r"\b([1-3]? ?[A-Z][a-z]+) (\d+):(\d+)\b", lambda m: f"{m[1]}, chapter {w(m[2])}, verse {w(m[3])}.", s)
        else:       # a bare reference like "Лука 2:7" is refused by Gemini: say it in words
            s = re.sub(r"^((?:[1-3] )?[^\d:]+?) (\d+):(\d+)$", lambda m: m[1] + ", " + CV[LANG].format(c=m[2], v=m[3]) + ".", s)
        return s.replace("____", {"en": "blank", "es": "espacio en blanco", "ru": "пропуск", "uk": "пропуск"}[LANG])
    lines = [sp(s) for s in strings]; out = os.path.expanduser("~/Movies/FollowTheStar-demo/game-voice" + ("" if LANG == "en" else "-" + LANG))
else:
    from scripts import LINES
    lines = LINES[name]; strings = None; out = os.path.expanduser(f"~/Movies/FollowTheStar-demo/{name}")
os.makedirs(out, exist_ok=True)
def one(i):
    f = os.path.join(out, f"{i:02d}.wav")
    if os.path.exists(f): return
    g.speak_checked(lines[i], VOICE, f, lang=LANG)
with ThreadPoolExecutor(4) as ex:
    for i, _ in enumerate(ex.map(one, range(len(lines)))):
        if i % 20 == 0: print("done", i, flush=True)
def dur(f):
    w = wave.open(f); return w.getnframes() / w.getframerate()
meta = {"strings": strings, "said": lines} if strings else {"lines": lines, "dur": [dur(os.path.join(out, f"{i:02d}.wav")) for i in range(len(lines))]}
json.dump(meta, open(os.path.join(out, "lines.json"), "w"), indent=1)
print("finished", len(lines))
