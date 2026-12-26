/** Small helpers that every drawing shares. A drawing is a plain function from numbers to SVG text: no owner's word and nothing written by AI ever goes into one. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const f = (n: number) => Math.round(n * 10) / 10;
export type Pt = [number, number];
/** A steady stream of numbers from one seed, so the server and the phone draw the same picture. */
export const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const many = (n: number, g: (i: number) => string) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => g(i)).join("");
export const spline = (P: Pt[], k = 1) => {
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c; d += `C${f(b[0] + ((c[0] - a[0]) * k) / 6)} ${f(b[1] + ((c[1] - a[1]) * k) / 6)} ${f(c[0] - ((e[0] - b[0]) * k) / 6)} ${f(c[1] - ((e[1] - b[1]) * k) / 6)} ${f(c[0])} ${f(c[1])}`; }
  return d;
};
export const at = (x: number, y: number, s: number, inner: string, r = 0, cls = "") => `<g transform="translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ""}${s !== 1 ? ` scale(${Math.round(s * 1000) / 1000})` : ""}"${cls ? ` class="${cls}"` : ""}>${inner}</g>`;
export const line = (d: string, c: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
export const shape = (d: string, c: string, more = "") => `<path d="${d}" fill="${c}"${more}/>`;
export const rect = (x: number, y: number, w: number, h: number, c: string, r = 0, more = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${r ? ` rx="${f(r)}"` : ""}${more}/>`;
export const dot = (x: number, y: number, r: number, c: string, more = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"${more}/>`;
/** Wraps a part that moves by itself in CSS; the delay keeps two of them from moving together. */
export const move = (cls: string, inner: string, delay = 0, origin = "") => `<g class="mv ${cls}" style="${delay ? `animation-delay:${f(-delay)}s;` : ""}${origin ? `transform-origin:${origin}` : ""}">${inner}</g>`;

export const PLACES = ["sea", "hills", "lane", "towers", "train", "market", "farm", "garden"] as const;
export type Place = (typeof PLACES)[number];
export const LIGHTS = ["dawn", "day", "dusk", "night"] as const;
export type Light = (typeof LIGHTS)[number];
export const FRAMES = ["right", "left", "middle"] as const;
export type Frame = (typeof FRAMES)[number];

/** The room a scene is drawn in. `cx` and `k` say where its subject stands and how large; `base` is the ground. */
export type Room = { W: number; H: number; tall: boolean; cx: number; k: number; base: number; place: Place; light: Light; seed: number; cast: string; mid: boolean; /** The kind of business, where a scene has something that only one kind may show. */ trade?: string };
