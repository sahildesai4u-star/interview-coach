"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

const SIZES = ["1–20", "21–100", "101–500", "501–2,000", "2,000+"];
const HIRES = ["Under 10 a month", "10–50 a month", "50–200 a month", "200+ a month"];

export default function TrialForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const res = await sendRequest("/api/employers/trial", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ company: f.get("company"), size: f.get("size"), hires: f.get("hires"), phone: f.get("phone") }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok || json.redirect) {
      router.push(json.redirect || "/employers");
      router.refresh();
      return;
    }
    setError(json.error || "Something went wrong. Please try again.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card space-y-4 !p-7">
      <div>
        <label className="label" htmlFor="company">Company name *</label>
        <input id="company" name="company" required minLength={2} className="input" placeholder="e.g. Acme Support Services" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="size">Company size</label>
          <select id="size" name="size" className="input" defaultValue=""><option value="" disabled>Choose…</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
        <div>
          <label className="label" htmlFor="hires">How many people you hire</label>
          <select id="hires" name="hires" className="input" defaultValue=""><option value="" disabled>Choose…</option>{HIRES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone (optional)</label>
        <input id="phone" name="phone" type="tel" className="input" placeholder="So we can help you get set up" />
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? "Creating your workspace…" : "Start free trial"}</button>
      <p className="text-center text-xs text-muted">By starting you agree to our terms. Hiring for 200+ people? <Link href="/?for=employers#request" className="font-semibold text-brand">Talk to us</Link>.</p>
    </form>
  );
}
