"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { fireConversion } from "@/lib/analytics";

// Counts page views without cookies. Remembers only where this browser first came from (for sign-up attribution).
const FIRST = "pv_first";
const DONE = "pv_attr_done";

function read(key: string, store: Storage | undefined) {
  try { return store?.getItem(key) ?? null; } catch { return null; }
}
function write(key: string, value: string, store: Storage | undefined) {
  try { store?.setItem(key, value); } catch { /* storage blocked */ }
}

export default function VisitTracker({ signedIn }: { signedIn: boolean }) {
  const at = usePathname();
  // Every challenge link has its own code, so they are counted as one page and one source.
  const challenge = Boolean(at?.startsWith("/gussa/c/"));
  const path = challenge ? "/gussa/c" : at;

  useEffect(() => {
    if (!path || path.startsWith("/admin")) return;
    const ls = typeof window !== "undefined" ? window.localStorage : undefined;
    const ss = typeof window !== "undefined" ? window.sessionStorage : undefined;
    const q = new URLSearchParams(window.location.search);
    const utm = { utm_source: q.get("utm_source") || (challenge ? "gussa-challenge" : undefined), utm_medium: q.get("utm_medium") || undefined, utm_campaign: q.get("utm_campaign") || undefined };
    const external = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
    const landing = !read("pv_session", ss);
    if (landing) write("pv_session", "1", ss);
    if (!read(FIRST, ls) && (landing || utm.utm_source)) {
      write(FIRST, JSON.stringify({ ...utm, ref: external, landing: path }), ls);
    }
    const body = JSON.stringify({ path, ref: landing ? external : "", ...(landing ? utm : {}), landing });
    try {
      if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
        fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
      }
    } catch { /* ignore */ }
  }, [path, challenge]);

  useEffect(() => {
    if (!signedIn) return;
    const ls = window.localStorage;
    if (read(DONE, ls)) return;
    let first: Record<string, unknown> = {};
    try { first = JSON.parse(read(FIRST, ls) || "{}"); } catch { first = {}; }
    const guestTry = read("guest_try_id", ls);
    fetch("/api/attribution", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...first, ...(guestTry ? { guest_try: guestTry } : {}) }) })
      .then((r) => r.json().catch(() => ({})))
      .then((d: { newSignup?: boolean }) => {
        write(DONE, "1", ls);
        if (d?.newSignup) fireConversion("sign_up");
      })
      .catch(() => {});
  }, [signedIn]);

  return null;
}
