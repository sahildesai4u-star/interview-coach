"use client";

/* Live speech-to-text using the browser's built-in recogniser (Chrome, Edge, Android, Safari on iPhone/Mac). */

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function getCtor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function speechSupported() {
  return Boolean(getCtor());
}

export class LiveTranscriber {
  private rec: Rec | null = null;
  private active = false;
  private finalText = "";
  private interim = "";
  public lastError = "";

  constructor(private lang: string, private onUpdate: (text: string) => void) {}

  start() {
    const Ctor = getCtor();
    if (!Ctor) return false;
    this.finalText = "";
    this.interim = "";
    this.active = true;
    this.spawn(Ctor);
    return true;
  }

  private spawn(Ctor: new () => Rec) {
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = this.lang;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) this.finalText += (this.finalText ? " " : "") + r[0].transcript.trim();
        else interim += r[0].transcript;
      }
      this.interim = interim.trim();
      this.onUpdate(this.text());
    };
    rec.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") this.lastError = e.error;
    };
    // Browsers stop recognition after silence; restart while the answer is still running.
    rec.onend = () => {
      if (this.interim) {
        this.finalText += (this.finalText ? " " : "") + this.interim;
        this.interim = "";
      }
      if (this.active && this.lastError !== "not-allowed") {
        try {
          this.spawn(Ctor);
        } catch {
          /* ignore */
        }
      }
    };
    this.rec = rec;
    try {
      rec.start();
    } catch {
      /* already started */
    }
  }

  stop() {
    this.active = false;
    try {
      this.rec?.stop();
    } catch {
      /* ignore */
    }
    if (this.interim) {
      this.finalText += (this.finalText ? " " : "") + this.interim;
      this.interim = "";
    }
    return this.text();
  }

  text() {
    return [this.finalText, this.interim].filter(Boolean).join(" ").trim();
  }
}

/** Reads a question aloud with an Indian-English voice when available. */
export function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang === "en-IN") ||
    voices.find((v) => v.lang?.startsWith("en-GB")) ||
    voices.find((v) => v.lang?.startsWith("en"));
  if (voice) u.voice = voice;
  u.rate = 0.97;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
