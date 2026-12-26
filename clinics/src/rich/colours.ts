import { clamp, type Light } from "./kit.ts";
// Fourteen families of colour, each picked by hand. Everything else (skies, night, shades, the ink on each field) is worked out from them, and a test checks that every pair of ink and ground can be read.

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lab = (h: string): RGB => { const [r, g, b] = hex(h).map(lin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const unlab = ([L, a, b]: RGB) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return "#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(clamp(gam(clamp(c))) * 255).toString(16).padStart(2, "0")).join(""); };
export const mix = (a: string, b: string, t: number) => { const x = lab(a), y = lab(b); return unlab(x.map((v, i) => v + (y[i] - v) * t) as RGB); };
/** The same colour, lighter or darker. */
export const lum = (h: string, d: number) => { const x = lab(h); return unlab([clamp(x[0] + d), x[1], x[2]]); };
const bright = (h: string) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [bright(a), bright(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const inkOn = (ground: string, dark: string, light: string) => (contrast(dark, ground) >= contrast(light, ground) ? dark : light);

export type Family = { name: string; mood: string; sky: [string, string]; far: string; ground: string; a: string; b: string; gold: string; deep: string; leaf: string; fields: [string, string, string, string] };
export const FAMILIES = {
  aboli: { name: "Aboli", mood: "coral flowers on sea green, playful and warm", sky: ["#8fd6cc", "#fff0c4"], far: "#8ccab9", ground: "#1f7a5c", a: "#d81e5b", b: "#ff8552", gold: "#ffc23d", deep: "#2a0f26", leaf: "#2c8a58", fields: ["#ff9d78", "#ffcf4d", "#a9e2d5", "#ffd9e4"] },
  neel: { name: "Neel", mood: "indigo dye and marigold, sure and bright", sky: ["#8fb8f2", "#e3efff"], far: "#94b0e4", ground: "#2b3f9e", a: "#ee5a24", b: "#ffb21a", gold: "#ffd24a", deep: "#131a4d", leaf: "#2f8f6b", fields: ["#ffc94d", "#c9d8ff", "#ffb79c", "#b9ecdc"] },
  kesar: { name: "Kesar", mood: "saffron, milk and pista, festive", sky: ["#ffd07a", "#fff3d2"], far: "#f3b978", ground: "#c2451c", a: "#0f7a6c", b: "#f2622e", gold: "#ffd84d", deep: "#40130a", leaf: "#4f8a2e", fields: ["#bfe3c0", "#ffb65c", "#ffe9a8", "#ffc7b3"] },
  jamun: { name: "Jamun", mood: "deep purple fruit with lime, bold and young", sky: ["#c9b0f5", "#ffe1ee"], far: "#b79be4", ground: "#5b2a86", a: "#d92f7c", b: "#a5cf2c", gold: "#ffd447", deep: "#260b40", leaf: "#4b9b4e", fields: ["#dcef8f", "#f7b6d8", "#d9c9ff", "#ffd98a"] },
  peepal: { name: "Peepal", mood: "new leaves and sky, calm and healthy", sky: ["#a7dcf0", "#eefbe6"], far: "#9bcfae", ground: "#2d7d3f", a: "#1c6fb0", b: "#f29b1d", gold: "#ffd451", deep: "#0f2f22", leaf: "#3d9b48", fields: ["#cdeeb4", "#ffe28a", "#bfe3f7", "#ffd0b5"] },
  rani: { name: "Rani", mood: "rani pink and leaf green, joyful", sky: ["#ffb7d2", "#fff0d8"], far: "#f39bbd", ground: "#b3165a", a: "#0b7f63", b: "#ff7a1f", gold: "#ffd23f", deep: "#3f0422", leaf: "#1f8f5a", fields: ["#ffd23f", "#ffc2da", "#b5e6cf", "#ffbf8f"] },
  barkha: { name: "Barkha", mood: "monsoon slate and wet green with one yellow umbrella, quiet", sky: ["#93acb8", "#dfeae4"], far: "#8aa6a8", ground: "#2f5f52", a: "#c23b22", b: "#ffc400", gold: "#ffd84a", deep: "#142a30", leaf: "#3f8d56", fields: ["#ffe16a", "#bcd8d6", "#d3e6a8", "#f5bfa6"] },
  sindoor: { name: "Sindoor", mood: "vermilion and river blue, strong", sky: ["#9fdbe6", "#f3fbf4"], far: "#87c6cf", ground: "#0e6473", a: "#d6281b", b: "#ffab2e", gold: "#ffcf40", deep: "#0a2b38", leaf: "#2e8b62", fields: ["#ff9f80", "#a8e3e8", "#ffd873", "#d4eec4"] },
  mogra: { name: "Mogra", mood: "white flowers, leaf and brass, gentle and clean", sky: ["#cfeee0", "#fbfdf2"], far: "#a9d3bf", ground: "#2f6b52", a: "#b0246a", b: "#e6a21c", gold: "#f6cc4c", deep: "#12362b", leaf: "#358a57", fields: ["#dff3d2", "#ffe39a", "#f9cfe0", "#c3e8e2"] },
  kokum: { name: "Kokum", mood: "dark red fruit, coconut and sea, coastal", sky: ["#9ad9e8", "#ffeede"], far: "#8bbfce", ground: "#7a1733", a: "#c81d4e", b: "#12a0a0", gold: "#ffcb52", deep: "#33060f", leaf: "#2d8c62", fields: ["#ffc0a8", "#aee6e2", "#ffe08c", "#f7b7c6"] },
  tamba: { name: "Tamba", mood: "copper pots, chilli and mint, homely", sky: ["#ffc6a0", "#fff1dc"], far: "#e7a783", ground: "#8a3a1a", a: "#1b7f5c", b: "#ef4b2b", gold: "#ffcb47", deep: "#35130a", leaf: "#4b8c3b", fields: ["#a9e0c4", "#ffb48a", "#ffdf87", "#ffcbc0"] },
  samudra: { name: "Samudra", mood: "sea blue with a red sail, open and fresh", sky: ["#7cc8f5", "#eaf8ff"], far: "#83b9e3", ground: "#0c5aa6", a: "#d92823", b: "#ffc02e", gold: "#ffdb57", deep: "#06264a", leaf: "#26936c", fields: ["#ffd65a", "#b5e2fb", "#ffbcb0", "#c5efd9"] },
  haldi: { name: "Haldi", mood: "turmeric yellow and ink, loud and simple", sky: ["#ffe06b", "#fff6cf"], far: "#f2c24f", ground: "#20306b", a: "#d3204a", b: "#1a8fd1", gold: "#ffd83a", deep: "#141b45", leaf: "#3a8f4d", fields: ["#a9dcf7", "#ffc93b", "#ffb8c4", "#d5ec9c"] },
  chandni: { name: "Chandni", mood: "moonlit lilac, silver and rose, soft and grown-up", sky: ["#bcc6f2", "#f7ecf8"], far: "#a8b2df", ground: "#474a8f", a: "#b52a64", b: "#f0a23a", gold: "#ffd98a", deep: "#1d1b45", leaf: "#4d8f77", fields: ["#e0d6ff", "#ffd1c2", "#ffe5a3", "#c5e4ec"] },
} satisfies Record<string, Family>;
export type FamilyId = keyof typeof FAMILIES;
export const FAMILY_IDS = Object.keys(FAMILIES) as FamilyId[];

const SKY: Record<Light, [string, string, number]> = { dawn: ["#ffcfd6", "#ffd9a0", 0.24], day: ["#ffffff", "#ffffff", 0], dusk: ["#b195e2", "#ffb07a", 0.62], night: ["#0d1446", "#3a4a94", 0.72] };
export const SKINS: [string, string][] = [["#b9704c", "#96543a"], ["#8a5236", "#6c3d27"], ["#cf9166", "#ad7049"], ["#6f3f2a", "#54301f"]];

/** Every colour a page and its drawings use. `dark` is the page for someone whose phone is set to dark, or a design made for the evening. */
export function tokens(id: FamilyId, light: Light, dark: boolean, seed = 0): Record<string, string> {
  const F: Family = FAMILIES[id], L: Light = dark && light !== "dusk" ? "night" : light, [t, b, k] = SKY[L], low = L === "night" || L === "dusk";
  const base1 = L === "night" ? mix(F.deep, F.sky[0], 0.18) : F.sky[0], base2 = L === "night" ? mix(F.deep, F.sky[1], 0.34) : F.sky[1];
  const sk1 = mix(base1, t, L === "night" ? 0.42 : k), sk2 = mix(base2, b, L === "night" ? 0.42 : L === "dawn" ? 0.62 : k);
  const veil = L === "night" ? mix(F.deep, "#0c1440", 0.5) : L === "dusk" ? mix(F.deep, "#5a3a86", 0.5) : "#ffffff", v = L === "night" ? 0.74 : L === "dusk" ? 0.56 : 0;
  const under = (c: string, much = v) => (much ? (L === "night" ? mix(mix(c, veil, much), "#1a2560", 0.32) : mix(c, veil, much)) : c);
  const far = L === "dusk" ? mix(F.far, "#c79fdc", 0.5) : L !== "night" ? mix(F.far, sk2, 0.28) : under(F.far), mid = L === "day" || L === "dawn" ? mix(F.far, F.ground, 0.3) : under(mix(F.far, F.ground, 0.3)), gr = under(F.ground, v * 0.72);
  const [skin, skin2] = SKINS[seed % SKINS.length], dim = L === "night" ? 0.16 : 0;
  const paper = "#fffdf6", bg = dark ? mix(F.deep, "#0c0c16", 0.45) : "#ffffff", tx = dark ? "#fdf4ec" : F.deep;
  const o: Record<string, string> = {
    sk1, sk2, orb: L === "night" ? "#fdf0c4" : L === "dusk" ? "#ffd27a" : L === "dawn" ? "#ffe08a" : F.gold, far, far2: lum(far, L === "night" ? 0.05 : -0.05), mid, mid2: lum(mid, low ? 0.05 : -0.055), gr, gr2: lum(gr, -0.06), gr3: lum(gr, 0.07), glow: low ? "#ffd873" : mix("#fff6d2", far, 0.2),
    a: F.a, a2: lum(F.a, -0.1), ak: inkOn(F.a, F.deep, "#ffffff"), b: F.b, b2: lum(F.b, -0.1), bk: inkOn(F.b, F.deep, "#ffffff"), g: F.gold, g2: lum(F.gold, -0.14), deep: F.deep, deep2: lum(F.deep, 0.1), lit: lum(F.deep, 0.24), paper, paper2: mix(paper, F.far, 0.3),
    skin: mix(skin, F.deep, dim), skin2: mix(skin2, F.deep, dim), leaf: mix(F.leaf, F.deep, dim * 1.8), leaf2: mix(lum(F.leaf, -0.1), F.deep, dim * 1.8), leaf3: mix(lum(F.leaf, 0.12), F.deep, dim * 1.8), wood: mix("#a9643a", F.deep, dim), wood2: mix("#7c4325", F.deep, dim), metal: mix("#c4ced6", F.deep, dim), metal2: mix("#8b99a5", F.deep, dim),
    bg, tx, soft: mix(tx, bg, 0.32), line: mix(tx, bg, 0.82),
  };
  /** Ink for a small drawing that stands straight on a section: dark on light ground, light on dark. */
  o.mk = dark ? mix(paper, F.deep, 0.18) : lum(F.deep, 0.06);
  o.henna = seed % 2 ? "#ffdcb0" : mix("#7a2413", F.deep, dim);
  o.say = inkOn(mix(sk1, sk2, 0.5), F.deep, "#fffaf0");
  F.fields.forEach((c, i) => { const g = dark ? mix(c, F.deep, 0.74) : c; o[`f${i}`] = g; o[`f${i}k`] = inkOn(g, F.deep, "#fdf4ec"); });
  o.dk = mix(F.deep, "#000000", 0.08); o.dkk = "#fdf4ec"; o.btn = dark ? F.gold : F.deep; o.btnk = dark ? F.deep : "#ffffff"; o.grk = inkOn(gr, F.deep, "#fffaf0");
  return o;
}
export const css = (t: Record<string, string>) => Object.entries(t).map(([k, v]) => `--${k}:${v}`).join(";");
