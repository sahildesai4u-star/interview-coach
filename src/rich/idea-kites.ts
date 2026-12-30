import { at, dot, f, line, many, rect, rng, spline, type Pt, type Room } from "./kit.ts";
import { joints, CAST, KIDS, stand, type Pose } from "./people.ts";
import { kite, EMBLEM, pot } from "./things.ts";
import { backdrop, bulbs } from "./places.ts";
import type { Idea } from "./ideas.ts";
const V = (k: string) => `var(--${k})`;
export const SIGNS: Record<string, string[]> = { school: ["sums", "book", "flask", "globe", "star", "sums"], maths: ["sums", "sums", "star", "sums", "globe", "sums"], science: ["flask", "leaf", "globe", "sums", "flask", "star"], language: ["book", "globe", "book", "star", "book", "globe"], computer: ["code", "star", "code", "globe", "code", "sums"], music: ["music", "star", "music", "heart", "music", "music"], art: ["brush", "heart", "brush", "star", "brush", "leaf"], play: ["ball", "star", "ball", "heart", "ball", "star"], plain: ["", "", "", "", "", ""] };
const FLY: Pose = { torso: -7, head: -16, arm: [146, 160], arm2: [112, 132], leg: [16, 2], leg2: [-12, -16] }, REEL: Pose = { torso: 2, head: -10, arm: [34, 86], arm2: [28, 80], leg: [8, 2], leg2: [-8, -6] }, POINT: Pose = { torso: -4, head: -20, arm: [138, 142], arm2: [-14, 6], leg: [6, 2], leg2: [-8, -6] };
/** Where kite i is at a moment: a slow figure of eight on the wind. */
function spot(R: Room, i: number, t: number, wind = 1): [number, number, number, number] {
  const { W, H } = R, P: [number, number, number][] = R.tall ? [[0.3, 0.2, 0.86], [0.8, 0.22, 0.62], [0.12, 0.45, 0.4], [0.57, 0.1, 0.4], [0.93, 0.42, 0.34]] : R.mid ? [[0.17, 0.47, 1.35], [0.84, 0.42, 1.2], [0.07, 0.2, 0.6], [0.93, 0.13, 0.5], [0.34, 0.56, 0.5]] : [[0.59, 0.24, 1.75], [0.9, 0.2, 1.25], [0.75, 0.14, 0.85], [0.47, 0.13, 0.55], [0.97, 0.47, 0.6]];
  const [x, y, s] = P[i], p = t * 0.55 + i * 1.9; return [x * W + Math.sin(p) * 22 * s * wind, y * H + Math.sin(p * 2) * 10 * s * wind, s, (x * W < R.cx * W ? -14 : 14) + Math.sin(p * 1.3) * 9 * wind];
}
const flyer = (R: Room): Pt => [R.cx * R.W - (R.tall ? 10 : 30) * R.k, R.base];
const hands = (R: Room): Pt[] => { const [x, y] = flyer(R), k = R.k * 1.28, j = joints(FLY), o = -j.low; return [[x + j.ha[0] * k, y + (j.ha[1] + o) * k], [x + 176 * k, y - 122 * k * 0.86]]; };
const lineTo = (R: Room, i: number, t: number, w: number) => { const [x, y] = spot(R, i, t, w), h = hands(R)[i === 1 || i === 4 ? 1 : 0], dx = x - h[0], dy = y - h[1]; return i === 2 || i === 3 ? spline([[x, y], [x + dx * 0.1 + 20, y + (R.base - y) * 0.4], [x + 60, R.base - 20]]) : spline([[x, y], [h[0] + dx * 0.62, h[1] + dy * 0.46], h]); };
export const kites: Idea = {
  id: "kites", name: "Kites on a string", line: "Kites in the evening sky, each flown by someone on a terrace. The string runs down the whole page.", casts: { school: "school subjects", maths: "sums", science: "flasks and leaves", language: "books and the globe", computer: "code", music: "notes", art: "brushes", play: "balls and sport", plain: "plain paper kites, for anything else" },
   scene(R) {
    const { W, base, k, cx } = R, r = rng(R.seed), sign = SIGNS[R.cast] ?? SIGNS.school, [fx, fy] = flyer(R), kk = k * 1.28, who = Math.floor(r() * 4), X = cx * W, h = R.tall ? 34 : 46;
    const fig = (p: Pose, x: number, w: number, child: boolean, flip = false, more = {}) => stand(x, fy, kk, p, (child ? KIDS : CAST)[w], flip, more);
    const reel = `${rect(-6, -19, 12, 38, V("wood2"), 4)}${rect(-13, -11, 26, 22, V("a"), 5)}${line("M-13-5h26M-13 1h26M-13 7h26", V("paper"), 1.6)}`;
    const tank = at(X + (R.tall ? 128 : 300) * k, base - 2, k, `${rect(-52, -118, 104, 16, V("mid2"))}${line("M-44-104V0M44-104V0M-44-60L44 0M44-60L-44 0", V("mid2"), 6)}${rect(-46, -196, 92, 80, V("deep2"), 10)}${rect(-46, -176, 92, 6, V("deep"))}${rect(-46, -150, 92, 6, V("deep"))}${rect(-16, -206, 32, 12, V("deep"), 4)}`);
    const wall = `${rect(-10, base - h, W + 20, h + 4, V("gr3"))}${rect(-10, base - h - 8, W + 20, 11, V("gr2"), 2)}${many(Math.ceil(W / 74), (i) => rect(i * 74 + 14, base - h + 12, 46, h - 16, V("gr"), 6))}`;
    const wash = R.tall ? "" : (() => { const a = X + 150 * k, b = X + 420 * k, y = base - 196 * k; return `${line(`M${f(a)} ${f(base - 40)}V${f(y)}`, V("wood2"), 6)}${line(`M${f(a)} ${f(y + 4)}Q${f((a + b) / 2)} ${f(y + 26)} ${f(b)} ${f(y + 4)}`, V("deep2"), 2)}`; })();
    return `${backdrop({ ...R, base: base - h + 6 }, { ground: false })}${rect(-10, base - h, W + 20, R.H - base + h + 40, V("gr"))}${R.tall ? "" : bulbs(R.mid ? W * 0.02 : W * 0.48, base - 250, W * 1.01, base - 330, 60, 15)}${tank}${wash}${wall}${rect(-10, base, W + 20, 6, V("gr2"))}
<g class="strings">${many(5, (i) => `<path data-s="${i}" d="${lineTo(R, i, 0, 1)}" fill="none" stroke="${V("paper")}" stroke-width="${R.tall ? 1.6 : 2}" opacity=".85"/>`)}</g>${many(5, (q) => { const i = 4 - q, [x, y, s, a] = spot(R, i, 0); return `<g data-k="${i}" class="tapme" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${kite(i + R.seed, s * (R.tall ? 1 : 1.05), sign[i])}</g>`; })}
${fig(REEL, fx + 178 * kk, who + 1, false, true, { hand: reel })}${fig(FLY, fx, who, false)}${fig(POINT, fx - 96 * kk, who, true)}${R.tall ? "" : fig(POINT, fx + 282 * kk, (who + 1) % 4, true, true)}${pot(X - (R.tall ? 178 : 250) * k, base + 4, 92 * k, 0)}${R.tall ? "" : pot(X - 296 * k, base + 4, 70 * k, 1)}`;
  },
  live(el, R, t, wind) { for (let i = 0; i < 5; i++) { const g = el.querySelector(`[data-k="${i}"]`), s = el.querySelector(`[data-s="${i}"]`), [x, y, , a] = spot(R, i, t, wind); g?.setAttribute("transform", `translate(${f(x)} ${f(y)}) rotate(${f(a)})`); s?.setAttribute("d", lineTo(R, i, t, wind)); } },
  tap: { en: "Tap a kite", mr: "पतंगावर टॅप करा", hi: "पतंग पर टैप करें" },
  mark: (i, cast) => { const s = (SIGNS[cast] ?? SIGNS.school)[i % 6]; return at(0, -3, 1, kite(i, 0.34, s)); },
  wire: (len) => line(spline(Array.from({ length: Math.ceil(len / 90) + 2 }, (_, i): Pt => [i * 90, i % 2 ? 7 : -7])), V("paper"), 3.4),
  wireTone: "a",
  grow(t, cast) { const n = 1 + Math.round(t * 4), s = SIGNS[cast] ?? SIGNS.school; return `${line("M200 392C190 300 150 260 170 200", V("paper"), 3)}${many(n, (i) => { const P: Pt[] = [[200, 250], [118, 176], [286, 150], [170, 84], [262, 58]], [x, y] = P[i]; return `${i ? line(`M${P[Math.max(0, i - 2)][0]} ${P[Math.max(0, i - 2)][1]}L${x} ${y}`, V("paper"), 2.4) : line(`M200 392L${x} ${y}`, V("paper"), 2.4)}`; })}${many(n, (i) => { const P: Pt[] = [[200, 250], [118, 176], [286, 150], [170, 84], [262, 58]], [x, y] = P[i]; return at(x, y, 1, kite(i, 1.05 - i * 0.1, s[i]), i % 2 ? -14 : 12); })}${dot(200, 392, 7, V("skin"))}${EMBLEM.star ? "" : ""}`; },
};
