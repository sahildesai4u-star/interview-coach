"use client";

import type { Span } from "@/lib/gussa/clips";

// Everything the visitor hears in the Gussa Test: the customer down a phone line, then the interviewers through a door.
// Nothing makes a sound until unlock(), which runs inside the visitor's own tap.

type Voice = { female: boolean; hindi: boolean };
export type Where = "phone" | "meera" | "arvind";

export class GussaAudio {
  private ctx: AudioContext | null = null;
  private meter: AnalyserNode | null = null;
  private buf: Float32Array<ArrayBuffer> | null = null;
  private phoneIn: GainNode | null = null;
  private drive: WaveShaperNode | null = null;
  private door: BiquadFilterNode | null = null;
  private seats: Partial<Record<Where, AudioNode>> = {};
  private hiss: AudioBufferSourceNode | null = null;
  private now: { stop: () => void } | null = null;
  private files = new Map<string, Promise<AudioBuffer | null>>();
  /** Loudness while the phone's own voice speaks, which we can't measure. */
  private pretend = 0;
  muted = false;

  /** Must be called from a tap. */
  unlock() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      this.ctx = ctx;
      void ctx.resume();
      const out = ctx.createDynamicsCompressor();
      out.threshold.value = -16;
      out.connect(ctx.destination);
      const meter = ctx.createAnalyser();
      meter.fftSize = 512;
      meter.connect(out);
      this.meter = meter;
      this.buf = new Float32Array(meter.fftSize);

