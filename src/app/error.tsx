"use client";

import { useEffect } from "react";
import Link from "next/link";

// Shown inside the normal header and footer when a page fails to load, instead of the browser's bare error text.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page failed", error.digest || "");
  }, [error]);
  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-16" role="alert">
      <p className="hand -rotate-1 text-xl text-pen">that one&apos;s on us</p>
      <h1 className="mt-3 text-[2.6rem] sm:text-[3.4rem]">This page didn&apos;t load.</h1>
      <p className="mt-5 max-w-[52ch] text-[1.1rem] text-muted">Your answers, scores and payments are saved. Try again now, and if it keeps happening, tell us and we&apos;ll sort it out.</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={reset} className="btn-primary !px-6 !py-3 !text-base">Try again</button>
        <Link href="/contact" className="font-semibold underline decoration-accent decoration-[3px] underline-offset-[6px] hover:decoration-ink">Contact us</Link>
      </div>
      {error.digest && <p className="mt-8 text-sm text-muted">Reference for support: {error.digest}</p>}
    </div>
  );
}
