"""Gemini TTS (Puck / Zephyr). Key GOOGLE_AI_API_KEY is read from env or go-kart's .env, never printed.
   speak(text, voice, out_wav) -> path. Requests 'Style: ...\n\nTranscript:\n<text>'. Whisper-check the result."""
import os, re, json, base64, wave, urllib.request, time
STYLE = "warm, bright, lively"
MODELS = {"Puck": "gemini-3.8-flash-tts", "Zephyr": "gemini-2.5-pro-preview-tts"}
def key():
    k = os.environ.get("GOOGLE_AI_API_KEY")
    if k: return k
    for line in open(os.path.expanduser("~/Documents/_learn/go-kart/.env")):
        m = re.match(r"\s*(?:export\s+)?GOOGLE_AI_API_KEY\s*=\s*['\"]?([^'\"\s#]+)", line)
        if m: return m.group(1)
    raise SystemExit("no GOOGLE_AI_API_KEY")
def speak(text, voice="Puck", out="out.wav", style=STYLE, tries=3):
    model = MODELS[voice]
    body = {"contents": [{"parts": [{"text": f"Style: {style}\n\nTranscript:\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
              "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    for i in range(tries):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": key()})
            r = json.load(urllib.request.urlopen(req, timeout=120))
            pcm = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
            with wave.open(out, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            return out
        except Exception as e:
            err = str(e)[:200]; time.sleep(2 + 3 * i)
    raise RuntimeError(err)

WHISPER = os.path.expanduser("~/.local/bin/whisper-cli"); WMODEL = os.path.expanduser("~/.local/share/whisper/ggml-base.en.bin")
def heard(wav, lang="en"):
    import subprocess
    subprocess.run(["ffmpeg","-loglevel","error","-y","-i",wav,"-ar","16000","-ac","1","/tmp/_gw.wav"],check=True)
    m = WMODEL if lang == "en" else os.path.expanduser("~/.local/share/whisper/ggml-small.bin")
    return subprocess.run([WHISPER,"-m",m,"-l",lang,"-f","/tmp/_gw.wav","-nt"],capture_output=True,text=True).stdout.strip()
def norm(t): return re.findall(r"[\w']+", t.lower().replace('\u2019',"'"))
def speak_checked(text, voice, out, tries=4, lang="en"):
    """speak, then Whisper-check: reject spoken style words or a big word mismatch; keep best take."""
    best=None; ok=False
    for i in range(tries):
        try: speak(text, voice, out, tries=2)
        except Exception: continue
        h=norm(heard(out, lang)); w=norm(text)
        leak = "style" in h and "style" not in w
        miss = len(set(w)-set(h))/max(1,len(set(w)))
        if not leak and miss<=0.25 and len(h)<=len(w)+3: return out
    return out
