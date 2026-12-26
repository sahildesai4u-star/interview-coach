"""Records the lines that are the same in every Gussa Test call: each customer's opening rant, the small sounds they make
while they think, and the first words the two interviewers say once the door closes. Everything else is spoken live.

  python3 scripts/gussa/make_clips.py            (needs: pip install sherpa-onnx numpy, ffmpeg, and .voice/ from fetch-voice.mjs)

Writes public/gussa/<name>.mp3 (one file per customer and language) and src/lib/gussa/clips.ts with where each line starts.
Keep the `show` text here the same as CALLERS[..].opening in src/lib/gussa/shared.ts.
"""
import json, os, subprocess, sys
import numpy as np, sherpa_onnx

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
V = os.path.join(ROOT, ".voice") + "/"

CALLS = {
  "verma": (5, 1.2, {
    "hi": ["हेलो? फाइनली! पंद्रह मिनट से होल्ड पर हूँ।", "ये मेरी तीसरी कॉल है! नौ दिन पहले ऑर्डर कैंसल हुआ, और मेरे आठ सौ चालीस रुपये अभी तक वापस नहीं आए।", "हर बार कोई नई कहानी सुना देते हो! चल क्या रहा है?"],
    "en": ["Hello? Finally! Fifteen minutes I've been holding.", "This is my third call! You cancelled my order nine days ago, and my eight hundred and forty rupees are still not back.", "Every time, someone tells me a new story! What is going on?"]}),
  "sneha": (1, 1.15, {
    "hi": ["हाय, सुनिए। मैंने अपने भाई के बर्थडे के लिए ब्लैक ऑफिस बैग ऑर्डर किया था, और आप लोगों ने ब्राउन वॉलेट भेज दिया!", "वॉलेट! पार्टी इसी सैटरडे को है।", "अब मैं उसको क्या दूँ?"],
    "en": ["Hi, listen. I ordered a black office bag for my brother's birthday, and you people have sent me a brown wallet!", "A wallet! The party is this Saturday.", "What am I supposed to give him now?"]}),
  "imran": (8, 1.17, {
    "hi": ["हेलो, सुबह से मेरा इंटरनेट बंद पड़ा है, और चार बजे क्लाइंट के साथ कॉल है।", "राउटर तीन बार रीस्टार्ट कर चुका हूँ। तीन बार!", "प्लीज़, फिर से रीस्टार्ट करने को मत बोलिएगा।"],
    "en": ["Hello, my internet has been dead since morning, and I have a client call at four o'clock.", "I already restarted that router three times. Three times!", "Please don't tell me to restart it again."]}),
}
HELLO = {"hi": "हेलो? कोई सुन रहा है?", "en": "Hello? Hello, is anyone there?"}
THINK = {"hi": ["हम्म।", "अच्छा?", "और?"], "en": ["Hmm.", "Right.", "And?"]}
PANEL = {
  "hi": [[(0, "चलो, दरवाज़ा बंद है। तो, क्या लगा आपको?"), (6, "हम्म। एक मिनट, मैं अभी लिख ही रहा था।")],
         [(0, "क्या कॉल थी! मेरे तो कान अभी भी बज रहे हैं।"), (6, "हाँ, कस्टमर ने कोई कसर नहीं छोड़ी। रुकिए, नोट्स देखता हूँ।")]],
  "en": [[(0, "Okay, the door is shut. So, what did you think?"), (6, "Hmm. Give me a second, I was still writing.")],
         [(0, "What a call! My ears are still ringing."), (6, "Yes, that customer did not hold back. Wait, let me look at my notes.")]],
}

def model():
    m = sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=V+"duration_predictor.int8.onnx", text_encoder=V+"text_encoder.int8.onnx", vector_estimator=V+"vector_estimator.int8.onnx",
        vocoder=V+"vocoder.int8.onnx", tts_json=V+"tts.json", unicode_indexer=V+"unicode_indexer.bin", voice_style=V+"voice.bin")
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=m, num_threads=4, provider="cpu")))

HINDI = 0.89  # the Hindi voice rushes and drops short words at the English speed

def say(tts, text, sid, speed, lang):
    speed *= HINDI if lang == "hi" else 1
    g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.num_steps = 16; g.speed = speed; g.extra["lang"] = lang
    a = tts.generate(text, g); x = np.array(a.samples, dtype=np.float32)
    loud = np.where(np.abs(x) > 0.012)[0]
    x = x[max(0, loud[0]-int(.03*a.sample_rate)):loud[-1]+int(.09*a.sample_rate)] if len(loud) else x
    return x * (0.89 / max(0.05, np.abs(x).max())), a.sample_rate

def main():
    tts = model(); out = os.path.join(ROOT, "public", "gussa"); os.makedirs(out, exist_ok=True); clips = {}
    def write(name, parts, rate, kbps):
        t, buf, marks = 0.15, [np.zeros(int(.15*44100), np.float32)], []
        for x, sr in parts:
            marks.append([round(t, 3), round(t+len(x)/sr, 3)]); gap = np.zeros(int(.25*sr), np.float32); buf += [x, gap]; t += len(x)/sr + .25
        raw = np.concatenate(buf)
        p = subprocess.run(["ffmpeg","-y","-loglevel","error","-f","f32le","-ar","44100","-ac","1","-i","-","-ar",str(rate),"-b:a",f"{kbps}k",os.path.join(out, name+".mp3")], input=raw.tobytes())
        if p.returncode: sys.exit("ffmpeg failed")
        return marks
    for who, (sid, speed, langs) in CALLS.items():
        for lang, lines in langs.items():
            parts = [say(tts, t, sid, speed, lang) for t in lines] + [say(tts, HELLO[lang], sid, 1.1, lang)] + [say(tts, t, sid, 1.0, lang) for t in THINK[lang]]
            m = write(f"{who}-{lang}", parts, 22050, 40); n = len(lines)
            clips[f"{who}-{lang}"] = {"opening": m[:n], "hello": m[n], "think": m[n+1:]}
    for lang, variants in PANEL.items():
        flat = [say(tts, t, sid, 1.08, lang) for v in variants for sid, t in v]
        m = write(f"panel-{lang}", flat, 24000, 48)
        clips[f"panel-{lang}"] = {"intro": [m[i*2:i*2+2] for i in range(len(variants))]}
    calls = {k: v for k, v in clips.items() if not k.startswith("panel")}; panel = {k: v for k, v in clips.items() if k.startswith("panel")}
    with open(os.path.join(ROOT, "src/lib/gussa/clips.ts"), "w") as f:
        f.write("// Made by scripts/gussa/make_clips.py: where each recorded line starts and ends in its file, in seconds.\n"
                "export type Span = [number, number];\n"
                f"export const CALL_CLIPS: Record<string, {{ opening: Span[]; hello: Span; think: Span[] }}> = {json.dumps(calls)};\n"
                f"export const PANEL_CLIPS: Record<string, {{ intro: [Span, Span][] }}> = {json.dumps(panel)};\n")
    print(json.dumps(clips, indent=0)[:1500])

if __name__ == "__main__":
    main()
