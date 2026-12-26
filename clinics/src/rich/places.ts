import { at, clamp, dot, f, lerp, line, many, move, rect, rng, shape, spline, type Pt, type Room } from "./kit.ts";
// Eight places to stand a business in. Each is drawn low where the words are and higher behind the subject, so the words always have open sky behind them.

const V = (k: string) => `var(--${k})`;
/** How high the far layer may reach at x, as a share of the picture: low beside the words. */
const rise = (R: Room, x: number) => { const d = Math.abs(x - R.cx * R.W) / R.W; return R.mid ? lerp(0.62, 1, clamp(d * 2.6)) : R.tall ? 1 : clamp(1.12 - d * 1.35, 0.42, 1); };

export const palm = (x: number, y: number, h: number, s: number, c: string, lean = 0) => `${line(`M${f(x)} ${f(y)}Q${f(x + lean * 0.3 + 8 * s)} ${f(y - h * 0.5)} ${f(x + lean)} ${f(y - h)}`, c, 9 * s)}${move("sway", many(7, (i) => { const a = [-74, -62, -34, 4, 36, 62, 72][i], b = [6, 40, -30, -44, -32, 4, 38][i]; return shape(`M${f(x + lean)} ${f(y - h)}q${f(a * 0.45 * s)} ${f((b * 0.3 - 30) * s)} ${f(a * s)} ${f(b * s)}q${f(-a * 0.42 * s)} ${f((-b * 0.25 - 14) * s)} ${f(-a * s)} ${f(-b * s)}Z`, c); }), (x % 7) * 0.4, `${f(x + lean)}px ${f(y - h)}px`)}`;
export const cloud = (x: number, y: number, s: number, i = 0) => move("drift", at(x, y, s, `<path d="M-70 18C-92 18-92-8-68-8-66-34-28-40-16-20-2-42 38-34 38-8 66-12 72 18 48 18Z" fill="${V("paper")}" opacity=".62"/>`), i * 9);
export const bird = (x: number, y: number, s: number, i = 0) => move("glide", line(`M${f(x - 13 * s)} ${f(y - 5 * s)}q${f(7 * s)} ${f(-6 * s)} ${f(13 * s)} ${f(5 * s)}q${f(6 * s)} ${f(-11 * s)} ${f(13 * s)} ${f(-5 * s)}`, V("deep"), 2.6 * s, ` opacity=".55"`), i * 3);
export const bulbs = (x1: number, y1: number, x2: number, y2: number, sag: number, n = 11) => { const p = (t: number): Pt => [lerp(x1, x2, t), lerp(y1, y2, t) + Math.sin(Math.PI * t) * sag]; return `<g>${line(spline(Array.from({ length: 9 }, (_, i) => p(i / 8))), V("deep2"), 2)}${many(n, (i) => { const [x, y] = p((i + 0.5) / n); return `${dot(x, y + 6, 9, V("glow"), ` opacity=".35"`)}${dot(x, y + 6, 4.5, i % 2 ? V("g") : V("b"))}`; })}</g>`; };
export const flags = (x1: number, y1: number, x2: number, y2: number, sag: number, n = 14) => { const p = (t: number): Pt => [lerp(x1, x2, t), lerp(y1, y2, t) + Math.sin(Math.PI * t) * sag]; const w = Math.hypot(x2 - x1, y2 - y1) / n; return `${line(spline(Array.from({ length: 9 }, (_, i) => p(i / 8))), V("deep2"), 2)}${many(n, (i) => { const [x, y] = p((i + 0.5) / n); return move("flap", shape(`M${f(x - w * 0.36)} ${f(y)}h${f(w * 0.72)}l${f(-w * 0.36)} ${f(w * 0.9)}Z`, V(["a", "b", "g", "leaf"][i % 4])), i * 0.3, `${f(x)}px ${f(y)}px`); })}`; };

