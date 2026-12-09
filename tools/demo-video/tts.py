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
for i, text in enumerate(lines):
    wav = model.generate(text, **({} if ref == 'stock' else {'audio_prompt_path': ref}), exaggeration=ex, cfg_weight=cfg)
    ta.save(os.path.join(out, f"{i:02d}.wav"), wav, model.sr)
    print(f"   {i:02d} {wav.shape[-1] / model.sr:4.1f}s {text}", flush=True)
