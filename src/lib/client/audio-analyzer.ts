"use client";

/* Measures how an answer was spoken, entirely on the device: pace, pauses, fillers, loudness and pitch variation. */

const FILLERS = [
  "um", "umm", "uh", "uhh", "er", "erm", "hmm", "like", "basically", "actually", "literally",
  "you know", "i mean", "kind of", "sort of", "so yeah", "matlab", "na", "achha", "toh",
];

export function countFillers(text: string) {
  const t = ` ${text.toLowerCase().replace(/[^a-z\s']/g, " ").replace(/\s+/g, " ")} `;
  let n = 0;
  for (const f of FILLERS) {
    const re = new RegExp(`\\s${f.replace(/\s/g, "\\s")}(?=\\s)`, "g");
    n += (t.match(re) || []).length;
  }
  return n;
}

function median(a: number[]) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

function std(a: number[]) {
  if (a.length < 2) return 0;
  const m = a.reduce((x, y) => x + y, 0) / a.length;
  return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length);
}

/** Simple autocorrelation pitch estimate (Hz), or 0 when unvoiced. */
function pitch(buf: Float32Array, sampleRate: number) {
  const size = buf.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / size) < 0.01) return 0;
  const minLag = Math.floor(sampleRate / 400);
  const maxLag = Math.floor(sampleRate / 70);
  let best = 0;
  let bestLag = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0;
    for (let i = 0; i < size - lag; i++) c += buf[i] * buf[i + lag];
    if (c > best) {
      best = c;
      bestLag = lag;
    }
  }
  return bestLag ? sampleRate / bestLag : 0;
}

export class AudioAnalyzer {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private buf = new Float32Array(2048);
  private t0 = 0;
  private rmsLog: number[] = [];
  private speechRms: number[] = [];
  private pitches: number[] = [];
  private noiseFloor = 0.008;
  private firstSpeechAt = -1;
  private lastSpeechAt = -1;
  private pauses: number[] = [];
  private silenceStart = -1;
  private speakingMs = 0;
  public level = 0;

  async start(stream: MediaStream) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    if (this.ctx.state === "suspended") await this.ctx.resume();
    const src = this.ctx.createMediaStreamSource(stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    src.connect(this.analyser);
    this.t0 = performance.now();
    const STEP = 50;
    this.timer = setInterval(() => this.tick(STEP), STEP);
  }

  private tick(step: number) {
    if (!this.analyser || !this.ctx) return;
    this.analyser.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    const rms = Math.sqrt(sum / this.buf.length);
    this.level = Math.min(1, rms * 12);
    const now = performance.now() - this.t0;
    this.rmsLog.push(rms);

    // First second calibrates background noise.
    if (now < 1000) {
      this.noiseFloor = Math.max(0.006, median(this.rmsLog) * 1.8);
      return;
    }
    const speaking = rms > Math.max(this.noiseFloor * 2.2, 0.012);
    if (speaking) {
      if (this.firstSpeechAt < 0) this.firstSpeechAt = now;
      if (this.silenceStart >= 0 && this.lastSpeechAt >= 0) {
        const gap = now - this.silenceStart;
        if (gap > 2500) this.pauses.push(gap);
      }
      this.silenceStart = -1;
      this.lastSpeechAt = now;
      this.speakingMs += step;
      this.speechRms.push(rms);
      if (this.rmsLog.length % 2 === 0) {
        const p = pitch(this.buf, this.ctx.sampleRate);
        if (p > 70 && p < 400) this.pitches.push(p);
      }
    } else if (this.silenceStart < 0) {
      this.silenceStart = now;
    }
  }

  stop(transcript: string) {
    if (this.timer) clearInterval(this.timer);
    this.ctx?.close().catch(() => {});
    const totalMs = performance.now() - this.t0;
    const words = transcript.split(/\s+/).filter(Boolean).length;
    const answerMs = Math.max(1000, (this.lastSpeechAt > 0 ? this.lastSpeechAt : totalMs) - Math.max(0, this.firstSpeechAt));
    const minutes = answerMs / 60000;
    const fillers = countFillers(transcript);
    const medPitch = median(this.pitches);
    const semis = this.pitches.map((p) => 12 * Math.log2(p / (medPitch || 1)));
    const meanRms = this.speechRms.reduce((a, b) => a + b, 0) / (this.speechRms.length || 1);

    const r = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
    return {
      duration_s: r(totalMs / 1000),
      start_delay_s: this.firstSpeechAt >= 0 ? r(this.firstSpeechAt / 1000) : r(totalMs / 1000),
      words,
      wpm: words ? Math.round(words / minutes) : 0,
      filler_count: fillers,
      fillers_per_min: r(fillers / Math.max(minutes, 0.2)),
      long_pauses: this.pauses.length,
      longest_pause_s: r(Math.max(0, ...this.pauses) / 1000),
      speech_ratio: r(Math.min(1, this.speakingMs / answerMs), 2),
      volume_variation: r(Math.min(1, std(this.speechRms) / (meanRms || 1)), 2),
      pitch_variation_st: r(std(semis)),
    };
  }
}
