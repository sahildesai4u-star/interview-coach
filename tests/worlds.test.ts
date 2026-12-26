import test from "node:test";
import assert from "node:assert/strict";
import { WORLD } from "../src/lib/worlds.ts";
import { PAINT } from "../src/lib/looks.ts";
const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
test("every world is readable, day and evening", () => {
  for (const [id, w] of Object.entries(WORLD)) w.tones.forEach((t, i) => {
    for (const [a, b] of [["ink", "bg"], ["soft", "bg"], ["ink", "tint"], ["soft", "tint"], ["bandink", "band"], ["btnink", "btn"], ["pop", "bg"], ["pop", "tint"], ["hi", "sky1"], ["hi", "sky2"]] as const) { const r = ratio(t[a], t[b]); assert.ok(r >= 4.5, `${id} ${i} ${a} on ${b}: ${r.toFixed(2)}`); }
  });
});
test("every paint is readable on every design", () => {
  for (const [id, c] of Object.entries(PAINT)) {
    for (const [a, b] of [["bandink", "band"], ["btnink", "btn"], ["pop", "tint"], ["btn", "tint"]] as const) { const r = ratio(c[a], c[b]); assert.ok(r >= 4.5, `${id} ${a} on ${b}: ${r.toFixed(2)}`); }
    for (const w of Object.values(WORLD)) for (const t of w.tones) for (const k of ["ink", "soft"] as const) assert.ok(ratio(t[k], c.tint) >= 4.5, `${id} ${w.name} ${k}`);
  }
});
