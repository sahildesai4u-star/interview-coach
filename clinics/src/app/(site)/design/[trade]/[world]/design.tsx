"use client";
import { useEffect, useState } from "react";
import { SiteView } from "@/components/site-view";
import type { Site } from "@/lib/types";
type Near = { id: string; name: string };
export function Design({ site, now, title, tones, back, next }: { site: Site; now: number; title: string; tones: [string, string]; back: Near; next: Near }) {
  const [tone, setTone] = useState<0 | 1>(0);
  // Inside the phone on the front page, only the site itself shows.
  const [bare, setBare] = useState(false);
  useEffect(() => setBare(window.self !== window.top), []);
  return (<>
    {!bare && <aside className="sampler" aria-label="About this sample">
      <a href="/#designs">All designs</a><p><b>{title}</b><span> A sample, with made-up details</span></p>
      <div role="group" aria-label="Time of day">{([0, 1] as const).map((n) => <button key={n} type="button" aria-pressed={tone === n} onClick={() => setTone(n)}>{tones[n]}</button>)}</div>
      <nav aria-label="Other designs"><a href={`/design/${back.id}`} aria-label={`Previous design: ${back.name}`}>Back</a><a href={`/design/${next.id}`} aria-label={`Next design: ${next.name}`}>Next</a></nav>
    </aside>}
    <SiteView site={{ ...site, tone }} slug="sample" now={now} draft wa />
  </>);
}
