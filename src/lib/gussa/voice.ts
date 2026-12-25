import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";

// The customer's and the interviewers' voices. Supertonic 3 (an open voice model that speaks Hindi and English)
// runs inside our own function, so there is no paid voice service and no text leaves for a third party.
// scripts/gussa/fetch-voice.mjs puts the model in place at build time. If it isn't there, or anything fails,
// callers get null and the browser reads the line with the phone's own voice instead.

type Audio = { samples: Float32Array; sampleRate: number };
type Tts = { generateAsync: (o: { text: string; generationConfig: unknown; enableExternalBuffer?: boolean }) => Promise<Audio> };
type Sherpa = { OfflineTts: { createAsync: (c: unknown) => Promise<Tts> }; GenerationConfig: new (o: unknown) => unknown };

const DIR = path.join(process.cwd(), ".voice");
const FILES = {
  durationPredictor: "duration_predictor.int8.onnx",
  textEncoder: "text_encoder.int8.onnx",
  vectorEstimator: "vector_estimator.int8.onnx",
  vocoder: "vocoder.int8.onnx",
  ttsJson: "tts.json",
  unicodeIndexer: "unicode_indexer.bin",
  voiceStyle: "voice.bin",
};

let lib: Sherpa | null = null;
let loading: Promise<Tts | null> | null = null;

/** Loads the model once per server instance. Safe to call early to warm it up. */
export function warmVoice(): Promise<Tts | null> {
  loading ??= (async () => {
    try {
      if (!existsSync(path.join(DIR, FILES.vocoder))) return null;
      lib = (await import("sherpa-onnx-node")) as unknown as Sherpa;
      lib = ((lib as unknown as { default?: Sherpa }).default ?? lib) as Sherpa;
      const supertonic = Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, path.join(DIR, f)]));
      return await lib.OfflineTts.createAsync({ model: { supertonic, numThreads: 1, provider: "cpu", debug: false } });
    } catch (e) {
      console.error("Voice model failed to load:", (e as Error).message);
      return null;
    }
  })();
  return loading;
}

/** Low-pass and resample in one step (windowed sinc), so nothing above the new range folds back as hiss. */
function resample(x: Float32Array, from: number, to: number) {
  const step = from / to;
  const cut = Math.min(1, to / from) * 0.94;
  const half = Math.ceil(14 / cut);
  const out = new Float32Array(Math.floor(x.length / step));
  for (let i = 0; i < out.length; i++) {
    const c = i * step;
    const a = Math.max(0, Math.ceil(c - half)), b = Math.min(x.length - 1, Math.floor(c + half));
    let s = 0;
    for (let j = a; j <= b; j++) {
      const d = j - c, p = Math.PI * d * cut;
      s += x[j] * cut * (p === 0 ? 1 : Math.sin(p) / p) * (0.5 + 0.5 * Math.cos((Math.PI * d) / (half + 1)));
    }
    out[i] = s;
  }
  return out;
}

/** 8-bit mu-law, the telephone network's own format: half the size of 16-bit sound and trivial to decode. */
function muLaw(x: Float32Array) {
  const out = Buffer.allocUnsafe(x.length);
  for (let i = 0; i < x.length; i++) {
    const v = Math.max(-1, Math.min(1, x[i]));
    const m = Math.log1p(255 * Math.abs(v)) / Math.log(256);
    out[i] = Math.round(((v < 0 ? -m : m) + 1) * 127.5);
  }
  return out;
}

function level(x: Float32Array) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0.01 ? Math.min(6, 0.9 / peak) : 1;
  if (g !== 1) for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
}

/** The Hindi voice rushes and drops short words at the English speed. */
const HINDI = 0.89;

export type Spoken = { audio: string; rate: number; seconds: number };

/** Speaks one sentence. Returns null when the voice isn't available. */
export async function speakLine(text: string, o: { sid: number; speed: number; lang: "hi" | "en"; rate: 16000 | 24000 }): Promise<Spoken | null> {
  const tts = await warmVoice();
  const clean = text.replace(/\s+/g, " ").trim().slice(0, 320);
  if (!tts || !lib || !clean) return null;
  try {
    const cfg = new lib.GenerationConfig({ sid: o.sid, numSteps: 6, speed: o.lang === "hi" ? o.speed * HINDI : o.speed, silenceScale: 0.2, extra: { lang: o.lang } });
    const a = await tts.generateAsync({ text: clean, generationConfig: cfg, enableExternalBuffer: false });
    const x = level(resample(a.samples, a.sampleRate, o.rate));
    return { audio: muLaw(x).toString("base64"), rate: o.rate, seconds: x.length / o.rate };
  } catch (e) {
    console.error("Voice line failed:", (e as Error).message);
    return null;
  }
}
