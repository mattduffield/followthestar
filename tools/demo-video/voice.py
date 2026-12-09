#!/usr/bin/env python3
"""Voice a video's Say lines in Matt's cloned voice (reusing the go-kart pipeline), checked by Whisper.
  python3 tools/demo-video/voice.py games|journey   -> ~/Movies/FollowTheStar-demo/<name>/NN.wav + lines.json"""
import json, os, sys, shutil, importlib.util
sys.path.insert(0, os.path.dirname(__file__))
from scripts import LINES
name = sys.argv[1]
spec = importlib.util.spec_from_file_location("vo", os.path.expanduser("~/Documents/_learn/go-kart/tools/demo-voiceover/voiceover.py"))
vo = importlib.util.module_from_spec(spec); spec.loader.exec_module(vo)
# the go-kart pipeline, but with this project's more animated delivery (tts.py instead of its clone_tts.py)
import tempfile
helper = tempfile.mkdtemp()
GK = os.path.expanduser("~/Documents/_learn/go-kart/tools/demo-voiceover")
for src, dst in ((os.path.join(os.path.dirname(os.path.abspath(__file__)), "tts.py"), "clone_tts.py"), (GK + "/check_clips.py", "check_clips.py"), (GK + "/vowels.py", "vowels.py")):
    os.symlink(src, os.path.join(helper, dst))
vo.HERE = helper
vo.VOICE = 'stock'  # Chatterbox's built-in voice (chosen over the clone)
out = os.path.expanduser(f"~/Movies/FollowTheStar-demo/{name}")
os.makedirs(out, exist_ok=True)
vo.voice(LINES[name], out)
json.dump({"lines": LINES[name], "dur": [vo.duration(os.path.join(out, f"{i:02d}.wav")) for i in range(len(LINES[name]))]},
          open(os.path.join(out, "lines.json"), "w"), indent=1)
print(open(os.path.join(out, "lines.json")).read())
