import { at, dot, f, line, many, shape, type Pt } from "./kit.ts";
// One jointed figure for every scene, seen from the side and facing right. A pose is a handful of angles, so a pose can turn into the next one.

const V = (k: string) => (k.startsWith("#") ? k : `var(--${k})`), D = Math.PI / 180;
/** Angles are from straight down, forwards is positive: 90 points ahead, 180 points up. `torso` and `head` lean forwards. */
export type Pose = { torso: number; head?: number; arm: Pt; arm2: Pt; leg: Pt; leg2: Pt; foot?: number; foot2?: number };
export type Wear = {
  skin?: string; skin2?: string; top: string; low: string; hair: "short" | "bun" | "plait" | "bob" | "cap" | "wrap" | "turban" | "pony" | "curls" | "bald"; hairc?: string; kit?: "kurta" | "tee" | "saree" | "coat" | "vest" | "apron" | "dupatta"; second?: string; beard?: boolean; specs?: boolean; shoe?: string; child?: boolean; band?: string;
};
export const STAND: Pose = { torso: 0, arm: [8, 14], arm2: [-10, 0], leg: [4, 2], leg2: [-5, -5] };
const mixPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const between = (a: Pose, b: Pose, t: number): Pose => ({ torso: a.torso + (b.torso - a.torso) * t, head: (a.head ?? 0) + ((b.head ?? 0) - (a.head ?? 0)) * t, arm: mixPt(a.arm, b.arm, t), arm2: mixPt(a.arm2, b.arm2, t), leg: mixPt(a.leg, b.leg, t), leg2: mixPt(a.leg2, b.leg2, t), foot: (a.foot ?? 90) + ((b.foot ?? 90) - (a.foot ?? 90)) * t, foot2: (a.foot2 ?? 90) + ((b.foot2 ?? 90) - (a.foot2 ?? 90)) * t });
const go = (p: Pt, deg: number, len: number): Pt => [p[0] + Math.sin(deg * D) * len, p[1] + Math.cos(deg * D) * len];

