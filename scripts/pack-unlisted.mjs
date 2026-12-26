// Packs a static site into unlisted/site.bin, encrypted with a key made from its address.
// Usage: UNLISTED_SLUG=... node scripts/pack-unlisted.mjs <folder with index.html>
// The address is the only key, so end it with at least 10 random letters and digits, and never write it in the code.
import { createCipheriv, createHash, randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const { UNLISTED_SLUG: slug, UNLISTED_ORIGIN: origin = "https://proveo.in" } = process.env;
const from = process.argv[2];
if (!slug || !from) throw new Error("Set UNLISTED_SLUG and give the folder.");
if (!/^[a-z0-9-]{20,64}$/.test(slug)) throw new Error("The address needs 20 to 64 small letters, digits or hyphens.");

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const paths = walk(from).filter((p) => TYPES[extname(p)]).sort();
const version = createHash("sha256").update(Buffer.concat(paths.map((p) => readFileSync(p)))).digest("hex").slice(0, 8);

const files = {};
for (const p of paths) {
  const name = relative(from, p).split("\\").join("/");
  let body = readFileSync(p);
  if (name === "index.html") {
    const html = body.toString("utf8")
      .replace(/(\s(?:href|src))="((?:css|js|img|fonts)\/[^"]+)"/g, (_, attr, file) => `${attr}="/p/${slug}/${file}${file.startsWith("fonts/") ? "" : `?v=${version}`}"`)
      .replaceAll("{{address}}", `${origin}/p/${slug}`)
      .replace("</title>", `</title>\n<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">\n<meta name="referrer" content="no-referrer">`);
    body = Buffer.from(html);
  }
  files[name] = { type: TYPES[extname(p)], body: body.toString("base64") };
}

const salt = randomBytes(16);
const iv = randomBytes(12);
const seal = createCipheriv("aes-256-gcm", scryptSync(slug, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }), iv);
const sealed = Buffer.concat([seal.update(gzipSync(JSON.stringify(files))), seal.final()]);
mkdirSync("unlisted", { recursive: true });
writeFileSync("unlisted/site.bin", Buffer.concat([salt, iv, seal.getAuthTag(), sealed]));
console.log(`Packed ${paths.length} files, version ${version}.`);
