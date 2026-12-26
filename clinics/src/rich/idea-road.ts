import { at, dot, f, lerp, line, many, move, rect, rng, shape, type Pt, type Room } from "./kit.ts";
import { CAST, figure, KIDS, stand, type Pose, type Wear } from "./people.ts";
import { dog, EMBLEM, flower, GOODS, parcel, pot } from "./things.ts";
import { backdrop, ground, palm } from "./places.ts";
import type { Idea } from "./ideas.ts";
const V = (k: string) => (k.startsWith("#") ? k : `var(--${k})`), D = Math.PI / 180;
// Everything about the bicycle is measured from the rear hub at 0,0; the front hub is at 150,0.
const HUB = 150, WHEEL = 47, SEAT: Pt = [34, -108], CRANK: Pt = [62, 4], BAR: Pt = [124, -112];
/** What is tied on behind: this is the part that says what the business does. */
export const LOAD: Record<string, (r: () => number) => string> = {
  parcels: () => `${parcel(-18, -58, 74)}${parcel(-26, -112, 52, V("b"), "deep2")}${parcel(10, -112, 28, V("g"), "a")}`, tiffin: () => many(3, (i) => at(-52 + i * 34, -58, 1, `${many(3, (j) => rect(-14, -22 - j * 21, 28, 19, V(j % 2 ? "metal2" : "metal"), 4))}${line("M-10-66q10-16 20 0", V("metal2"), 4)}${line("M-15-62V-2M15-62V-2", V("metal2"), 3)}`)), books: (r) => `${rect(-60, -62, 88, 6, V("wood2"))}${GOODS.books(-58, -62, 86, 74, r)}${line("M-60-86Q-16-96 30-86", V("a"), 4)}`,
  tools: () => `${rect(-58, -98, 82, 42, V("a"), 6)}${rect(-58, -84, 82, 6, V("a2"))}${line("M-34-98q17-24 34 0", V("deep2"), 6)}${rect(-25, -88, 16, 13, V("g"), 2)}${line("M-52-100L-66-146M14-100L28-150", V("wood"), 7)}${rect(12, -164, 34, 15, V("metal2"), 3)}${line("M-74-154a12 12 0 1 0 16 0", V("metal2"), 6)}`, cloth: () => many(6, (i) => rect(-62, -70 - i * 14, 92 - (i % 3) * 8, 12, V(["a", "g", "leaf", "b", "paper", "a"][i]), 5)), camera: () => `${rect(-56, -104, 74, 46, V("deep"), 8)}${rect(-34, -114, 30, 12, V("deep"), 4)}${dot(-19, -81, 18, V("metal"))}${dot(-19, -81, 11, V("sk1"))}${rect(4, -98, 9, 7, V("g"), 2)}${line("M-50-112L-40-182M-30-116L-40-182-14-114", V("deep2"), 5)}`,
  flowers: () => `${shape("M-60-92H26L16-56H-50Z", V("wood"))}${line("M-58-80H22M-54-68H18", V("wood2"), 3)}${many(17, (i) => flower(-54 + (i % 6) * 15 + (i % 2) * 4, -100 - Math.floor(i / 6) * 17 - (i % 3) * 3, 0.92, ["a", "g", "b", "paper"][i % 4]))}`, music: () => `${at(-20, -58, 1, `${shape("M-30 0C-52-4-50-44-26-48-34-66-20-82 0-82S34-66 26-48C50-44 52-4 30 0Z", V("b"))}${dot(0, -36, 12, V("deep"))}${rect(-6, -150, 12, 78, V("wood2"))}${rect(-10, -166, 20, 18, V("deep"), 3)}${line("M-3-150V-14M3-150V-14", V("paper"), 1.4)}`, -14)}`, paint: () => `${many(3, (i) => at(-46 + i * 30, -58, 1, `${rect(-13, -30, 26, 30, V("metal"), 3)}${rect(-13, -30, 26, 8, V(["a", "g", "leaf"][i]))}`))}${line("M-70-96L40-128M-66-82L44-114", V("wood"), 6)}${line(many(6, (i) => `M${-62 + i * 18} ${-98 - i * 5}l4 14`), V("wood"), 5)}`, plants: () => `${rect(-60, -64, 86, 8, V("wood2"))}${pot(-44, -62, 78, 0)}${pot(-14, -62, 92, 1)}${pot(14, -62, 70, 2)}`,
};
const SIGN: Record<string, string> = { parcels: "star", tiffin: "cup", books: "book", tools: "star", cloth: "scissors", camera: "star", flowers: "leaf", music: "music", paint: "brush", plants: "leaf" };
/** Both feet stay on the pedals: each knee is worked out from hip and pedal. */
function legs(a: number): { leg: Pt; leg2: Pt } {
  const one = (q: number): Pt => { const px = CRANK[0] + Math.cos(q) * 17 - SEAT[0], py = CRANK[1] + Math.sin(q) * 17 - 8 - SEAT[1], d = Math.min(111.5, Math.hypot(px, py)), base = Math.atan2(px, py), bend = Math.acos(d / 112); return [(base + bend) / D, (base - bend) / D]; };
  return { leg: one(a), leg2: one(a + Math.PI) };
}
const wheel = (x: number, a: number) => `${dot(x, 0, WHEEL, "none", ` stroke="${V("deep")}" stroke-width="7"`)}${dot(x, 0, WHEEL - 6, "none", ` stroke="${V("metal")}" stroke-width="2.500"`)}<g transform="rotate(${f((a / D) % 360)} ${x} 0)">${line(many(6, (i) => { const q = (i * Math.PI) / 6; return `M${f(x - Math.cos(q) * 40)} ${f(-Math.sin(q) * 40)}L${f(x + Math.cos(q) * 40)} ${f(Math.sin(q) * 40)}`; }), V("metal2"), 1.7)}</g>${dot(x, 0, 6, V("deep2"))}`;
export function bicycle(cast: string, a: number, w: Wear, seed = 3) {
  const p: Pose = { torso: 30, head: -26, arm: [42, 50], arm2: [38, 48], ...legs(a), foot: 84, foot2: 84 }, load = (LOAD[cast] ?? LOAD.parcels)(rng(seed));
  return `${wheel(0, a * 0.5)}${wheel(HUB, a * 0.5)}${line(`M${CRANK[0]} ${CRANK[1]}L${CRANK[0] - Math.cos(a) * 17} ${CRANK[1] - Math.sin(a) * 17}`, V("metal2"), 5)}${line(`M-54-52H40M-40-52L0 0M22-52L0 0`, V("metal2"), 5)}${load}${line(`M0 0L${CRANK[0]} ${CRANK[1]}L${SEAT[0] - 2} ${SEAT[1] + 14}L0 0M${SEAT[0] + 6} -78L118-86M${CRANK[0]} ${CRANK[1]}L120-74M${HUB} 0L116-98L112-116M112-116h20`, V("a"), 7)}${line(`M${SEAT[0] - 18} ${SEAT[1] + 13}h32`, V("deep"), 9)}${dot(CRANK[0], CRANK[1], 11, "none", ` stroke="${V("deep")}" stroke-width="4"`)}${at(SEAT[0], SEAT[1], 1, figure(p, w))}${line(`M${CRANK[0]} ${CRANK[1]}L${f(CRANK[0] + Math.cos(a) * 17)} ${f(CRANK[1] + Math.sin(a) * 17)}M${f(CRANK[0] + Math.cos(a) * 17 - 7)} ${f(CRANK[1] + Math.sin(a) * 17)}h15`, V("deep"), 5)}${dot(BAR[0] + 4, BAR[1] + 22, 8, V("g"))}`;
}
/** The yellow-topped stones that count the way along an Indian road. */
export const stone = (s: number, i: number, sign = "") => at(0, 0, s, `${shape("M-28 0V-52C-28-86 28-86 28-52V0Z", V("paper"))}${shape("M-28-40V-52C-28-86 28-86 28-52V-40Z", V(["g", "leaf", "b"][i % 3]))}${line("M-18-12H18M-18-24H18", V("metal2"), 4)}${sign ? at(0, -56, 0.55, EMBLEM[sign](V("deep"))) : ""}`);
const spot = (R: Room) => ({ k: R.k * (R.tall ? 1.02 : 1.42), x: R.cx * R.W - (R.tall ? 74 : R.mid ? 90 : 64) * R.k });
const rider = (R: Room): Wear => { const w = CAST[[0, 2, 7, 3, 5][R.seed % 5]]; return { ...w, kit: w.kit === "dupatta" ? "dupatta" : "tee", second: w.second, shoe: "deep" }; };
export const road: Idea = {
  id: "road", name: "On the road to you", line: "A bicycle carries what you do through your part of town. The road runs down the page, with a milestone at each part.", casts: { parcels: "deliveries, gifts, any other business", tiffin: "tiffin, home food", books: "tuition at home, books, library", tools: "repairs and services at home", cloth: "tailor, clothes, laundry", camera: "photographer, video, events", flowers: "florist, decorator, weddings", music: "music, entertainment, classes", paint: "painter, artist, printing", plants: "nursery, garden, farm produce" },
  scene(R) {
    const { base, W, H } = R, { k, x } = spot(R), r = rng(R.seed + 4), hy = base - (WHEEL + 3) * k;
    const way = `${rect(-10, base - 14, W + 20, H - base + 60, V("deep2"))}${rect(-10, base - 14, W + 20, 6, V("paper"), 0, ` opacity=".5"`)}<g class="mv lane">${many(Math.ceil(W / 130) + 2, (i) => rect(i * 130 - 130, base + (H - base) * 0.42, 66, 7, V("g"), 3))}</g>`;
    const side = R.tall ? "" : `${palm(x + 336 * R.k, base - 10, 400 * R.k, 1.2, V("leaf2"), -24)}${palm(x - 330 * R.k, base - 10, 230 * R.k, 0.8, V("leaf2"), 22)}${stand(x + 330 * R.k, base - 8, R.k * 1.14, { torso: -3, arm: [146, 158], arm2: [-10, 4], leg: [6, 2], leg2: [-8, -6] }, KIDS[Math.floor(r() * 4)], true)}`;
    return `${backdrop(R, { ground: false })}${ground(R)}${side}${way}${at(x + (R.tall ? 236 : 246) * R.k * (R.tall ? 0.96 : 1), base - 12, k * (R.tall ? 0.62 : 0.74), stone(1, R.seed, SIGN[R.cast] ?? "star"))}${R.tall ? "" : `<g class="mv trot">${dog(x - 168 * k, base - 6, k * 0.82, R.seed % 2 ? "wood" : "paper2")}</g>`}<g data-b="1" class="tapme">${at(x, hy, k, bicycle(R.cast, 0.6, rider(R), R.seed))}</g>`;
  },
  live(el, R, t, wind) { const g = el.querySelector(`[data-b="1"]`), { k, x } = spot(R); if (g) g.innerHTML = at(x + Math.sin(t * 0.5) * 14 * k, R.base - (WHEEL + 3) * k + Math.sin(t * 5) * 0.8, k, bicycle(R.cast, t * 2.6 * (0.7 + 0.3 * wind), rider(R), R.seed)); },
  tap: { en: "Tap the bicycle", mr: "सायकलवर टॅप करा", hi: "साइकिल पर टैप करें" },
  mark: (i, c) => at(0, 18, 0.46, stone(1, i, SIGN[c] ?? "star")),
  wire: (len) => `${line(`M0 0H${len}`, V("deep2"), 30)}${line(`M8 0H${len}`, V("g"), 4, ` stroke-dasharray="24 22"`)}`,
  grow(t, c) { const n = 1 + Math.round(t * 2), L = LOAD[c] ?? LOAD.parcels; return `${rect(10, 384, 380, 10, V("deep2"), 5)}${n === 1 ? at(206, 440, 1.35, L(rng(2))) : n === 2 ? `${at(140, 442, 1.2, L(rng(2)))}${at(290, 442, 1.2, L(rng(8)))}` : `${at(118, 436, 1.02, L(rng(2)))}${at(226, 436, 1.02, L(rng(8)))}${at(334, 436, 1.02, L(rng(5)))}${at(172, 312, 1, L(rng(11)))}`}`; },
};
export const _m = [lerp, move];