/** Where the joints are when the hip stands at 0,0. */
export function joints(p: Pose) {
  const hip: Pt = [0, 0], sh = go(hip, 180 - p.torso, 76), ne = go(hip, 180 - p.torso, 92), he = go(ne, 180 - p.torso - (p.head ?? 0), 19);
  const limb = (from: Pt, [a, b]: Pt, l1: number, l2: number): [Pt, Pt] => { const k = go(from, a, l1); return [k, go(k, b, l2)]; };
  const [el, ha] = limb(sh, p.arm, 40, 40), [el2, ha2] = limb(sh, p.arm2, 40, 40), [kn, an] = limb(hip, p.leg, 56, 56), [kn2, an2] = limb(hip, p.leg2, 56, 56);
  return { hip, sh, ne, he, el, ha, el2, ha2, kn, an, kn2, an2, low: Math.max(an[1], an2[1]) + 9 };
}
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`;
/** Holding something: `hand` is drawn at the near hand and `hand2` behind the body at the far one. */
export function figure(p: Pose, w: Wear, o: { hand?: string; hand2?: string; stand?: boolean } = {}) {
  const j = joints(p), skin = V(w.skin ?? "skin"), skin2 = V(w.skin2 ?? "skin2"), hair = V(w.hairc ?? "deep"), top = V(w.top), low = V(w.low), sec = V(w.second ?? "g"), kit = w.kit ?? "tee", long = kit === "kurta" || kit === "coat" || kit === "apron" || kit === "dupatta";
  const shoe = (a: Pt, deg: number) => line(`M${P(a)}L${P(go(a, deg, 17))}`, w.shoe ? V(w.shoe) : skin2, 10);
  const leg = (k: Pt, a: Pt, deg: number, c: string) => `${shoe(go(a, 0, 3), deg)}${line(`M0 0L${P(k)}L${P(a)}`, c, 21)}`;
  const arm = (e: Pt, h: Pt, back: boolean) => `${line(`M${P(j.sh)}L${P(e)}L${P(h)}`, back ? skin2 : skin, 13)}${line(`M${P(j.sh)}L${P(kit === "coat" ? h : [j.sh[0] + (e[0] - j.sh[0]) * 0.8, j.sh[1] + (e[1] - j.sh[1]) * 0.8])}${kit === "coat" ? "" : ""}`, back ? V((w.top.startsWith("#") ? w.top : w.top) as string) : top, 17, back ? ` opacity=".88"` : "")}${dot(h[0], h[1], 8, back ? skin2 : skin)}`;
  // the skirt of a kurta or coat follows the front knee a little
  const hem = (len: number, c: string) => { const a = go([0, 0], (p.leg[0] + p.leg2[0]) / 2, len), s1 = Math.max(p.leg[0], p.leg2[0]), s2 = Math.min(p.leg[0], p.leg2[0]), q1 = go([9, 0], s1, len), q2 = go([-9, 0], s2, len); return shape(`M${f(j.sh[0] * 0.35 - 15)} ${f(j.sh[1] * 0.35)}L${f(j.sh[0] * 0.35 + 15)} ${f(j.sh[1] * 0.35)}L${f(q1[0] + 8)} ${f(q1[1])}Q${P(a)} ${f(q2[0] - 8)} ${f(q2[1])}Z`, c); };
  const body = `${line(`M0 -3L${P(go([0, 0], 180 - p.torso, 66))}`, kit === "apron" ? top : top, 35)}${kit === "saree" ? "" : ""}`;
  const saree = kit === "saree" ? (() => { const g = Math.max(j.an[1], j.an2[1]), xs = [j.an[0], j.an2[0], j.kn[0], j.kn2[0]], a = Math.min(...xs) - 17, b = Math.max(...xs) + 17; return `${shape(`M-18 -16L18 -16C24 ${f(g * 0.4)} ${f(b)} ${f(g * 0.6)} ${f(b)} ${f(g)}H${f(a)}C${f(a)} ${f(g * 0.6)} -24 ${f(g * 0.4)} -18 -16Z`, low)}${line(`M${f(a + 3)} ${f(g - 3)}H${f(b - 3)}`, sec, 6)}${line(`M2 -10L${f(b * 0.5)} ${f(g - 12)}M-6 -8L${f(b * 0.1)} ${f(g - 12)}`, sec, 2, ` opacity=".5"`)}`; })() : "";
  const drape = kit === "saree" ? `${shape(`M${f(j.sh[0] - 15)} ${f(j.sh[1] - 6)}L${f(j.sh[0] + 6)} ${f(j.sh[1] - 9)}L20 -10L-14 6Z`, low)}${shape(`M${f(j.sh[0] - 16)} ${f(j.sh[1] - 4)}C${f(j.sh[0] - 34)} ${f(j.sh[1] + 40)} -36 0 -30 34L-14 30C-18 0 -12 -30 ${f(j.sh[0] - 2)} ${f(j.sh[1])}Z`, low)}${line(`M-30 33L-14 29`, sec, 5)}` : kit === "dupatta" ? line(`M${f(j.sh[0] + 10)} ${f(j.sh[1] + 2)}Q${f(j.sh[0] - 6)} ${f(j.sh[1] + 16)} ${f(j.sh[0] - 14)} ${f(j.sh[1] + 2)}Q${f(j.sh[0] - 30)} ${f(j.sh[1] + 40)} ${f(j.sh[0] - 26)} ${f(j.sh[1] + 86)}`, sec, 9) : kit === "vest" ? line(`M0 -4L${P(go([0, 0], 180 - p.torso, 60))}`, sec, 25) : kit === "apron" ? shape(`M${f(j.sh[0] * 0.8 + 4)} ${f(j.sh[1] * 0.8)}L${f(j.sh[0] * 0.8 + 18)} ${f(j.sh[1] * 0.8 + 2)}L${f(20)} -6L26 52L4 54L2 -6Z`, sec) : kit === "coat" ? line(`M${f(j.sh[0] + 9)} ${f(j.sh[1] + 6)}Q12 -30 14 34`, sec, 2.5) : "";
  const H = j.he, tilt = p.torso + (p.head ?? 0), hd = headOf(w, skin, skin2, hair, sec);
  const art = `${o.hand2 ? at(j.ha2[0], j.ha2[1], 1, o.hand2) : ""}${arm(j.el2, j.ha2, true)}${saree ? "" : `<g style="filter:brightness(.88)">${leg(j.kn2, j.an2, p.foot2 ?? 90, low)}</g>${leg(j.kn, j.an, p.foot ?? 90, low)}`}${saree}${long ? hem(kit === "coat" ? 62 : 46, top) : ""}${body}${line(`M${P(j.sh)}L${P(H)}`, skin2, 13)}${drape}${at(H[0], H[1], 1, hd, tilt)}${o.hand ? at(j.ha[0], j.ha[1], 1, o.hand) : ""}${arm(j.el, j.ha, false)}`;
  const k = w.child ? 0.68 : 1;
  return k === 1 ? art : `<g transform="scale(${k})">${art}</g>`;
}
/** A head in profile, 0,0 at its middle. */
function headOf(w: Wear, skin: string, skin2: string, hair: string, sec: string) {
  const face = `<path d="M-17-6C-17-22 14-24 17-8 18-3 17-1 18 1L23 7C24 9 22 10 19 10 20 14 19 21 12 22 2 24-10 20-14 8Z" fill="${skin}"/>${dot(11, 11, 4.4, "#e8604c", ` opacity=".26"`)}${dot(13, 0, 2.3, V("deep"))}${line("M12 16q3 1 5-1", V("deep"), 1.9)}${line("M8-6q4-3 8-1", hair, 2.2)}`;
  const ear = `${dot(-3, 5, 4.6, skin2)}`;
  const cap = "M-19 6C-25-14-12-29 3-28 16-28 22-18 19-10 12-15 4-14-1-10-3-4-6 0-7 6-10 14-16 14-19 6Z";
  const H: Record<Wear["hair"], string> = {
    short: shape("M-18 2C-23-16-11-28 3-27 15-27 21-18 19-10 11-13 3-13-3-10-5-5-7-1-9 4-13 8-17 7-18 2Z", hair), curls: many(11, (i) => dot([-17, -19, -14, -6, 3, 11, 17, -12, -3, 6, 13][i], [6, -5, -15, -22, -25, -22, -14, -4, -13, -15, -13][i], 8, hair)), bob: shape("M-20 20C-27-10-14-29 4-28 17-28 22-18 19-9 11-14 3-13-1-9-2 2-3 12-6 22-11 26-17 25-20 20Z", hair),
    bun: `${dot(-24, 3, 11, hair)}${dot(-24, 3, 5, V("lit"))}${shape(cap, hair)}`, pony: `${shape("M-18-8C-38-14-46 14-34 40-30 24-24 12-14 4Z", hair)}${shape(cap, hair)}${dot(-19, -4, 4, sec)}`, plait: `${many(6, (i) => `<ellipse cx="${-22 - (i % 2) * 5 - i * 1.5}" cy="${8 + i * 13}" rx="8" ry="9" fill="${i % 2 ? V("deep2") : hair}"/>`)}${line("M-30 86l-3 12M-32 86l2 13", sec, 5)}${shape(cap, hair)}`,
    cap: `${shape("M-18 3C-22-10-16-14-10-14L10-13C5-8-5-6-9 3-13 8-17 8-18 3Z", hair)}${shape("M-19-8C-20-28 16-32 19-11Z", sec)}${line("M10-11h20", sec, 5)}`, turban: `${shape("M-21-4C-30-26-6-38 6-34 24-34 26-14 19-8 8-14-6-12-21-4Z", sec)}${line("M-20-8C-8-22 10-24 21-14M-16-20C-4-30 12-32 20-24", V("paper"), 2.4, ` opacity=".6"`)}`,
    wrap: `${shape("M19-17C16-35-23-36-24-8-24 8-20 18-27 38-10 46 12 44 24 34 24 24 20 14 13 11 5 10 1 2 1-6 2-14 9-17 19-17Z", sec)}${line("M-1-6C-4 8 2 16 14 22M-15 2C-15 16-14 24-20 34", V("deep"), 1.8, ` opacity=".3"`)}${line("M18-17C9-17 1-14 0-6 0 3 5 10 13 11", V("paper"), 2, ` opacity=".55"`)}`, bald: line("M-15 8q-5-6-4-12", hair, 6),
  };
  const veil = w.hair === "wrap";
  return `${w.hair === "plait" || w.hair === "bun" || w.hair === "pony" ? "" : ""}${face}${veil ? "" : ear}${H[w.hair]}${w.beard ? shape("M-8 8C-6 24 6 32 16 27 21 24 20 18 19 16 14 19 10 18 7 14 3 12-2 12-8 8Z", hair) : ""}${w.specs ? `${line("M7 1a5 5 0 1 0 10 0a5 5 0 1 0-10 0M7 0L-4 2", V("paper"), 2)}` : ""}${w.band ? line("M-19-8Q0-16 19-10", V(w.band), 6) : ""}${dot(-3, 11, 2, V("g"), w.hair === "bun" || w.hair === "plait" ? "" : ` opacity="0"`)}`;
}
/** People for the background, picked by a number, so that two sites don't show the same crowd. */
export const CAST: Wear[] = [
  { top: "a", low: "deep2", hair: "short", kit: "kurta", second: "g" }, { top: "b", low: "b", hair: "bun", kit: "saree", second: "g", hairc: "deep" }, { top: "paper", low: "leaf", hair: "plait", kit: "dupatta", second: "a" }, { top: "g", low: "deep", hair: "curls", kit: "tee", second: "a" },
  { top: "leaf", low: "paper", hair: "turban", kit: "kurta", second: "b", beard: true }, { top: "a", low: "deep2", hair: "wrap", kit: "kurta", second: "b" }, { top: "paper", low: "deep", hair: "bald", kit: "kurta", second: "g", hairc: "#d8d4d0", specs: true }, { top: "b", low: "deep", hair: "bob", kit: "tee", second: "a", specs: true },
];
/** The same for children: no beards, no grey hair. */
export const KIDS: Wear[] = [{ top: "g", low: "deep2", hair: "short", child: true }, { top: "a", low: "leaf", hair: "plait", kit: "kurta", second: "g", child: true }, { top: "paper", low: "deep2", hair: "curls", child: true }, { top: "leaf", low: "deep", hair: "pony", second: "b", child: true, specs: true }];
/** A figure standing on y. */
export const stand = (x: number, y: number, k: number, p: Pose, w: Wear, flip = false, more: { hand?: string; hand2?: string } = {}) => { const s = w.child ? 0.68 : 1; return at(x, y - joints(p).low * s * k, k, flip ? `<g transform="scale(-1 1)">${figure(p, w, more)}</g>` : figure(p, w, more)); };
