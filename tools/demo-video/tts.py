"""Chatterbox in Matt's cloned voice with the delivery settings chosen (more animated than the go-kart default of 0.5/0.5).
Runs in ~/chatterbox-venv.   tts.py ref.wav lines.json outdir [exaggeration] [cfg_weight]"""
import json, os, sys, warnings
os.environ.setdefault("HF_HUB_OFFLINE", "1"); warnings.filterwarnings("ignore")
import torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS
ref, lines, out = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
ex = float(sys.argv[4]) if len(sys.argv) > 4 else 0.8
cfg = float(sys.argv[5]) if len(sys.argv) > 5 else 0.4
dev = "mps" if torch.backends.mps.is_available() else "cpu"
try: model = ChatterboxTTS.from_pretrained(device=dev)
except Exception: model = ChatterboxTTS.from_pretrained(device="cpu")
import re
def pieces(text, limit=200):      # a very long line (a Bible verse) is voiced in pieces at its natural pauses: one go fails on the Mac's GPU
    if len(text) <= limit: return [text]
    parts = [x for x in re.split(r"(?<=[;:?.!])\s+", text) if x]
    out = []
    for x in parts:
        if len(x) > limit: out += [y for y in re.split(r"(?<=,)\s+", x) if y]
        else: out.append(x)
    merged = []
    for x in out:                  # join small neighbours back together up to the limit
        if merged and len(merged[-1]) + 1 + len(x) <= limit: merged[-1] += " " + x
        else: merged.append(x)
    return merged
for i, text in enumerate(lines):
    ws = []
    for part in pieces(text):
        ws.append(model.generate(part, **({} if ref == 'stock' else {'audio_prompt_path': ref}), exaggeration=ex, cfg_weight=cfg))
        if len(ws) > 0: ws.append(torch.zeros(1, int(0.18 * model.sr)))
    wav = torch.cat(ws[:-1], dim=-1) if len(ws) > 1 else ws[0]
    ta.save(os.path.join(out, f"{i:02d}.wav"), wav, model.sr)
    print(f"   {i:02d} {wav.shape[-1] / model.sr:4.1f}s {text}", flush=True)
