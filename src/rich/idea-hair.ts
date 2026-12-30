import { at, clamp, dot, f, lerp, line, many, move, rng, shape, spline, type Pt, type Room } from "./kit.ts";
import { flower } from "./things.ts";
import { backdrop, ground } from "./places.ts";
import type { Idea } from "./ideas.ts";
const V = (k: string) => (k.startsWith("#") ? k : `var(--${k})`);
type Do = { bloom: string; plait?: boolean; curl?: boolean; streak?: string };
const DO: Record<string, Do> = { loose: { bloom: "a" }, plait: { bloom: "paper", plait: true }, curls: { bloom: "g", curl: true }, colour: { bloom: "g", streak: "a" }, mogra: { bloom: "paper" } };
const HAIR = "deep", H2 = "deep2", H3 = "lit";
/** A plait of n lobes hanging from 0,0. */
export const braid = (n: number, w: number, h: number, taper = 1) => many(n, (i) => { const k = i % 2 ? 1 : -1, y = i * h, tw = w * lerp(1, taper, i / n), q = (x: number) => f(k * x * tw); return `${shape(`M${q(-0.62)} ${f(y - h * 0.55)}C${q(-0.1)} ${f(y - h * 0.85)} ${q(0.98)} ${f(y - h * 0.45)} ${q(1)} ${f(y + h * 0.45)}C${q(1)} ${f(y + h * 1.05)} ${q(0.55)} ${f(y + h * 1.75)} ${q(-0.3)} ${f(y + h * 2.35)}C${q(-0.02)} ${f(y + h * 1.5)} ${q(-0.1)} ${f(y + h * 0.4)} ${q(-0.62)} ${f(y - h * 0.55)}Z`, V(i % 2 ? HAIR : H2), ` stroke="${V(HAIR)}" stroke-width="${f(w * 0.05)}"`)}${line(`M${q(-0.12)} ${f(y - h * 0.42)}C${q(0.5)} ${f(y - h * 0.2)} ${q(0.62)} ${f(y + h * 0.7)} ${q(0.08)} ${f(y + h * 1.75)}M${q(0.32)} ${f(y - h * 0.42)}C${q(0.86)} ${f(y - h * 0.05)} ${q(0.88)} ${f(y + h * 0.75)} ${q(0.36)} ${f(y + h * 1.5)}`, V(H3), w * 0.055, ` opacity=".7"`)}`; });
export const tassel = (s: number) => `<g transform="scale(${s})">${shape("M-9 0h18l3 14h-24Z", V("g"))}${[-14, -7, 0, 7, 14].map((x, i) => line(`M${x * 0.5} 14C${x * 0.8} 34 ${x * 1.2} 50 ${x * 1.3} ${66 + (i % 2) * 8}`, V(i % 2 ? "a" : "a2"), 8)).join("")}${line("M-8 5h16", V("paper"), 2, ` opacity=".6"`)}</g>`;
const head = (cloth: string, edge: string) => `${shape("M-58 130C-112 168-190 178-214 330V900H176V330C168 236 120 178 36 160Z", V(cloth))}${shape("M36 160C74 172 118 196 142 232 60 214-60 236-120 330V900H176V330C168 236 120 178 36 160Z", V(`${cloth}2`))}${line("M142 232C60 214-60 236-120 330", V(edge), 9)}${line("M130 250C58 236-44 256-98 334", V(edge), 3, ` stroke-dasharray="1 9"`)}
${shape("M-60 40C-58 90-62 130-74 160-30 196 20 190 42 164 24 140 20 116 26 84Z", V("skin2"))}${line("M-70 156C-34 190 18 186 42 164", V("g"), 5, ` stroke-dasharray=".1 9"`)}
${shape("M30-100C58-94 71-72 72-47 72-39 66-35 67-28 71-14 84 1 88 12 90 20 84 24 77 25 77 29 78 31 80 33 88 35 90 40 84 45 90 48 90 56 80 58 76 61 77 65 79 70 81 84 72 95 57 96 34 97 8 86-8 64L-60 70-70-60Z", V("skin"))}${shape("M79 70C81 84 72 95 57 96 34 97 8 86-8 64-2 60 6 62 10 66 30 84 58 88 79 70Z", V("skin2"), ` opacity=".55"`)}
${shape("M69 45C74 39 80 34 84 36 90 39 88 43 84 45 91 48 89 57 81 57 75 56 71 51 69 45Z", V("a"))}${line("M36-17C43-8 55-7 63-14", V(HAIR), 4)}${line("M63-14l8 3M58-10l6 6M51-8.500l3 7", V(HAIR), 2.6)}${line("M32-38C42-49 57-50 67-42", V(HAIR), 5)}${dot(80, 17, 3, V("g"))}<ellipse cx="42" cy="22" rx="17" ry="11" fill="${V("a")}" opacity=".16"/>`;
const ear = `${shape("M-4-8C-20-14-24 6-16 20-12 28-4 27-4 18 2 10 6-4-4-8Z", V("skin"))}${line("M-6 0C-14-2-15 8-10 14", V("skin2"), 2.6)}${move("jh", `${dot(-9, 29, 4.5, V("g"))}${shape("M-22 50C-22 36 4 36 4 50Z", V("g"))}${line("M-20 54h.1M-14.500 56h.1M-9 57h.1M-3.500 56h.1M2 54h.1", V("paper"), 5.5)}`, 0, "-9px 26px")}`;
const ROOTS: Pt[] = [[46, -94], [22, -74], [6, -46], [-1, -18], [-9, -8], [-20, 10], [-24, 36], [-18, 66]];
const root = (v: number): Pt => { const x = v * (ROOTS.length - 1), i = Math.min(ROOTS.length - 2, Math.floor(x)); return [lerp(ROOTS[i][0], ROOTS[i + 1][0], x - i), lerp(ROOTS[i][1], ROOTS[i + 1][1], x - i)]; };
type Lay = { s: number; hx: number; hy: number; a: Pt[]; b: Pt[]; tall: boolean };
function lay(R: Room): Lay {
  const { W, H } = R;
  if (R.tall) { const s = (W / 640) * 1.3, hx = W * 0.62, hy = H * 0.34; return { tall: true, s, hx, hy, a: [[hx - 142 * s, hy - 26 * s], [hx - 250 * s, hy + 80 * s], [-W * 0.2, hy + 190 * s], [-W * 0.4, H * 0.86]], b: [[hx - 60 * s, hy + 128 * s], [hx - 40 * s, hy + 235 * s], [W * 0.2, hy + 330 * s], [-W * 0.2, H * 1.02]] }; }
  const s = 1.5 * (R.mid ? 0.94 : 1), hx = W * (R.mid ? 0.72 : 0.79), hy = H * 0.41, long = R.mid ? 0.9 : 1;
  return { tall: false, s, hx, hy, a: [[hx - 190 * s, hy - 92 * s], [hx - W * 0.3 * long, hy - 128 * s], [hx - W * 0.5, hy - 176 * s], [-60, H * 0.17]], b: [[hx - 108 * s, hy + 150 * s], [hx - W * 0.26, hy + 240 * s], [hx - W * 0.5, H * 0.98], [-60, H * 1.16]] };
}
const bez = (p: Pt[], u: number): Pt => { const v = 1 - u; return [0, 1].map((i) => v ** 3 * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u ** 3 * p[3][i]) as Pt; };
function point(G: Lay, v: number, u: number, t: number, wind: number, curl = false): Pt {
  const a = bez(G.a, u), b = bez(G.b, u), s = G.s, k = Math.min(1, u * 2.2) ** 1.5 * (G.tall ? 0.6 : 1), ph = u * (G.tall ? 6 : 7.5) - t * 0.9 + v * 1.7, w = (Math.sin(ph) * 26 + Math.sin(ph * 0.53 + v * 4) * 15 + (curl ? Math.sin(u * 34 + v * 20) * 13 : 0)) * k * wind * s * 0.7;
  const x = lerp(a[0], b[0], v), y = lerp(a[1], b[1], v); return G.tall ? [x + w, y + w * 0.3] : [x + w * 0.2, y + w];
}
function strand(G: Lay, v: number, t: number, wind: number, curl = false, m = 12): Pt[] {
  const r = root(v), s = G.s, P: Pt[] = [[G.hx + r[0] * s, G.hy + r[1] * s], [G.hx + lerp(-30, -50, v) * s, G.hy + lerp(-128, 44, v) * s], [G.hx + lerp(G.tall ? -98 : -116, -84, v) * s, G.hy + lerp(G.tall ? -96 : -116, 88, v) * s]], n = curl ? m * 3 : m;
  for (let i = 0; i <= n; i++) P.push(point(G, v, i / n, t, wind, curl)); return P;
}
/** The whole head of hair at one moment. */
function hair(R: Room, t: number, wind: number) {
  const G = lay(R), D = DO[R.cast] ?? DO.loose, r = rng(R.seed + 2), n = R.tall ? 11 : 22;
  if (D.plait) { // one thick plait thrown back on the wind
    const len = R.tall ? 0.86 : 1.02, mid = (u: number): Pt => { const a = point(G, 0.42, u, t, wind), b = point(G, 0.58, u, t, wind); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, N = R.tall ? 13 : 24, w = (R.tall ? 40 : 62) * G.s * 0.66;
    const S0 = strand(G, 0, 0, 0, false, 2).slice(0, 2), S1 = strand(G, 1, 0, 0, false, 2).slice(0, 2), m = mid(0.03), q0: Pt = [m[0] + 6 * G.s, m[1] - w * 0.9], q1: Pt = [m[0] + 6 * G.s, m[1] + w * 0.9];
    const cap = shape(`${spline([...S0, [lerp(S0[1][0], q0[0], 0.55), lerp(S0[1][1], q0[1], 0.45) - 8 * G.s], q0])}L${spline([q1, [lerp(S1[1][0], q1[0], 0.6), lerp(S1[1][1], q1[1], 0.6) + 10 * G.s], S1[1], S1[0]]).slice(1)}Z`, V(HAIR));
    return `${cap}${many(9, (i) => { const S = strand(G, 0.1 + i * 0.1, 0, 0, false, 2).slice(0, 2); return line(spline([...S, mid(0.03)]), V(i % 3 ? H2 : H3), 5 * G.s, ` opacity=".8"`); })}${many(N, (i) => { const u = 0.03 + (i / N) * len, a = mid(u), b = mid(u + 0.02), q = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90; return at(a[0], a[1], 1, braid(1, w * lerp(1, 0.62, i / N), w * 0.62) + (i % 5 === 2 ? flower(0, 10, 1.25 * G.s, D.bloom, 7) : ""), q, ""); })}${(() => { const a = mid(0.03 + len), b = mid(0.05 + len); return at(a[0], a[1], 1.4 * G.s, tassel(1), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90); })()}`;
  }
  const up = strand(G, 0, t, wind, D.curl), lo = strand(G, 1, t, wind, D.curl), body = `${spline(up)}L${spline(lo.slice().reverse()).slice(1)}Z`;
  return `${shape(body, V(HAIR))}${many(n, (i) => { const v = (i + 0.5) / n, c = D.streak && i % 4 === 1 ? D.streak : i % 5 === 2 ? H3 : H2; return line(spline(strand(G, v, t, wind, D.curl)), V(c), (R.tall ? 4 : 6) * (i % 3 ? 1 : 0.6), ` opacity="${D.streak && i % 4 === 1 ? 0.95 : 0.85}"`); })}${many(R.tall ? 5 : 8, (i) => { const v = 0.12 + r() * 0.76, u = (R.tall ? 0.06 : 0.05) + ((i * 0.618) % 1) * (R.tall ? 0.34 : 0.27), [x, y] = point(G, v, u, t, wind); return flower(x, y, (1.1 + r() * 0.9) * G.s * (R.tall ? 1.1 : 0.9), i % 3 === 2 ? "paper" : D.bloom, 6 + (i % 2)); })}`;
}
export const hairs: Idea = {
  id: "hair", name: "Hair on the wind", line: "One person's long hair blows across the whole first screen, and a plait runs on down the page.", casts: { loose: "hair salons, cuts, straight and silky", plait: "parlours, bridal hair, traditional", curls: "curly hair, texture, young studios", colour: "hair colour and highlights", mogra: "bridal, flowers, spa and oil" },
  wide: true,
  scene(R) { const G = lay(R), cloth = R.seed % 2 ? "a" : "b"; return `${backdrop({ ...R, base: R.H * (R.tall ? 0.9 : 0.93), cx: 0.9 }, { ground: false, sun: R.tall ? [R.W * 0.86, R.H * 0.13] : [R.W * 0.93, R.H * 0.16] })}${ground({ ...R, base: R.H * (R.tall ? 0.9 : 0.93) })}${at(G.hx, G.hy, G.s, head(cloth, "g"))}<g data-h="1" class="tapme">${hair(R, 0, 1)}</g>${at(G.hx, G.hy, G.s, ear)}${R.tall ? ground({ ...R, base: R.H * 0.9 }) : ""}`; },
  live(el, R, t, wind) { const g = el.querySelector(`[data-h="1"]`); if (g) g.innerHTML = hair(R, t, 0.75 + 0.4 * wind); },
  tap: { en: "Tap for a gust of wind", mr: "वाऱ्याची झुळूक येण्यासाठी टॅप करा", hi: "हवा का झोंका लाने को टैप करें" },
  mark: (i, c) => (i % 3 === 1 ? at(0, -12, 1, braid(3, 11, 10)) : flower(0, 0, 1.2, i % 2 ? (DO[c] ?? DO.loose).bloom : "paper", 7)),
  wire: (len) => `<g transform="rotate(-90)">${braid(Math.ceil(len / 17), 15, 17)}</g>`,
  grow(t) { const L = lerp(24, 262, t), e = 170 + L, w = lerp(66, 98, clamp(t * 1.6)); return `${shape("M174 176h52v40C240 232 300 236 322 276 336 316 342 372 344 400H56C58 372 64 316 78 276 100 236 160 232 174 216Z", V("skin"))}${shape("M118 246C150 288 250 288 282 246 320 262 330 300 334 400H66C70 300 80 262 118 246Z", V("a"))}${line("M118 246C150 288 250 288 282 246", V("g"), 5)}${shape("M138 118C134 56 166 30 200 30S266 56 262 118C262 162 234 190 200 190S138 162 138 118Z", V("skin"))}${shape(`M140 140C124 56 160 16 200 16S276 56 260 140C${266 + w * 0.1} ${150 + L * 0.3} ${200 + w} ${140 + L * 0.62} ${200 + w * 0.93} ${e - 14}C${200 + w * 0.6} ${e + 12} ${200 + w * 0.3} ${e} 200 ${e + 14}C${200 - w * 0.3} ${e} ${200 - w * 0.6} ${e + 12} ${200 - w * 0.93} ${e - 14}C${200 - w} ${140 + L * 0.62} ${134 - w * 0.1} ${150 + L * 0.3} 140 140Z`, V(HAIR))}${many(9, (i) => { const x = ((i + 0.5) / 9) * 2 - 1; return line(`M${f(200 + x * 26)} 22C${f(200 + x * 78)} 68 ${f(200 + x * 60)} ${f(138 + L * 0.4)} ${f(200 + x * w * 0.86)} ${f(e - 6 - (i % 3) * 12)}`, V(i % 3 ? H2 : H3), i % 3 ? 5 : 3); })}${flower(236, 60, 1.6, "g", 7)}`; },
};