/** Windows on a wall; a few of them lit. */
const panes = (x: number, y: number, w: number, h: number, cols: number, rows: number, r: () => number, off: string, tallW = 0.62) => { const cw = w / cols, rh = h / rows; return many(rows * cols, (n) => { const i = n % cols, j = Math.floor(n / cols), on = r() < 0.24; return rect(x + i * cw + cw * 0.24, y + j * rh + rh * 0.2, cw * 0.52, rh * tallW, on ? V("glow") : off, 1.5); }); };

function sea(R: Room, r: () => number) {
  const { W, H, base } = R, y = base - H * 0.16, seaY = Math.min(y, base - 60);
  // the long curve of buildings across the bay
  const row = many(Math.ceil(W / 46), (i) => { const x = i * 46, h = (26 + r() * 74) * rise(R, x) * (R.tall ? 0.8 : 1); return rect(x, seaY - h, 34 + r() * 14, h + 2, V(i % 3 ? "far" : "far2"), 2); });
  const waves = many(5, (j) => { const yy = seaY + 16 + j * ((base - seaY) / 5); return move(j % 2 ? "tide" : "tide2", line(many(Math.ceil(W / 90) + 2, (i) => `M${f(i * 90 - 90 + (j % 2) * 40)} ${f(yy)}q18 -7 36 0`), V("paper"), 2.4, ` opacity="${f(0.5 - j * 0.05)}"`), j); });
  const boat = (x: number, s: number) => move("bob", at(x, seaY + 26, s, `${shape("M-44 0H44L32 18H-32Z", V("wood2"))}${line("M0 0V-74", V("wood2"), 4)}${shape("M4-72C38-52 42-22 36-6H4Z", V("a"))}${shape("M-4-60C-26-44-32-22-28-8H-4Z", V("paper"))}`), x % 5, `${f(x)}px ${f(seaY + 26)}px`);
  return `${row}${rect(0, seaY, W, base - seaY + 10, V("mid"))}${waves}${boat(W * (R.mid ? 0.13 : R.tall ? 0.2 : 0.5), R.tall ? 0.6 : 0.9)}${R.tall ? "" : boat(W * (R.mid ? 0.86 : 0.36), 0.55)}`;
}
function hills(R: Room, r: () => number) {
  const { W, base, H } = R, ridge = (h: number, c: string, step: number, off: number) => { let d = `M-10 ${f(base)}`, x = -10; while (x < W + 40) { const w = step * (0.6 + r() * 0.8), t = h * rise(R, x + w / 2) * (0.7 + r() * 0.5); d += `L${f(x + w * 0.22)} ${f(base - t * 0.55 - off)}L${f(x + w * 0.34)} ${f(base - t - off)}H${f(x + w * 0.64)}L${f(x + w * 0.8)} ${f(base - t * 0.5 - off)}`; x += w; } return shape(`${d}L${W + 40} ${f(base)}Z`, c); };
  const falls = many(R.tall ? 1 : 3, (i) => { const x = W * (R.tall ? 0.2 : [0.52, 0.93, 0.61][i]); return move("fall", line(`M${f(x)} ${f(base - H * 0.125)}q3 ${f(H * 0.05)} -2 ${f(H * 0.09)}`, V("paper"), 3.5, ` opacity=".75" stroke-dasharray="16 7"`), i); });
  return `${ridge(H * 0.4, V("far"), 300, 0)}${ridge(H * 0.23, V("far2"), 210, 0)}${falls}${shape(`M0 ${f(base)}C${f(W * 0.2)} ${f(base - 70)} ${f(W * 0.4)} ${f(base - 20)} ${f(W * 0.58)} ${f(base - 64)}S${f(W * 0.9)} ${f(base - 90)} ${W} ${f(base - 40)}V${f(base + 10)}H0Z`, V("mid"))}${many(R.tall ? 6 : 16, (i) => { const x = (i + r()) * (W / (R.tall ? 6 : 16)); return `${dot(x, base - 30 - r() * 26, 13 + r() * 10, V("mid2"))}`; })}`;
}
function lane(R: Room, r: () => number) {
  const { W, H, base } = R, n = R.tall ? 4 : 9, w = W / n;
  const house = (x: number, w: number, h: number, c: string, d: string) => { const rows = Math.max(1, Math.round(h / 92)), rh = h / rows; return `${rect(x, base - h, w, h, c)}${shape(`M${f(x - 10)} ${f(base - h + 4)}L${f(x + w * 0.5)} ${f(base - h - w * 0.3)}L${f(x + w + 10)} ${f(base - h + 4)}Z`, d)}${many(rows, (j) => { const y = base - h + j * rh; return `${many(3, (i) => `${rect(x + w * (0.12 + i * 0.29), y + rh * 0.2, w * 0.18, rh * 0.52, r() < 0.3 ? V("glow") : d, w * 0.09)}`)}${j < rows - 1 || rows === 1 ? "" : ""}${rect(x - 4, y + rh * 0.76, w + 8, 5, d)}${many(9, (i) => rect(x + (i + 0.4) * (w / 9), y + rh * 0.76 + 4, 2.5, rh * 0.17, d))}`; })}`; };
  return many(n, (i) => { const x = i * w, h = (R.tall ? 190 : 250) * rise(R, x + w / 2) * (0.75 + r() * 0.4); return house(x + 4, w - 10, h, V(i % 2 ? "far" : "far2"), V(i % 2 ? "far2" : "mid")); }) + (R.tall ? "" : flags(0, base - H * 0.23, W * 0.42, base - H * 0.2, 34, 16));
}
function towers(R: Room, r: () => number) {
  const { W, base } = R, one = (n: number, hh: number, c: string, d: string) => many(n, (i) => { const w = (W / n) * (0.55 + r() * 0.3), x = (i + r() * 0.3) * (W / n), h = hh * rise(R, x) * (0.55 + r() * 0.65), top = r(); return `${rect(x, base - h, w, h, c, 2)}${top < 0.35 ? rect(x + w * 0.3, base - h - 16, w * 0.4, 18, c) : top < 0.6 ? line(`M${f(x + w / 2)} ${f(base - h)}v-26`, c, 4) : ""}${panes(x + 4, base - h + 10, w - 8, h - 24, Math.max(2, Math.round(w / 22)), Math.max(2, Math.round(h / 30)), r, d)}`; });
  const crane = R.tall ? "" : (() => { const x = W * (R.mid ? 0.08 : 0.57), y = base - 250 * (R.mid ? 1 : 0.72); return line(`M${f(x)} ${f(base)}V${f(y)}M${f(x - 44)} ${f(y + 14)}H${f(x + 128)}M${f(x)} ${f(y - 18)}L${f(x + 120)} ${f(y + 14)}M${f(x)} ${f(y - 18)}L${f(x - 40)} ${f(y + 14)}M${f(x + 96)} ${f(y + 14)}v44`, V("far2"), 4); })();
  return one(R.tall ? 6 : 15, R.tall ? 250 : 330, V("far"), V("far2")) + crane + one(R.tall ? 5 : 11, R.tall ? 130 : 165, V("mid"), V("mid2"));
}
function train(R: Room, r: () => number) {
  const { W, H, base } = R, y = base - (R.tall ? 74 : 104), k = R.tall ? 0.6 : 0.86;
  const car = (x: number) => at(x, y, k, `${rect(0, -84, 330, 78, V("g"), 12)}${rect(0, -46, 330, 18, V("a"))}${many(9, (i) => (i % 4 === 2 ? `${rect(10 + i * 35, -74, 32, 66, V("deep2"), 3)}${line(`M${26 + i * 35} -74V-8`, V("metal"), 3)}` : rect(14 + i * 35, -74, 26, 24, V("glow"), 3)))}${dot(50, -2, 10, V("deep"))}${dot(84, -2, 10, V("deep"))}${dot(250, -2, 10, V("deep"))}${dot(284, -2, 10, V("deep"))}`);
  const poles = many(R.tall ? 2 : 6, (i) => { const x = (i + 0.3) * (W / (R.tall ? 2 : 6)); return line(`M${f(x)} ${f(y + 6)}V${f(y - 124 * k)}M${f(x)} ${f(y - 116 * k)}h${f(44 * k)}`, V("mid2"), 5); });
  return `${towers({ ...R, base: y - 2 }, r)}${rect(0, y + 4, W, base - y + 8, V("mid"))}${rect(0, y + 2, W, 5, V("mid2"))}${poles}${line(`M0 ${f(y - 104 * k)}H${W}`, V("mid2"), 2)}<g class="mv rail" style="--run:${f(W + 1500)}px">${many(4, (i) => car(-1500 * k + i * 338 * k))}</g>${line(many(Math.ceil(W / 34), (i) => `M${i * 34} ${f(y + 18)}h16`), V("mid2"), 5)}${many(R.tall ? 2 : 5, (i) => `${shape(`M${f(W * (0.06 + i * 0.22))} ${f(base + 4)}q30 -50 62 0Z`, V("leaf2"))}`)}${H ? "" : ""}`;
}
function market(R: Room, r: () => number) {
  const { W, base, H } = R, n = R.tall ? 3 : 7, w = W / n;
  const stall = (x: number, i: number) => { const h = R.tall ? 104 : 128, c = ["a", "b", "leaf", "g"][i % 4]; return `${rect(x + w * 0.08, base - h + 24, w * 0.84, h - 20, V("mid2"))}${line(`M${f(x + w * 0.1)} ${f(base)}V${f(base - h)}M${f(x + w * 0.9)} ${f(base)}V${f(base - h)}`, V("wood2"), 6)}${many(8, (j) => { const a = x + w * 0.02 + j * w * 0.12; return shape(`M${f(a)} ${f(base - h)}h${f(w * 0.12)}v26a${f(w * 0.06)} ${f(w * 0.06)} 0 0 1 ${f(-w * 0.12)} 0Z`, j % 2 ? V("paper") : V(c)); })}${rect(x + w * 0.05, base - 44, w * 0.9, 46, V("wood"))}${many(6, (j) => { const a = x + w * (0.14 + j * 0.144); return many(3, (m) => dot(a + (m - 1) * w * 0.036, base - 48 - (m === 1 ? 9 : 0), w * 0.034, V(["g", "a", "leaf3", "b"][(i + Math.floor(j / 2)) % 4]))); })}`; };
  return `${lane({ ...R, seed: R.seed + 5 }, r)}${many(n, (i) => stall(i * w, i))}${R.tall ? flags(0, base - H * 0.36, W, base - H * 0.4, 20, 10) : flags(W * 0.44, base - H * 0.34, W, base - H * 0.42, 40, 20)}`;
}
function farm(R: Room, r: () => number) {
  const { W, H, base } = R, y = base - H * 0.12;
  const rows = many(9, (i) => { const c = (R.mid ? 0.5 : R.cx) * W; return line(`M${f(c + (i - 4) * 16)} ${f(y)}L${f(c + (i - 4) * (W / 4))} ${f(base + 30)}`, V("mid2"), 6); });
  const hut = at(W * (R.mid ? 0.86 : R.tall ? 0.18 : 0.56), y + 4, R.tall ? 0.6 : 0.8, `${rect(-46, -52, 92, 54, V("far2"))}${shape("M-66-48L0-96L66-48Z", V("mid2"))}${rect(-12, -34, 24, 36, V("glow"), 3)}`);
  return `${hills({ ...R, base: y }, r)}${rect(0, y, W, base - y + 10, V("mid"))}${rows}${hut}${many(R.tall ? 2 : 6, (i) => { const x = W * (R.tall ? [0.08, 0.92][i] : [0.05, 0.12, 0.62, 0.9, 0.96, 0.49][i]); return palm(x, y + 14, (R.tall ? 130 : 190) * rise(R, x), 0.7, V("leaf2"), 14 - i * 6); })}`;
}
function garden(R: Room, r: () => number) {
  const { W, base, H } = R, tree = (x: number, h: number, s: number, c: string) => `${line(`M${f(x)} ${f(base)}V${f(base - h * 0.6)}M${f(x)} ${f(base - h * 0.35)}l${f(18 * s)} ${f(-24 * s)}`, V("wood2"), 9 * s)}${move("sway", many(6, (i) => dot(x + [-34, 0, 34, -20, 22, 0][i] * s, base - h + [16, -8, 14, -20, -24, 24][i] * s, 30 * s, V(i % 2 ? c : "leaf3"))), x % 5, `${f(x)}px ${f(base)}px`)}`;
  return `${towers({ ...R, seed: R.seed + 3 }, r)}${many(R.tall ? 4 : 10, (i) => { const x = (i + 0.2 + r() * 0.5) * (W / (R.tall ? 4 : 10)); return tree(x, (90 + r() * 70) * (0.5 + 0.6 * rise(R, x)), 0.8 + r() * 0.35, i % 3 ? "leaf" : "leaf2"); })}${line(`M0 ${f(base - 26)}H${W}${many(Math.ceil(W / 22), (i) => `M${i * 22} ${f(base)}v-34`)}`, V("mid2"), 3.5)}${H ? "" : ""}`;
}
const DRAW = { sea, hills, lane, towers, train, market, farm, garden };

