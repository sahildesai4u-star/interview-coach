"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";

type Cand = { id: string; name: string; email: string | null };
export type TestRow = { id: string; token: string; kind: string; cv_screen_id: string | null; email: string | null; candidate_name: string | null; status: string; score: number | null; result: unknown; created_at: string; completed_at: string | null; expires_at: string };

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

type Kind = "english" | "aptitude" | "typing" | "call";
const LABEL: Record<Kind, string> = { english: "Spoken English", aptitude: "Aptitude", typing: "Typing", call: "Customer call" };
const ABOUT: Record<Kind, string> = {
  english: "Spoken English: about 8 minutes. Read aloud, listen and repeat, two spoken answers.",
  typing: "Typing: speed and accuracy on a keyboard, in words per minute.",
  call: "Customer call: shift and joining questions, then two live calls with an AI customer (an upset one and an everyday one). Scored on opening, empathy, solving the problem, clear speaking and closing.",
  aptitude: "Aptitude: 20 minutes, 15 questions on numbers, logic and English.",
};

export default function TestsPanel({ roleId, candidates, tests, englishOn, aptitudeOn, typingOn, callOn }: { roleId: string; candidates: Cand[]; tests: TestRow[]; englishOn: boolean; aptitudeOn: boolean; typingOn: boolean; callOn: boolean }) {
  const router = useRouter();
  const onFor: Record<Kind, boolean> = { english: englishOn, aptitude: aptitudeOn, typing: typingOn, call: callOn };
  const [kinds, setKinds] = useState<Set<Kind>>(new Set([callOn ? "call" : englishOn ? "english" : "aptitude"]));
  const [lang, setLang] = useState<"english" | "hinglish">("english");
  const [minutes, setMinutes] = useState(3);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [out, setOut] = useState<{ name: string; status: string; message?: string; link?: string }[]>([]);
  const [open, setOpen] = useState("");
  const [copied, setCopied] = useState("");
  const [typed, setTyped] = useState("");

  // A candidate is listed while at least one of the chosen tests hasn't been sent to them yet.
  const has = new Set(tests.filter((t) => t.status === "completed" || new Date(t.expires_at) > new Date()).map((t) => `${t.kind}:${t.cv_screen_id}`));
  const eligible = candidates.filter((c) => c.email && [...kinds].some((k) => !has.has(`${k}:${c.id}`)));
  const enabled = kinds.size > 0 && [...kinds].every((k) => onFor[k]);
  const kind = kinds.size === 1 ? [...kinds][0] : null;

  function toggleKind(k: Kind) {
    const n = new Set(kinds);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    setKinds(n);
    setPicked(new Set());
  }

  function toggle(id: string) {
    const n = new Set(picked);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setPicked(n);
  }

  async function send() {
    setBusy(true);
    setError("");
    setOut([]);
    // Lines like "Priya Shah, priya@example.com" or just "priya@example.com".
    const people = typed
      .split(/\n|;/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = l.match(/[^\s,<>]+@[^\s,<>]+/);
        return { email: m ? m[0] : l, name: m ? l.replace(m[0], "").replace(/[<>,]/g, " ").trim() : "" };
      });
    const res = await fetch("/api/employers/assessments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleId, kinds: [...kinds], minutes, lang, screenIds: [...picked], people }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Something went wrong. Please try again.");
    setOut(json.results || []);
    setPicked(new Set());
    setTyped("");
    router.refresh();
  }

  async function copy(link: string) {
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopied(link);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">Send tests</h2>
          <p className="text-sm text-muted">Pick one or more tests. Each candidate gets one email and takes them one after another. Results come to you only, and the Shortlist tab ranks everyone. On Starter and Growth tests are included; on the trial and the Tests plan each test uses one from your allowance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["call", "english", "typing", "aptitude"] as Kind[]).map((k) => (
            <button key={k} type="button" disabled={!onFor[k]} aria-pressed={kinds.has(k)} onClick={() => toggleKind(k)} className={`rounded-[10px] border px-4 py-2 text-sm font-semibold ${kinds.has(k) ? "border-ink bg-ink text-deep" : "border-line"} ${onFor[k] ? "" : "opacity-50"}`}>
              {kinds.has(k) ? "✓ " : ""}{LABEL[k]}{k === "call" ? " (new)" : ""}{onFor[k] ? "" : " (paused)"}
            </button>
          ))}
          {callOn && englishOn && typingOn && (
            <button type="button" onClick={() => { setKinds(new Set<Kind>(["english", "typing", "call"])); setPicked(new Set()); }} className="rounded-[10px] border border-dashed border-line px-4 py-2 text-sm text-brand">BPO set: English + typing + call</button>
          )}
        </div>
        <ul className="space-y-1 text-xs text-muted">
          {[...kinds].map((k) => <li key={k}>• {ABOUT[k]}</li>)}
        </ul>
        {kinds.has("call") && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Call language:</span>
            {([["english", "English (international or English process)"], ["hinglish", "Hinglish (domestic process)"]] as const).map(([l, label]) => (
              <button key={l} type="button" onClick={() => setLang(l)} className={`rounded-full border px-3 py-1 ${lang === l ? "border-ink bg-ink text-deep" : "border-line"}`}>{label}</button>
            ))}
          </div>
        )}
        {kinds.has("typing") && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Test length:</span>
            {[1, 3, 5].map((m) => (
              <button key={m} type="button" onClick={() => setMinutes(m)} className={`rounded-full border px-3 py-1 ${minutes === m ? "border-ink bg-ink text-deep" : "border-line"}`}>{m} min</button>
            ))}
          </div>
        )}

        {candidates.length > 0 && (eligible.length > 0 ? (
          <>
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium">From this role</span>
              <button type="button" className="text-brand" onClick={() => setPicked(new Set(eligible.map((c) => c.id)))}>Select all ({eligible.length})</button>
              <button type="button" className="text-muted" onClick={() => setPicked(new Set())}>Clear</button>
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line text-sm">
              {eligible.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2">
                    <input type="checkbox" className="accent-[#4f46e5]" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted">{c.email}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted">Everyone in this role with an email address already has {kind ? "this test" : "these tests"}.</p>
        ))}
        <div>
          <label className="label" htmlFor="tp-emails">Or send to any email address</label>
          <textarea id="tp-emails" className="input min-h-[5rem]" placeholder={"priya@example.com\nArjun Mehta, arjun@example.com"} value={typed} onChange={(e) => setTyped(e.target.value)} />
          <p className="mt-1 text-xs text-muted">One person per line, name optional. They don&apos;t need an Proveo account or a CV in this role.</p>
        </div>
        <button className="btn-primary" disabled={busy || !enabled || (!picked.size && !typed.trim())} onClick={send}>{busy ? "Sending…" : kinds.size > 1 ? `Send ${kinds.size} tests` : "Send test"}</button>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        {out.length > 0 && (
          <ul className="space-y-1 text-sm">
            {out.map((o, i) => (
              <li key={i}>
                <b>{o.name}</b>: {o.status === "sent" ? "emailed" : o.status === "skipped" ? `skipped. ${o.message || ""}` : o.message || o.status}
                {o.link && o.status !== "sent" && <button className="ml-2 text-brand" onClick={() => copy(o.link!)}>{copied === o.link ? "Copied" : "Copy link"}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-x-auto !p-0">
        {!tests.length ? (
          <p className="p-5 text-sm text-muted">No tests sent yet.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="px-5 py-3 font-semibold">Candidate</th>
                <th className="px-3 py-3 font-semibold">Test</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {tests.map((t) => {
                const link = typeof window !== "undefined" ? `${window.location.origin}/test/${t.token}` : "";
                const expired = t.status !== "completed" && new Date(t.expires_at) < new Date();
                return (
                  <tr key={t.id} className="border-b border-line align-top last:border-0">
                    <td className="px-5 py-3"><p className="font-medium">{t.candidate_name || "Candidate"}</p><p className="text-xs text-muted">{t.email}</p></td>
                    <td className="px-3 py-3">{LABEL[t.kind as Kind] || t.kind}</td>
                    <td className="px-3 py-3">{t.status === "completed" ? `Done ${t.completed_at ? fmt(t.completed_at) : ""}` : expired ? "Expired" : t.status === "in_progress" ? "In progress" : `Sent ${fmt(t.created_at)}`}</td>
                    <td className="px-3 py-3 font-semibold">{t.kind === "typing" && t.result ? `${(t.result as { net_wpm?: number }).net_wpm ?? t.score} wpm · ${(t.result as { accuracy?: number }).accuracy ?? "-"}%` : t.score ?? "-"}</td>
                    <td className="px-5 py-3 text-right">
                      {t.status === "completed" ? (
                        <button className="text-brand" onClick={() => setOpen(open === t.id ? "" : t.id)}>{open === t.id ? "Hide" : "Details"}</button>
                      ) : (
                        <button className="text-muted hover:text-ink" onClick={() => copy(link)}>{copied === link ? "Copied" : "Copy link"}</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {open && (() => {
          const t = tests.find((x) => x.id === open);
          return t?.result ? <div className="border-t border-line p-5"><AssessmentResult result={t.result as AssessmentResultData} forEmployer /></div> : null;
        })()}
      </section>
    </div>
  );
}
