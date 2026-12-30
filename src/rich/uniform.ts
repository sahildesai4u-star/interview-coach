import { many } from "./kit.ts";
import type { TradeId } from "../lib/types.ts";
// What hangs on the hook of someone who works here: a white coat, an apron, a tool bag. It stands in for a person until there is a
// photo of them, so nobody is drawn as someone they are not. Box of 300 by 320. The letter goes on the patch, which each drawing leaves free.

const V = (k: string) => (k.startsWith("#") ? k : `var(--${k})`);
const P = (d: string, c: string, more = "") => `<path d="${d}" fill="${V(c)}"${more}/>`;
const L = (d: string, c: string, w = 4, more = "") => `<path d="${d}" fill="none" stroke="${V(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const C = (x: number, y: number, r: number, c: string, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${V(c)}"${more}/>`;
const R = (x: number, y: number, w: number, h: number, c: string, rx = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${V(c)}"${rx ? ` rx="${rx}"` : ""}${more}/>`;
const soft = ` opacity=".3"`, faint = ` opacity=".13"`;
/** The rail with its hooks. */
const rail = (hooks: number[]) => `${R(-10, 26, 320, 13, "wood", 3)}${R(-10, 35, 320, 4, "wood2")}${hooks.map((x) => `${L(`M${x} 34v14q0 9 9 9`, "metal2", 5)}${C(x, 33, 5, "g")}`).join("")}`;
const hanger = `${L("M150 48q0-13 11-13M150 48v8L88 88h124L150 56", "wood2", 6)}`;
const apron = (c: string, c2: string, patch: string) => `${L("M116 104C118 62 182 62 184 104", c2, 8)}${P("M112 102h76q3 34 42 46l-8 142q-72 16-144 0L70 148q39-12 42-46Z", c)}${P("M188 102q3 34 42 46l-8 142q-20 5-42 7 14-90 8-195Z", c2, soft)}${L("M70 150Q40 168 34 214M230 150q30 18 36 64", c2, 7)}${R(100, 214, 100, 52, c2, 8)}${L("M150 214v52", c, 3)}${R(112, 122, 76, 70, patch, 10)}${L("M117 127h66v60h-66Z", c, 2, ` stroke-dasharray="4 5"`)}`;

export type Uniform = { art: string; x: number; y: number; size: number; ink: string };
const U: Record<TradeId, (i: number) => Uniform> = {
  clinic: (i) => ({ x: 107, y: 196, size: 40, ink: i % 2 ? "a" : "deep", art: `${rail([44, 256])}${hanger}
${P("M118 66L70 92 40 236l34 10 8-44v100h136V202l8 44 34-10-30-144-48-26-32 40Z", "paper")}${P("M182 66l48 26 30 144-34 10-8-44v100h-34q12-120-2-236Z", "deep", faint)}${P("M118 66l32 108 32-108-18-8h-28Z", i % 2 ? "b" : "sk1")}${P("M118 66l32 112-30-26-22-60ZM182 66l-32 112 30-26 22-60Z", "paper2")}${L("M150 178v124M82 202l4-54M218 202l-4-54", "deep", 2.6, ` opacity=".35"`)}${C(142, 212, 3.4, "deep")}${C(142, 244, 3.4, "deep")}${C(142, 276, 3.4, "deep")}
${R(84, 170, 46, 36, "sk1", 5)}${R(172, 222, 40, 46, "paper2", 4)}${R(180, 208, 6, 24, "a", 2)}${R(190, 212, 6, 20, "g", 2)}
${L("M126 70C104 124 118 150 122 166M174 70c22 54 10 78 4 92-4 20 14 26 18 12", "deep", 7)}${L("M122 164v10", "metal2", 7)}${C(196, 172, 13, "metal2")}${C(196, 172, 7, "paper")}` }),
  salon: (i) => ({ x: 150, y: 160, size: 58, ink: "deep", art: `${rail([44, 256])}${apron(i % 2 ? "b" : "a", i % 2 ? "b2" : "a2", "paper")}
${R(108, 182, 8, 54, "g", 3)}${many(6, (j) => R(98, 186 + j * 7, 12, 4, "g", 1))}<g class="snip">${L("M172 236l16-52M188 236l-16-52", "metal", 7)}${L("M168 236a10 10 0 1 0 .1 0M192 236a10 10 0 1 0 .1 0", "deep", 5)}</g>${R(100, 226, 100, 40, i % 2 ? "b2" : "a2", 8)}
${L("M256 56v60", "deep", 3)}${C(256, 146, 32, "wood")}${C(256, 146, 25, "sk1")}${L("M240 150l22-22", "paper", 5, soft)}` }),
  classes: (i) => ({ x: 150, y: 138, size: 92, ink: "paper", art: `${L("M150 12L70 54M150 12l80 42", "deep2", 4)}${C(150, 12, 6, "g")}${R(38, 50, 224, 156, "wood", 8)}${R(48, 60, 204, 136, "deep", 3)}
${L(i % 2 ? "M66 82h26M66 96h18M208 172l14-16 12 20" : "M66 84q12-14 24 0t24 0M212 164h26M225 152v26", "paper", 3.4, ` opacity=".55"`)}<circle cx="222" cy="86" r="13" fill="none" stroke="var(--g)" stroke-width="3.4"/>${R(66, 200, 26, 8, "paper", 3)}${R(100, 200, 18, 7, "a", 3)}
${R(-10, 276, 320, 50, "wood")}${R(-10, 276, 320, 8, "wood2")}${R(44, 252, 104, 24, "a", 3)}${R(52, 230, 92, 22, "g", 3)}${R(48, 210, 88, 20, "leaf", 3)}${R(56, 258, 84, 5, "paper", 1)}${R(62, 236, 74, 5, "paper", 1)}
${R(196, 232, 42, 44, "b", 5)}${L("M206 232v-38M217 232v-46M228 232v-34", "g", 6)}${P("M203 194l3-10 3 10ZM214 186l3-10 3 10ZM225 198l3-10 3 10Z", "deep")}` }),
  food: (i) => ({ x: 150, y: 160, size: 58, ink: "deep", art: `${rail([44, 256])}${apron(i % 2 ? "leaf" : "deep2", i % 2 ? "leaf2" : "deep", "paper")}
${P("M20 92C2 86 6 58 28 62 32 44 62 44 66 62 88 58 90 88 70 92v26H20Z", "paper")}${R(20, 106, 50, 13, "a", 3)}${L("M34 72v24M46 68v28M57 72v24", "deep", 2.4, ` opacity=".25"`)}
${R(130, 186, 7, 44, "wood", 3)}${E(133, 182, 12, 9, "wood")}${R(160, 190, 7, 40, "metal", 3)}${L("M156 172v16q0 6 7 6t7-6v-16M163 172v18", "metal", 4)}${R(100, 226, 100, 40, i % 2 ? "leaf2" : "deep", 8)}${P("M256 58q-26 40-18 70h36q8-30-18-70Z", "a")}${L("M244 94h24M240 112h32", "paper", 5)}` }),
  gym: (i) => ({ x: 150, y: 166, size: 66, ink: i % 2 ? "deep" : "paper", art: `${rail([44, 256])}${hanger}
${P("M112 72L62 96 34 158l38 18 14-26v148h128V150l14 26 38-18-28-62-50-24q-38 34-76 0Z", i % 2 ? "g" : "a")}${P("M188 72l50 24 28 62-38 18-14-26v148h-34q14-120-6-213 8-4 14-13Z", i % 2 ? "g2" : "a2")}${L("M112 72q38 34 76 0", "paper", 7)}${L("M36 156l37 17M264 156l-37 17", "paper", 6)}
${L("M128 88C130 130 168 130 172 88", "deep", 4)}${L("M150 119v18", "deep", 4)}${P("M136 222h30q8 0 8 8a14 14 0 0 1-28 2l-10-2Z", "metal2")}${L("M150 137C140 190 150 206 156 222", "deep", 4)}
${P("M22 58h26v104q-13 8-26 0Z", "paper")}${R(22, 130, 26, 7, "b")}${R(22, 142, 26, 4, "a")}` }),
  shop: (i) => ({ x: 150, y: 170, size: 96, ink: "deep", art: `${L("M150 14L72 92M150 14l78 78", "wood2", 5)}${C(150, 14, 8, "g")}${R(48, 88, 204, 132, i % 2 ? "b" : "a", 16)}${R(58, 98, 184, 112, "paper", 10)}${L("M66 106h168v96H66Z", i % 2 ? "b" : "a", 3, ` stroke-dasharray="2 8"`)}
${many(9, (j) => `<g class="wag" style="animation-delay:${-j * 0.3}s;transform-origin:${22 + j * 32}px 236px">${P(`M${8 + j * 32} 236h28l-14 28Z`, ["g", "leaf", "a", "b"][j % 4])}</g>`)}${L("M-6 236H306", "deep2", 4)}
${R(-10, 292, 320, 40, "wood")}${R(-10, 292, 320, 7, "wood2")}${P("M196 292l6-34h38l6 34Z", "g")}${L("M210 262q0-14 11-14t11 14", "deep", 4)}${R(56, 266, 44, 26, "leaf", 3)}${R(56, 276, 44, 6, "paper")}${L("M118 292v-24h34v24", "a", 6)}` }),
  home: (i) => ({ x: 150, y: 170, size: 54, ink: "paper", art: `${rail([44, 256])}${L("M112 60l8 52M188 60l-8 52", i % 2 ? "leaf2" : "b2", 14)}
${P("M104 108h92v52q24 6 26 28l8 116h-62l-18-80-18 80H70l8-116q2-22 26-28Z", i % 2 ? "leaf" : "b")}${P("M196 108v52q24 6 26 28l8 116h-62l-18-80q34-60 24-116Z", i % 2 ? "leaf2" : "b2", ` opacity=".55"`)}${C(118, 116, 6, "g")}${C(182, 116, 6, "g")}${R(116, 134, 68, 62, i % 2 ? "leaf2" : "deep", 8)}${L("M116 146h68", "paper", 2, ` stroke-dasharray="4 5" opacity=".6"`)}
${R(76, 192, 148, 14, "wood2", 4)}${R(140, 190, 20, 18, "g", 3)}<g class="wag" style="transform-origin:206px 200px">${R(199, 198, 13, 74, "a", 6)}${P("M194 186a14 14 0 0 1 8-12v12h8v-12a14 14 0 1 1-16 12Z", "metal")}</g>${R(84, 198, 9, 58, "wood", 3)}${R(72, 186, 32, 15, "metal2", 3)}
${P("M22 60h44l-6 52H28Z", "g")}${P("M14 60q30-34 60 0Z", "g")}${L("M10 61h68", "g2", 7)}` }),
  other: (i) => ({ x: 150, y: 214, size: 74, ink: "deep", art: `${rail([44, 256])}${L("M150 36L108 140h84Z", i % 2 ? "b" : "a", 13)}${R(134, 132, 32, 18, "metal2", 4)}${R(140, 146, 20, 14, "metal", 3)}
${R(74, 158, 152, 116, "paper", 14)}${P("M74 250h152v10q0 14-14 14H88q-14 0-14-14Z", i % 2 ? "b" : "a")}${R(130, 164, 40, 7, "deep", 3.5, ` opacity=".5"`)}
${L("M40 56v44", "deep", 4)}${P("M14 100h52l6 74H8Z", "leaf")}${L("M28 110V92q12-14 24 0v18", "leaf2", 5)}${L("M262 56v26", "deep", 4)}${P("M262 82q-30 22-24 60 24 14 48 0 6-38-24-60Z", "g")}${L("M242 122q20 10 40 0", "a", 6)}` }),
};
const E = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${V(c)}"/>`;
export const uniform = (trade: TradeId, i: number): Uniform => U[trade](i);
