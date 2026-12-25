"use client";

import { useEffect, useRef, useState } from "react";
import { CALLERS, type CallerId, type GussaResult } from "@/lib/gussa/shared";

/** The dare. Sends a link that opens on the same customer with this score to beat. It never carries what was said. */
export default function ShareCall({ caller, result: r }: { caller: CallerId; result: GussaResult }) {
  const c = CALLERS[caller];
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const card = useRef<File | null>(null);
  const img = `/api/gussa/card/${r.code}`;
  const link = () => `${window.location.origin}/gussa/c/${r.code}`;
  const text = `${c.name} was at ${r.start} when I picked up and ${r.final} when we were done. I got ${r.score} out of 100 on the Gussa Test. Can you calm ${caller === "sneha" ? "her" : "him"} down better than me?`;

  // Phones only allow sharing straight from a tap, so the picture has to be ready before it.
  useEffect(() => {
    let on = true;
    fetch(img).then((x) => (x.ok ? x.blob() : null)).then((b) => { if (on && b) card.current = new File([b], "gussa-test.png", { type: "image/png" }); }).catch(() => undefined);
    return () => { on = false; };
  }, [img]);

  const challenge = async () => {
    const url = link(), files = card.current ? [card.current] : undefined;
    if (navigator.share) {
      try { await navigator.share({ text: `${text} ${url}`, ...(files && navigator.canShare?.({ files }) ? { files } : {}) }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link()); } catch { window.prompt("Copy this link", link()); }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  const save = async () => {
    setBusy(true);
    try {
      const b = card.current || (await (await fetch(img)).blob());
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "gussa-test.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-12 grid items-center gap-x-10 gap-y-6 rounded-[14px] bg-ink px-5 py-7 text-white sm:grid-cols-[11rem_1fr] sm:px-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={`Your score card: ${c.name} from ${r.start} to ${r.final}, ${r.score} out of 100`} width={1080} height={1350} className="mx-auto w-40 -rotate-2 rounded-[6px] bg-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.7)] sm:w-44" />
      <div>
        <h3 className="text-[1.7rem] font-bold leading-tight sm:text-[2rem]">Can a friend beat {r.score}?</h3>
        <p className="mt-2 max-w-[34rem] text-[1.05rem] leading-relaxed text-white/80">They get the same call and your score to beat. They won&apos;t see your name or anything you said.</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" onClick={challenge} className="inline-flex min-h-12 items-center rounded-[10px] bg-accent px-6 text-[1.05rem] font-semibold text-ink transition-colors hover:bg-white">Challenge a friend</button>
          <button type="button" onClick={copy} className="min-h-11 font-semibold underline decoration-white/35 underline-offset-4 hover:decoration-white"><span aria-live="polite">{copied ? "Link copied" : "Copy the link"}</span></button>
          <button type="button" onClick={save} disabled={busy} className="min-h-11 font-semibold underline decoration-white/35 underline-offset-4 hover:decoration-white">Save the card</button>
        </div>
      </div>
    </section>
  );
}