      // The phone line: no bass, no sparkle, and a little breakup when he shouts.
      const phone = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), drive = ctx.createWaveShaper(), body = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 280; lp.type = "lowpass"; lp.frequency.value = 3700;
      body.type = "peaking"; body.frequency.value = 1500; body.gain.value = 4; body.Q.value = 0.8;
      phone.connect(hp).connect(drive).connect(body).connect(lp).connect(meter);
      this.phoneIn = phone; this.drive = drive; this.seats.phone = phone;

      // The next room: two chairs, a short echo, and a door that starts nearly shut.
      const door = ctx.createBiquadFilter(), dry = ctx.createGain(), wet = ctx.createGain(), echo = ctx.createConvolver();
      door.type = "lowpass"; door.frequency.value = 16000;
      dry.gain.value = 0.95; wet.gain.value = 0.28;
      const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.32), ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * 0.5; }
      echo.buffer = ir;
      door.connect(dry).connect(meter); door.connect(echo).connect(wet).connect(meter);
      this.door = door;
      for (const [who, pan] of [["meera", -0.32], ["arvind", 0.32]] as const) {
        const seat = ctx.createGain();
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; seat.connect(p).connect(door); } else seat.connect(door);
        this.seats[who] = seat;
      }
    } catch { this.ctx = null; }
    this.session("playback");
    // iPhones only allow their own voice later if it was first used inside a tap.
    try { if ("speechSynthesis" in window) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis.speak(u); } } catch { /* no device voice */ }
  }

  /** iPhone: play even with the ringer switched off, and hand the microphone over cleanly. */
  session(type: "playback" | "play-and-record") {
    try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = type; } catch { /* not supported */ }
  }

  file(url: string) {
    let f = this.files.get(url);
    if (!f) {
      f = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("missing")))).then((b) => new Promise<AudioBuffer | null>((res) => (this.ctx ? this.ctx.decodeAudioData(b, res, () => res(null)) : res(null)))).catch(() => { this.files.delete(url); return null; });
      this.files.set(url, f);
    }
    return f;
  }

  /** Sound sent by the server as 8-bit mu-law. */
  decode(b64: string, rate: number): AudioBuffer | null {
    if (!this.ctx) return null;
    try {
      const s = atob(b64), b = this.ctx.createBuffer(1, s.length, rate), d = b.getChannelData(0);
      for (let i = 0; i < s.length; i++) { const v = s.charCodeAt(i) / 127.5 - 1; d[i] = Math.sign(v) * ((Math.pow(256, Math.abs(v)) - 1) / 255); }
      return b;
    } catch { return null; }
  }

  /** Plays a sound and resolves when it has finished or been stopped. */
  play(b: AudioBuffer, where: Where, o: { span?: Span; heat?: number } = {}): Promise<void> {
    const ctx = this.ctx, seat = this.seats[where];
    if (!ctx || !seat || this.muted) return new Promise((r) => { const t = setTimeout(r, (o.span ? o.span[1] - o.span[0] : b.duration) * 1000); this.now = { stop: () => { clearTimeout(t); r(); } }; });
    if (where === "phone" && this.drive) {
      const k = 1 + (o.heat ?? 0) * 3.2, n = 257, curve = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(x * k) / Math.tanh(k); }
      this.drive.curve = curve;
    }
    void ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(seat);
    return new Promise((resolve) => {
      let over = false;
      const len = o.span ? o.span[1] - o.span[0] : b.duration;
      const end = () => { if (over) return; over = true; clearTimeout(guard); try { src.disconnect(); } catch { /* gone */ } resolve(); };
      const guard = setTimeout(end, len * 1000 + 900); // some phones never report the end
      src.onended = end;
      this.now = { stop: () => { try { src.stop(); } catch { /* not started */ } end(); } };
      if (o.span) src.start(0, o.span[0], len); else src.start();
    });
  }

  /** Reads a line with the phone's own voice, when the recorded or server voice isn't there. Falls back to silent reading time. */
  device(text: string, v: Voice, calm = 1): Promise<void> {
    const reading = Math.min(9000, 900 + text.length * 62);
    return new Promise((resolve) => {
      let over = false;
      const end = () => { if (over) return; over = true; clearTimeout(guard); this.pretend = 0; resolve(); };
      let guard = setTimeout(end, reading);
      this.now = { stop: () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } end(); } };
      if (this.muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const all = window.speechSynthesis.getVoices();
      const want = v.hindi ? /^hi/i : /^en[-_]IN/i;
      const mine = all.filter((x) => want.test(x.lang));
      const pool = mine.length ? mine : v.hindi ? [] : all.filter((x) => /^en/i.test(x.lang));
      if (v.hindi && !pool.length && all.length) return; // an English voice reading Hindi is worse than none
      const sex = v.female ? /veena|heera|neerja|lekha|kalpana|swara|aditi|isha|female/i : /rishi|ravi|prabhat|hemant|madhur|(^|[^e])male/i;
      const voice = pool.find((x) => sex.test(x.name)) || pool[0];
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice?.lang || (v.hindi ? "hi-IN" : "en-IN");
      u.rate = 1 + 0.16 * (1 - calm);
      u.pitch = v.female ? 1.12 : 0.86;
      u.onstart = () => { this.pretend = 0.5; clearTimeout(guard); guard = setTimeout(end, reading * 2.2 + 2500); };
      u.onend = end;
      // No voice, or it broke off: keep the words up for as long as they take to read.
      const from = Date.now();
      u.onerror = () => { this.pretend = 0; clearTimeout(guard); guard = setTimeout(end, Math.max(0, reading - (Date.now() - from))); };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    });
  }

  stop() { this.now?.stop(); this.now = null; }

  /** Loudness right now, 0 to 1. */
  level() {
    if (this.pretend) return 0.25 + 0.4 * Math.abs(Math.sin(performance.now() / 90) * Math.sin(performance.now() / 330));
    if (!this.meter || !this.buf) return 0;
    this.meter.getFloatTimeDomainData(this.buf);
    let s = 0;
    for (const v of this.buf) s += v * v;
    return Math.min(1, Math.sqrt(s / this.buf.length) * 4.2);
  }

  /** Faint line noise under a live call. */
  line(on: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.phoneIn) return;
    if (!on) { try { this.hiss?.stop(); } catch { /* already */ } this.hiss = null; return; }
    if (this.hiss || this.muted) return;
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.0045;
    const s = ctx.createBufferSource();
    s.buffer = b; s.loop = true;
    const g = ctx.createGain(); g.gain.value = 1;
    s.connect(g).connect(ctx.destination);
    s.start();
    this.hiss = s;
  }

  /** Short sounds made on the spot: the pick-up click, the end-of-call tone, the stamp. */
  blip(kind: "pick" | "end" | "stamp") {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const tone = (f: number, at: number, len: number, vol: number, type: OscillatorType = "sine") => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t + at);
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
      o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + len + 0.02);
    };
    if (kind === "pick") { tone(190, 0, 0.07, 0.25, "triangle"); tone(420, 0.05, 0.05, 0.1, "triangle"); }
    if (kind === "end") for (let i = 0; i < 3; i++) tone(425, i * 0.34, 0.2, 0.09);
    if (kind === "stamp") { tone(95, 0, 0.16, 0.5, "triangle"); tone(60, 0.01, 0.2, 0.4); }
  }

  /** 0 = heard through a door that is nearly shut, 1 = right by the gap. */
  lean(open: number, seconds = 1.4) {
    if (!this.ctx || !this.door) return;
    const f = this.door.frequency, t = this.ctx.currentTime;
    f.cancelScheduledValues(t);
    f.setValueAtTime(Math.max(200, f.value), t);
    f.exponentialRampToValueAtTime(520 + 15000 * Math.pow(open, 2), t + seconds);
  }

  close() {
    this.stop();
    this.line(false);
    try { window.speechSynthesis?.cancel(); } catch { /* none */ }
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.files.clear();
  }
}
