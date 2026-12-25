// The temper, drawn. One pen line: a furious knot at 100, a loose spring as the customer listens, a calm line at 0.
// Pure maths, shared by the live canvas and the server-made share pictures.

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Smooth 1D noise, 0 to 1. */
function noise(x: number, seed: number) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash(i + seed * 17.3) * (1 - u) + hash(i + 1 + seed * 17.3) * u;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type ScribbleOpts = {
  /** 0 calm to 1 boiling. */
  heat: number;
  seed: number;
  w: number;
  h: number;
  /** Voice loudness, 0 to 1. */
  amp?: number;
  /** Seconds, for the wave to drift. */
  time?: number;
  /** Changes a few times a second so the line looks redrawn by hand. */
  boil?: number;
  n?: number;
  /** Smaller leaves room to swell when the voice is loud. */
  size?: number;
};

/** Points of the line as [x0, y0, x1, y1, …] inside a w by h box. */
export function scribble({ heat, seed, w, h, amp = 0, time = 0, boil = 0, n = 620, size = 1 }: ScribbleOpts): Float32Array {
  const out = new Float32Array(n * 2);
  const hot = Math.max(0, Math.min(1, heat));
  const loops = 4 + 17 * hot;
  const spread = smooth(0.92, 0.18, hot); // 0 = one knot, 1 = laid out along the page
  const coil = Math.pow(hot, 1.05) * (1 - 0.25 * spread);
  const R = Math.min(w * 0.4, h * 0.43) * (0.86 + 0.14 * hot) * (1 + amp * (0.1 + 0.16 * hot)) * size;
  const shake = hot * hot * R * 0.05 * (0.5 + amp);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = 2 * Math.PI * loops * t + noise(t * 9, seed) * 5 + seed;
    const spike = (noise(t * loops * 5.2, seed + 3) - 0.5) * 0.85 * hot;
    const r = R * (0.32 + 0.68 * noise(t * loops * 0.8, seed + 1) + spike) * coil;
    const lean = 0.72 + 0.28 * noise(t * 4, seed + 5);
    const ends = Math.sin(Math.PI * Math.min(1, Math.min(t, 1 - t) * 9) * 0.5); // the pen lands and lifts on the baseline
    const lineX = (t - 0.5) * w * 0.94;
    const wave = Math.sin(t * Math.PI * 2 * (1.5 + hot * 1.5) + time * 1.5 + seed) * h * (0.06 + 0.12 * amp) * (1 - hot * 0.6) * ends;
    const cx = (noise(t * 3, seed + 7) - 0.5) * R * 0.5, cy = (noise(t * 3, seed + 9) - 0.5) * R * 0.4;
    const jx = (noise(t * 60 + boil * 31, seed + 11) - 0.5) * shake * 2, jy = (noise(t * 60 + boil * 37, seed + 13) - 0.5) * shake * 2;
    const k = spread * (1 - ends);
    out[i * 2] = w / 2 + (cx + r * Math.cos(a)) * (1 - spread) + (lineX + r * Math.cos(a) * 0.62 * (1 - k)) * spread + jx;
    out[i * 2 + 1] = h / 2 + ((cy + r * Math.sin(a) * lean) * (1 - spread) + (r * Math.sin(a) * lean * (1 - k) + wave) * spread) + jy;
  }
  return out;
}

const PEN = [209, 53, 43], INK = [20, 33, 61], PROOF = [13, 122, 82];
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** Red pen while angry, ink in the middle, proof green when calm. */
export function heatColor(heat: number) {
  const c = heat >= 0.5 ? mix(INK, PEN, smooth(0.5, 0.78, heat)) : mix(PROOF, INK, smooth(0.16, 0.5, heat));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** The same line as an SVG path, for pictures made on the server. */
export function scribblePath(o: ScribbleOpts) {
  const p = scribble({ n: 420, ...o });
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(p[0])} ${f(p[1])}`;
  for (let i = 1; i < p.length / 2 - 1; i++) d += `Q${f(p[i * 2])} ${f(p[i * 2 + 1])} ${f((p[i * 2] + p[i * 2 + 2]) / 2)} ${f((p[i * 2 + 1] + p[i * 2 + 3]) / 2)}`;
  return d;
}
