"use client";

import { useState } from "react";
import { sendRequest } from "@/lib/client/send-request";

const SIZES = ["1–20", "21–100", "101–500", "501–2,000", "2,000+"];
const VOLUMES = ["Under 20 a month", "20–100 a month", "100–500 a month", "500+ a month"];

export default function EmployerRequestForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(e.currentTarget).entries());
    const res = await sendRequest("/api/employer-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Couldn't send your request. Please try again.");
    setDone(true);
  }

  if (done) {
    return (
      <div className="grid place-items-center rounded-[14px] bg-deep p-8 text-center">
        <div>
          <p className="font-serif text-2xl font-bold">Thank you!</p>
          <p className="mt-2 text-muted">We&apos;ve got your request and will be in touch within one working day.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="company">Company name</label>
        <input id="company" name="company" className="input" required maxLength={150} />
      </div>
      <div>
        <label className="label" htmlFor="contact_name">Your name</label>
        <input id="contact_name" name="contact_name" className="input" required maxLength={100} autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="email">Work email</label>
        <input id="email" name="email" type="email" className="input" required maxLength={200} autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone (optional)</label>
        <input id="phone" name="phone" type="tel" className="input" maxLength={20} autoComplete="tel" />
      </div>
      <div>
        <label className="label" htmlFor="team_size">Company size</label>
        <select id="team_size" name="team_size" className="input" defaultValue="">
          <option value="" disabled>Choose…</option>
          {SIZES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="hiring_volume">How many people do you hire?</label>
        <select id="hiring_volume" name="hiring_volume" className="input" defaultValue="">
          <option value="" disabled>Choose…</option>
          {VOLUMES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="message">Roles you hire for (optional)</label>
        <textarea id="message" name="message" className="input min-h-24" maxLength={1500} placeholder="e.g. Customer support associates, team leaders, collections" />
      </div>
      {/* Spam trap: real people never see or fill this. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>{busy ? "Sending…" : "Send"}</button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