/** Sky, sun or moon, clouds or stars, and the place itself, down to the ground. */
export function backdrop(R: Room, o: { sun?: Pt; ground?: boolean } = {}) {
  const { W, H, base } = R, r = rng(R.seed + 11), low = R.light === "night", [sx, sy] = o.sun ?? [W * (R.mid ? 0.79 : R.tall ? 0.24 : 0.55), H * (R.light === "dawn" || R.light === "dusk" ? (R.tall ? 0.36 : 0.46) : 0.17)], sr = R.tall ? 34 : 58;
  const stars = low ? many(R.tall ? 26 : 70, () => { const x = r() * W, y = r() * base * 0.62; return dot(x, y, 0.8 + r() * 1.5, V("paper"), ` opacity="${f(0.35 + r() * 0.5)}"${r() < 0.2 ? ` class="mv blink" style="animation-delay:${f(-r() * 5)}s"` : ""}`); }) : "";
  const moon = `${dot(sx, sy, sr * 1.9, V("orb"), ` opacity=".14"`)}${dot(sx, sy, sr * 1.4, V("orb"), ` opacity=".18"`)}${dot(sx, sy, sr, V("orb"))}${low ? `${dot(sx - sr * 0.25, sy - sr * 0.1, sr * 0.16, V("g"), ` opacity=".28"`)}${dot(sx + sr * 0.3, sy + sr * 0.3, sr * 0.11, V("g"), ` opacity=".28"`)}` : ""}`;
  const air = low ? "" : R.tall ? cloud(W * 0.74, H * 0.11, 0.55, 1) : `${cloud(W * 0.12, H * 0.13, 0.8, 1)}${cloud(W * 0.92, H * 0.1, 0.9, 2)}${cloud(W * 0.4, H * 0.24, 0.55, 3)}${bird(W * 0.47, H * 0.2, 1, 1)}${bird(W * 0.5, H * 0.235, 0.7, 2)}`;
  return `${stars}<g class="sun">${moon}</g>${air}<g class="far">${DRAW[R.place](R, r)}</g>${o.ground === false ? "" : ground(R)}`;
}
/** The ground runs to the foot of the picture; on a phone the words stand on it. */
export const ground = (R: Room) => `${rect(-10, R.base, R.W + 20, R.H - R.base + 40, V("gr"))}${rect(-10, R.base, R.W + 20, 9, V("gr3"))}`;
