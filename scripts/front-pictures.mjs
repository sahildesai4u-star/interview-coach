// The still pictures on the front pages, drawn by the same code that draws customers' sites.
// Run after changing a drawing: node --experimental-strip-types scripts/front-pictures.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { tokens } from "../src/rich/colours.ts";
import { IDEAS } from "../src/rich/ideas.ts";
import { sampleOf } from "../src/lib/sample-of.ts";
const OUT = join(import.meta.dirname, "../public/front/img"); mkdirSync(OUT, { recursive: true });

export function drawing(trade, look, { tall = false, frame = "right" } = {}) {
  const s = sampleOf(trade, look), r = { ...s.rich, frame }, W = tall ? 440 : 1440, H = tall ? 560 : 860;
  const v = tokens(r.family, r.light, false, r.seed);
  const room = tall ? { W, H, tall, cx: 0.52, k: 0.8, base: 504 } : { W, H, tall, cx: 0.74, k: 1.12, base: 748 };
  let m = IDEAS[r.idea].scene({ ...room, place: r.place, light: r.light, seed: r.seed, cast: r.cast, mid: false, trade });
  if (frame === "left") m = `<g transform="translate(${W} 0) scale(-1 1)">${m}</g>`;
  m = `<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${v.sk1}"/><stop offset="1" stop-color="${v.sk2}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>${m}`;
  for (let i = 0; i < 4; i++) m = m.replace(/var\(--([\w-]+)\)/g, (x, k) => v[k] || x);
  return { W, H, v, svg: m.replace(/style="stop-color:([^"]+)"/g, 'stop-color="$1"').replace(/currentColor/g, v.tx) };
}
const picture = (d, w) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.W} ${d.H}" width="${w}" height="${Math.round((w * d.H) / d.W)}">${d.svg}</svg>`));
if (process.argv[1] === import.meta.filename) {
  for (const [trade, look] of [["clinic", "neem"], ["classes", "kites"]]) await picture(drawing(trade, look), 640).webp({ quality: 82 }).toFile(join(OUT, `${trade}-${look}.webp`));
  await picture(drawing("classes", "kites", { tall: true }), 560).webp({ quality: 84 }).toFile(join(OUT, "classes-kites-tall.webp"));
  // What a shared link shows: the same green edge as the pages, with a sample behind it.
  const d = drawing("salon", "veni"), word = (y, t, x = 72) => `<text x="${x}" y="${y}" font-family="MonaB,Mona Sans,Arial" font-size="66" letter-spacing="-3" fill="#fff">${t}</text>`;
  const scene = await picture(d, 1055).png().toBuffer();
  const mask = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1055" height="630"><path d="M560 0C440 130 610 210 530 330S430 480 570 630H1055V0Z" fill="#fff"/></svg>');
  const cut = await sharp(scene).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><text x="72" y="104" font-family="MonaB,Mona Sans,Arial" font-size="36" letter-spacing="-1.5" fill="#fff">proveo</text><text x="204" y="102" font-family="IBM Plex Mono,monospace" font-size="17" letter-spacing="3" fill="#3ee6a8">STUDIO</text>${word(262, "The part of")}${word(336, "your business")}${word(410, "people")}<text x="304" y="410" font-family="Instrument Serif,Georgia,serif" font-style="italic" font-size="80" fill="#8ff5cf">see first.</text><text x="72" y="500" font-family="MonaR,Mona Sans,Arial" font-size="25" fill="#b9c2d2">Build it yourself with AI, or have it built.</text><text x="72" y="556" font-family="IBM Plex Mono,monospace" font-size="22" fill="#3ee6a8">proveo.in</text></svg>`);
  const edge = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><path d="M650 0C530 140 730 220 632 340S530 480 690 630H1200V0Z" fill="#1c6e54"/></svg>');
  writeFileSync(join(OUT, "og.png"), await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#07090e" } }).composite([{ input: edge }, { input: cut, left: 145, top: 0 }, { input: words }].map((x) => ({ left: 0, top: 0, ...x }))).png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer());
}
