"use client";

import { useState } from "react";

const WHY = "200 people × 5 working days = 1,000 shifts a week. Shared over 7 days, that's about 143. Next they'll ask what happens with 10% leave and absence. The kit has that too.";

/** One question from the kit's quick-fire test. 200 is the usual wrong answer. */
export function Quiz() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ ok: boolean; head: string; body: string } | null>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    const v = Number(value.replace(/[,\s]/g, ""));
    if (!value.trim() || !Number.isFinite(v)) return setResult({ ok: false, head: "Type a number first.", body: "" });
    if (v >= 142 && v <= 143) return setResult({ ok: true, head: "Correct.", body: WHY });
    setResult({ ok: false, head: v === 200 ? "That's the trap." : "Not quite.", body: WHY });
  }

  return (
    <div className="rounded-[10px] bg-surface p-6 text-ink sm:p-7">
      <h3 className="text-xl font-bold leading-snug">Your process has 200 people. Each works five days a week, and you&apos;re open all seven. How many are on the roster on an average day?</h3>
      <form onSubmit={check} className="mt-5 flex gap-3">
        <label htmlFor="kit-quiz" className="sr-only">Your answer, number of people</label>
        <input id="kit-quiz" inputMode="numeric" autoComplete="off" placeholder="People" value={value} onChange={(e) => setValue(e.target.value)} className="input !w-36 !text-lg" />
        <button className="btn-primary !px-6">Check</button>
      </form>
      <p className="mt-4 min-h-[7.5rem] sm:min-h-[6rem]" aria-live="polite">
        {result && (
          <>
            <b className={result.ok ? "text-brand" : "text-pen"}>{result.head}</b> {result.body}
          </>
        )}
      </p>
    </div>
  );
}

/** Placeholder until the kit is approved for sale. It takes no money and calls no payment code. */
export function KitButton({ label, className = "" }: { label: string; className?: string }) {
  const [tapped, setTapped] = useState(false);
  return (
    <span className={`inline-block ${className}`}>
      <button type="button" onClick={() => setTapped(true)} className="btn-primary w-full !px-6 !py-3 !text-base">{label}</button>
      <span role="status" className={tapped ? "mt-2 block text-sm text-muted" : "sr-only"}>{tapped ? "Not on sale yet. This is a preview." : ""}</span>
    </span>
  );
}
