#!/usr/bin/env python3
"""Records every English line the game can say aloud, in the same lively stock voice as the demo videos (Chatterbox, checked by Whisper),
so the game's voice works on a phone that is on silent (recorded audio plays; the phone's own speech can be muted).
  node tools/game-voice/collect-strings.js          -> /tmp/en-strings.json  (needs the local server: cd src && python3 -m http.server 8765)
  python3 tools/game-voice/voice-en.py              -> ~/Movies/FollowTheStar-demo/game-voice/NNN.wav + lines.json
  python3 tools/game-voice/build-clips.py           -> src/play/assets/voice/en/*.mp3 + index.json"""
import json, os, re, sys, tempfile, importlib.util
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
strings = json.load(open("/tmp/en-strings.json"))
def spoken(s):          # how the line is said (the clip is still looked up by the original text)
    s = re.sub(r"\b([1-3]? ?[A-Z][a-z]+) (\d+):(\d+)\b", r"\1 chapter \2, verse \3", s)
    return s.replace("____", "blank")
lines = [spoken(s) for s in strings]
spec = importlib.util.spec_from_file_location("vo", os.path.expanduser("~/Documents/_learn/go-kart/tools/demo-voiceover/voiceover.py"))
vo = importlib.util.module_from_spec(spec); spec.loader.exec_module(vo)
helper = tempfile.mkdtemp(); GK = os.path.expanduser("~/Documents/_learn/go-kart/tools/demo-voiceover")
for src, dst in ((os.path.join(ROOT, "demo-video", "tts.py"), "clone_tts.py"), (GK + "/check_clips.py", "check_clips.py"), (GK + "/vowels.py", "vowels.py")):
    os.symlink(src, os.path.join(helper, dst))
vo.HERE = helper; vo.VOICE = "stock"
out = os.path.expanduser("~/Movies/FollowTheStar-demo/game-voice"); os.makedirs(out, exist_ok=True)
import shutil, glob
CH = 20                                   # small batches, each retried if Chatterbox falls over (it did, once, on a long run)
for k in range(0, len(lines), CH):
    part = lines[k:k + CH]; tmp = os.path.join(out, f"part{k:03d}")
    if all(os.path.exists(os.path.join(out, f"{k + j:02d}.wav")) for j in range(len(part))): print("batch", k, "already done", flush=True); continue     # (picks up where it left off)
    for attempt in range(3):
        try:
            shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp); vo.voice(part, tmp); break
        except SystemExit as e:           # Whisper still disagrees after the 6 tries: keep the best take (short lines like "Try again!" are hard for it)
            print("batch", k, "kept with Whisper doubts:", e, flush=True)
            if all(os.path.exists(os.path.join(tmp, f"{j:02d}.wav")) for j in range(len(part))): break
            print("batch", k, "files missing, retrying", flush=True)
        except Exception as e:
            print("batch", k, "failed, retrying", attempt + 1, flush=True)
    else:
        sys.exit(f"batch {k} failed 3 times")
    for j in range(len(part)): shutil.move(os.path.join(tmp, f"{j:02d}.wav"), os.path.join(out, f"{k + j:02d}.wav"))
    shutil.rmtree(tmp, ignore_errors=True); print("batch", k, "ok", flush=True)
json.dump({"strings": strings, "said": lines}, open(os.path.join(out, "lines.json"), "w"), indent=1)
print("done", len(lines))
