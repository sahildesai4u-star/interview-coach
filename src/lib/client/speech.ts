"use client";

/* Live speech-to-text using the browser's built-in recogniser (Chrome, Edge, Android, Safari on iPhone/Mac). */

type Result = { isFinal: boolean; 0: { transcript: string } };
type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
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

const FATAL_ERRORS = ["not-allowed", "service-not-allowed", "language-not-supported"];
const MAX_QUICK_FAILS = 6; // give up (and let the app fall back) after this many sessions that die straight away
const STOP_WAIT_MS = 1500; // how long stop() waits for the browser to deliver the last words

export class LiveTranscriber {
  private rec: Rec | null = null;
  private active = false;
  private fatal = false;
  private committed = ""; // text from recogniser sessions that have ended
  private session = ""; // text of the session that is running now (final + interim)
  private quickFails = 0;
  private startedAt = 0;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private onEnded: (() => void) | null = null;
  /** The last real error the browser reported ("network", "audio-capture", "not-allowed", ...). */
  public lastError = "";
  /** True when the recogniser stopped working for good and the app should fall back. */
  public gaveUp = false;

  constructor(private lang: string, private onUpdate: (text: string) => void) {}

  start() {
    const Ctor = getCtor();
    if (!Ctor) return false;
    this.committed = "";
    this.session = "";
    this.lastError = "";
    this.quickFails = 0;
    this.fatal = false;
    this.gaveUp = false;
    this.active = true;
    this.spawn(Ctor);
    return true;
  }

  private spawn(Ctor: new () => Rec) {
    if (!this.active || this.fatal) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = this.lang;
    this.startedAt = Date.now();

    // Rebuild the whole session text on every event instead of appending slices: Chrome on Android sometimes
    // repeats results or resets resultIndex, which made the old append logic duplicate or lose words.
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += (text ? " " : "") + e.results[i][0].transcript.trim();
      this.session = text.trim();
      if (this.session) this.quickFails = 0;
      this.onUpdate(this.text());
    };

    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      this.lastError = e.error;
      if (FATAL_ERRORS.includes(e.error)) this.fatal = true;
    };

    // Browsers end recognition after silence, on a network blip, or when audio focus changes. Keep it alive while answering.
    rec.onend = () => {
      if (this.rec === rec) this.rec = null;
      this.commitSession();
      this.onEnded?.();
      if (!this.active || this.fatal) return;
      const lived = Date.now() - this.startedAt;
      if (lived < 1500) this.quickFails += 1;
      if (this.quickFails >= MAX_QUICK_FAILS) {
        this.gaveUp = true;
        return;
      }
      // Start again straight away; back off a little if the last session died immediately.
      const delay = lived < 1500 ? Math.min(1000, 250 * 2 ** Math.min(this.quickFails, 2)) : 120;
      this.restartTimer = setTimeout(() => {
        this.restartTimer = null;
        this.spawn(Ctor);
      }, delay);
    };

    this.rec = rec;
    try {
      rec.start();
    } catch {
      // "already started" or the mic is briefly busy: count it and try again shortly.
      this.rec = null;
      this.quickFails += 1;
      if (this.quickFails >= MAX_QUICK_FAILS) {
        this.gaveUp = true;
        return;
      }
      this.restartTimer = setTimeout(() => {
        this.restartTimer = null;
        this.spawn(Ctor);
      }, 400);
    }
  }

  private commitSession() {
    if (this.session) {
      this.committed += (this.committed ? " " : "") + this.session;
      this.session = "";
      this.onUpdate(this.text());
    }
  }

  /** Stops listening and waits for the browser to hand over the last words, so the end of an answer is not cut off. */
  async stop(): Promise<string> {
    this.active = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    const rec = this.rec;
    if (rec) {
      await new Promise<void>((resolve) => {
        const t = setTimeout(() => {
          this.onEnded = null;
          resolve();
        }, STOP_WAIT_MS);
        this.onEnded = () => {
          clearTimeout(t);
          this.onEnded = null;
          resolve();
        };
        try {
          rec.stop();
        } catch {
          clearTimeout(t);
          this.onEnded = null;
          resolve();
        }
      });
      try {
        rec.abort();
      } catch {
        /* already ended */
      }
    }
    this.commitSession();
    this.rec = null;
    return this.text();
  }

  text() {
    return [this.committed, this.session].filter(Boolean).join(" ").trim();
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
