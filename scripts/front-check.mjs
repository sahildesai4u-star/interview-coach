// Needs a build started with CLINICS_LOCAL_TEST=1. node scripts/front-check.mjs [address of a running copy]: reads every front page the way a search engine does.
const B = process.argv[2] || "http://localhost:4010";
const FOR = ["clinics", "salons", "coaching-classes", "cafes-and-home-bakers", "gyms-and-yoga", "shops-and-boutiques", "repairs-and-home-services", "small-businesses"].map((p) => `/for/${p}`);
const PAGES = ["/", "/clinics", "/clinics/maharashtra-bill", "/websites", "/web-apps", "/payments", "/get-found-on-google", "/enquire", "/interest", "/terms", "/privacy", ...FOR], FORMS = ["/register", "/login"];
let bad = 0; const no = (p, what) => { bad++; console.log("FAIL", p, what); };
const text = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const seen = new Map(), ids = new Map(), titles = new Map();
const get = async (p) => { if (!seen.has(p)) seen.set(p, fetch(B + p, { redirect: "manual" }).then(async (r) => ({ s: r.status, t: await r.text(), h: r.headers }))); return seen.get(p); };
await Promise.all([...PAGES, ...FORMS].map(async (p) => {
  const { s, t, h } = await get(p); if (s !== 200) return no(p, s);
  const title = text(t.match(/<title>([^<]*)/)?.[1] || ""), desc = text(t.match(/<meta name="description" content="([^"]*)/)?.[1] || "");
  if (!title || title.length > 65) no(p, `title ${title.length}: ${title}`); if (titles.has(title)) no(p, `same title as ${titles.get(title)}`); titles.set(title, p);
  if (PAGES.includes(p)) {
    if (desc.length < 50 || desc.length > 165) no(p, `description ${desc.length}: ${desc}`);
    const c = t.match(/<link rel="canonical" href="([^"]*)/)?.[1]; if (!c || new URL(c).pathname !== p) no(p, `canonical ${c}`);
    if (!/property="og:image"/.test(t)) no(p, "no picture for shares");
  }
  if ((t.match(/<h1[\s>]/g) || []).length !== 1) no(p, `${(t.match(/<h1[\s>]/g) || []).length} h1`);
  for (const [, j] of t.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) { try { JSON.parse(j); } catch { no(p, "structured data doesn't parse"); } }
  const body = t.replace(/<script[\s\S]*?<\/script>/g, ""), all = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const twice = all.filter((x, i) => all.indexOf(x) !== i); if (twice.length) no(p, `id used twice: ${[...new Set(twice)].slice(0, 6)}`); ids.set(p, new Set(all));
  for (const [, l] of body.matchAll(/<(?:label)[^>]*\sfor="([^"]+)"/g)) if (!all.includes(l)) no(p, `label for ${l}`);
  for (const m of body.matchAll(/<img\s([^>]*)>/g)) { if (!/\salt=|^alt=/.test(m[1])) no(p, `picture without words: ${m[1].slice(0, 80)}`); }
  for (const [, l] of body.matchAll(/aria-(?:labelledby|describedby|controls)="([^"]+)"/g)) for (const x of l.split(" ")) if (!all.includes(x)) no(p, `points at missing id ${x}`);
  if (/[—–]/.test(body.replace(/<[^>]*>/g, " "))) no(p, `long dash: ${body.replace(/<[^>]*>/g, " ").match(/.{30}[—–].{20}/)?.[0]}`);
  if (!h.get("content-security-policy")) no(p, "no content policy");
}));
const links = new Map();
for (const p of [...PAGES, ...FORMS]) for (const m of (await get(p)).t.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/\s(?:href|src|action)="(\/[^"]*|#[^"]*)"/g)) { const h = text(m[1]); links.set(h.startsWith("#") ? p + h : h, p); }
await Promise.all([...links].map(async ([l, from]) => {
  const [path, hash] = l.split("#"); if (path.startsWith("/_next/")) return; const r = await get(path || "/");
  if (r.s !== 200 && path !== "/api/google") return no(from, `link ${l} answers ${r.s}`);
  if (hash && ids.has(path) && !ids.get(path).has(hash)) no(from, `no #${hash} on ${path}`);
}));
const map = (await get("/sitemap.xml")).t; for (const p of PAGES) if (!map.includes(`<loc>https://proveo.in${p === "/" ? "/" : p}</loc>`) && !(p === "/" && map.includes("<loc>https://proveo.in</loc>"))) no("/sitemap.xml", `${p} missing`);
for (const p of ["/for/lawyers", "/nothing-here", "/clinics/none"]) if ((await get(p)).s !== 404) no(p, "should be 404");
console.log(`${PAGES.length + FORMS.length} pages, ${links.size} links, ${bad} problems`); process.exit(bad ? 1 : 0);
