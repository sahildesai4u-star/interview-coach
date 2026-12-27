import { NextResponse } from "next/server";
import sitemap from "@/app/sitemap";
import { cronAllowed } from "@/lib/cron";
import { job } from "@/lib/watch";
import { SITE, STUDIO } from "@/lib/seo";
import { OLD_SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// IndexNow tells Bing and the other search engines that take part which pages changed. The key is public by design:
// each site serves it at /<key>.txt to show that the list comes from the site itself.
const KEY = "cbb86327679e8efd31146996d19b9cb1";
const RECENT_DAYS = 2;

async function studioPages(): Promise<{ url: string; lastModified: string }[]> {
  const res = await fetch(`${STUDIO}/sitemap.xml`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) return [];
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], lastModified: m[2] }));
}

async function submit(site: string, urls: string[]) {
  if (!urls.length) return { site, sent: 0 };
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(site).host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList: urls }),
    signal: AbortSignal.timeout(10000),
  });
  return { site, sent: urls.length, status: res.status };
}

/** Once a day: sends only the pages whose sitemap date is from the last two days, so most days it sends nothing. */
async function run(request: Request) {
  if (!cronAllowed(request, 5, 0)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  if (process.env.VERCEL_ENV !== "production") return NextResponse.json({ skipped: "not the live site" });
  const since = Date.now() - RECENT_DAYS * 86400_000;
  const recent = (pages: { url: string; lastModified?: string | Date }[]) => pages.filter((p) => p.lastModified && new Date(p.lastModified).getTime() >= since).map((p) => p.url);
  const pages = recent(sitemap());
  // The same pages at the old address now redirect. Search engines that hear about it move their result to the new one sooner.
  const moved = SITE === OLD_SITE ? [] : pages.map((url) => url.replace(SITE, OLD_SITE)).filter((url) => url !== OLD_SITE);
  const results = await Promise.allSettled([submit(SITE, pages), submit(OLD_SITE, moved), studioPages().then((all) => submit(STUDIO, recent(all)))]);
  const report = results.map((r) => (r.status === "fulfilled" ? r.value : { error: String(r.reason).slice(0, 200) }));
  console.log("indexnow", JSON.stringify(report));
  return NextResponse.json({ report });
}

export const GET = job("indexnow", run);
