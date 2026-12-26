"use client";
import { useEffect, useState } from "react";
import { SiteView } from "@/components/site-view";
import { cleanSite } from "@/lib/rules";
import type { Site } from "@/lib/types";

export function DraftFrame({ first, slug, now, wa }: { first: Site; slug: string; now: number; wa: boolean }) {
  const [site, setSite] = useState(first);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "site") setSite(cleanSite(e.data.site));
      if (e.data.type === "go") document.getElementById(String(e.data.to))?.scrollIntoView({ behavior: "smooth" });
    };
    addEventListener("message", on);
    parent?.postMessage({ type: "ready" }, location.origin);
    return () => removeEventListener("message", on);
  }, []);
  return <SiteView site={site} slug={slug} now={now} draft wa={wa} />;
}
