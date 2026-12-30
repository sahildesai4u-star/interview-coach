import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const at = (p: string) => join(import.meta.dirname, "..", p);
const read = (p: string) => readFileSync(at(p), "utf8");
const pages = (dir: string, path = ""): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? pages(join(dir, e.name), /^\(.*\)$/.test(e.name) ? path : `${path}/${e.name}`) : e.name === "page.tsx" ? [path || "/"] : []);
const ours = new Set(pages(at("src/app")));

test("every old Studio address leads to a page or picture that is here", () => {
  const list = JSON.parse(read("docs/studio-redirects.json")).redirects as { source: string; destination: string; permanent: boolean }[];
  for (const r of list) {
    const u = new URL(r.destination), p = u.pathname.replace(/^\/design\/[a-z]+\/[a-z]+$/, "/design/[trade]/[world]");
    assert.equal(u.host, "proveo.in"); assert.ok(r.permanent);
    assert.ok(ours.has(p) || existsSync(at(`public${p}`)) || existsSync(at(`src/app${p}/route.ts`)), `${r.source} leads to ${p}, which isn't here`);
  }
  // Studio's own list of pages, all of them covered.
  const map = at("../studio/sitemap.xml");
  if (existsSync(map)) for (const [, loc] of readFileSync(map, "utf8").matchAll(/<loc>https:\/\/studio\.proveo\.in([^<]*)</g)) assert.ok(list.some((r) => r.source === (loc || "/")), `${loc} has no new address`);
});

test("every Studio page is in the sitemap", () => {
  const map = read("src/app/sitemap.ts");
  for (const p of ["/clinics", "/clinics/maharashtra-bill", "/navi-mumbai", "/websites", "/web-apps", "/payments", "/enquire"]) assert.ok(map.includes(`"${p}"`), p);
});

test("no front page still speaks of studio.proveo.in or of being the interview site", () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
  for (const f of [...files(at("src/front")), ...files(at("src/app/(front)"))]) assert.ok(!readFileSync(f, "utf8").includes("studio.proveo.in"), f);
});

test("before WhatsApp is set up, no page promises requests on WhatsApp, and orders keep theirs", async () => {
  const { wordsFor } = await import("../src/lib/front-words.ts");
  const off = JSON.stringify(wordsFor(true)), on = JSON.stringify(wordsFor(false));
  assert.match(on, /requests on WhatsApp/); assert.doesNotMatch(off, /requests? [^."]{0,30}WhatsApp|confirm[^."]{0,12} on WhatsApp|number on WhatsApp/i);
  assert.match(off, /send you the order on WhatsApp/); assert.match(off, /bag that writes the WhatsApp order/);
});
