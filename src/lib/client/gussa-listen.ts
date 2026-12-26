"use client";

// Listens for one reply and works out by itself when the visitor has finished talking, so it feels like a phone call.
// Uses the browser's own speech recognition: the sound never reaches our server.

type Result = { isFinal: boolean; 0: { transcript: string } };
type Rec = {
  continuous: boolean; interimResults: boolean; lang: string;
  onstart: (() => void) | null; onresult: ((e: { results: ArrayLike<Result> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type Ctor = new () => Rec;

const ctor = (): Ctor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

/** Apps such as Instagram and Facebook open links in a small browser of their own, which can't use the microphone. */
export function inAppBrowser() {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|LinkedInApp|Twitter|; wv\)/i.test(navigator.userAgent);
}
export const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
export const canListen = () => Boolean(ctor()) && !inAppBrowser();

/** Android sends the whole sentence again with each new word. Keep the longer version instead of adding them up. */
function join(parts: string[]) {
  let out = "";
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const a = out.toLowerCase(), b = p.toLowerCase();
    if (b.startsWith(a)) out = p;
    else if (!a.endsWith(b)) out = `${out} ${p}`.trim();
  }
  return out;
}

export type Trouble = "blocked" | "tap" | "broken";

const QUIET_MS = 1500; // silence after the last word that counts as "finished"
const MAX_MS = 45000;

export class TurnListener {
  private rec: Rec | null = null;
  private live = false;
  private done = "";
  private part = "";
  private lastWord = 0;
  private began = 0;
  private fails = 0;
  private started = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private lang: string, private on: { words: (text: string, closing: number) => void; finished: (text: string) => void; quiet: (seconds: number) => void; trouble: (t: Trouble) => void }) {}

  start() {
    const C = ctor();
    if (!C) { this.on.trouble("broken"); return; }
    this.live = true;
    this.began = Date.now();
    this.spawn(C);
    this.timer = setInterval(() => this.tick(), 120);
  }

  private tick() {
    if (!this.live) return;
    const text = this.text(), idle = Date.now() - (this.lastWord || this.began);
    if (!this.started && idle > 2500 && !text) { this.end(); this.on.trouble("tap"); return; }
    if (text) {
      this.on.words(text, Math.min(1, idle / QUIET_MS));
      if (idle > QUIET_MS || Date.now() - this.began > MAX_MS) this.finish();
    } else this.on.quiet(idle / 1000);
  }

  private spawn(C: Ctor) {
    if (!this.live) return;
    const r = new C();
    r.continuous = !isAndroid(); // Android ends by itself after each phrase whatever we ask, and repeats less this way
    r.interimResults = true;
    r.lang = this.lang;
    r.onstart = () => { this.started = true; };
    r.onresult = (e) => {
      const next = join(Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript));
      if (next && next !== this.part) { this.part = next; this.lastWord = Date.now(); this.on.words(this.text(), 0); }
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { const first = !this.started; this.end(); this.on.trouble(first ? "blocked" : "tap"); return; }
      this.fails += 2;
    };
    const born = Date.now();
    r.onend = () => {
      if (this.rec === r) this.rec = null;
      if (this.part) { this.done = join([this.done, this.part]); this.part = ""; }
      if (!this.live) return;
      if (Date.now() - born < 700) this.fails += 1;
      if (this.fails > 5) { const t = this.text(); this.end(); if (t) this.on.finished(t); else this.on.trouble("broken"); return; }
      setTimeout(() => this.spawn(C), 90);
    };
    this.rec = r;
    try { r.start(); } catch { this.fails += 1; this.rec = null; setTimeout(() => this.spawn(C), 300); }
  }

  text() { return join([this.done, this.part]); }

  /** Restarts the silence clock, for example after the customer has asked "hello?". */
  touch() { this.began = Date.now(); }

  /** Sends what has been heard so far. */
  finish() {
    if (!this.live) return;
    const t = this.text();
    this.end();
    this.on.finished(t);
  }

  /** Stops without sending anything. */
  end() {
    this.live = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const r = this.rec;
    this.rec = null;
    if (r) { r.onresult = null; r.onerror = null; r.onend = null; try { r.abort(); } catch { /* already over */ } }
  }
}
