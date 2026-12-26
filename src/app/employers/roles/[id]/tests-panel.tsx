"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";
import { sendRequest } from "@/lib/client/send-request";

type Cand = { id: string; name: string; email: string | null };
export type TestRow = { id: string; token: string; kind: string; cv_screen_id: string | null; email: string | null; candidate_name: string | null; status: string; score: number | null; result: unknown; created_at: string; completed_at: string | null; expires_at: string };

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function TestsPanel({ roleId, candidates, tests, englishOn, aptitudeOn, typingOn }: { roleId: string; candidates: Cand[]; tests: TestRow[]; englishOn: boolean; aptitudeOn: boolean; typingOn: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<"english" | "aptitude" | "typing">(englishOn || !aptitudeOn ? "english" : "aptitude");
  const [minutes, setMinutes] = useState(3);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [out, setOut] = useState<{ name: string; status: string; message?: string; link?: string }[]>([]);
  const [open, setOpen] = useState("");
  const [copied, setCopied] = useState("");
  const [typed, setTyped] = useState("");

  const sentFor = new Set(tests.filter((t) => t.kind === kind && (t.status === "completed" || new Date(t.expires_at) > new Date())).map((t) => t.cv_screen_id));
  const eligible = candidates.filter((c) => c.email && !sentFor.has(c.id));
  const enabled = kind === "english" ? englishOn : kind === "typing" ? typingOn : aptitudeOn;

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
    const res = await sendRequest("/api/employers/assessments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleId, kind, minutes, screenIds: [...picked], people }) });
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
          <h2 className="font-semibold">Send a test</h2>
          <p className="text-sm text-muted">Each candidate gets a personal link by email. Results come to you only. On Starter and Growth tests are included; on the trial and the Tests plan each test uses one from your allowance. Choose a test, then the candidates.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {([["english", "Spoken English test", englishOn], ["aptitude", "Aptitude test", aptitudeOn], ["typing", "Typing test", typingOn]] as const).map(([k, label, on]) => (
            <button key={k} type="button" disabled={!on} onClick={() => { setKind(k); setPicked(new Set()); }} className={`rounded-[10px] border px-4 py-2 text-sm font-semibold ${kind === k ? "border-ink bg-ink text-deep" : "border-line"} ${on ? "" : "opacity-50"}`}>
              {label}{on ? "" : " (paused)"}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{kind === "english" ? "About 8 minutes. Read aloud, listen and repeat, two spoken answers. Scored out of 100." : kind === "typing" ? "Typing speed and accuracy on a keyboard. Score = correct words per minute (shown out of 100), plus accuracy %." : "20 minutes, 15 questions: numerical, logical and verbal reasoning. Scored out of 100."}</p>
        {kind === "typing" && (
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
              <button type="button" className="py-1.5 text-brand" onClick={() => setPicked(new Set(eligible.map((c) => c.id)))}>Select all ({eligible.length})</button>
              <button type="button" className="py-1.5 text-muted" onClick={() => setPicked(new Set())}>Clear</button>
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line text-sm">
              {eligible.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2">
                    <input type="checkbox" className="accent-ink" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted">{c.email}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted">Everyone in this role with an email address already has this test.</p>
        ))}
        <div>
          <label className="label" htmlFor="tp-emails">Or send to any email address</label>
          <textarea id="tp-emails" className="input min-h-[5rem]" placeholder={"priya@example.com\nArjun Mehta, arjun@example.com"} value={typed} onChange={(e) => setTyped(e.target.value)} />
          <p className="mt-1 text-xs text-muted">One person per line, name optional. They don&apos;t need an Proveo account or a CV in this role.</p>
        </div>
        <button className="btn-primary" disabled={busy || !enabled || (!picked.size && !typed.trim())} onClick={send}>{busy ? "Sending…" : "Send test"}</button>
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

      <section className="relative card overflow-x-auto !p-0">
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
                    <td className="px-3 py-3">{t.kind === "english" ? "Spoken English" : t.kind === "typing" ? "Typing" : "Aptitude"}</td>
                    <td className="px-3 py-3">{t.status === "completed" ? `Done ${t.completed_at ? fmt(t.completed_at) : ""}` : expired ? "Expired" : t.status === "in_progress" ? "In progress" : `Sent ${fmt(t.created_at)}`}</td>
                    <td className="px-3 py-3 font-semibold">{t.kind === "typing" && t.result ? `${(t.result as { net_wpm?: number }).net_wpm ?? t.score} wpm · ${(t.result as { accuracy?: number }).accuracy ?? "-"}%` : t.score ?? "-"}</td>
                    <td className="px-5 py-3 text-right">
                      {t.status === "completed" ? (
                        <button className="text-brand" onClick={() => setOpen(open === t.id ? "" : t.id)}>{open === t.id ? "Hide" : "Details"}</button>
                      ) : (
                        <button className="py-1.5 text-muted hover:text-ink" onClick={() => copy(link)}>{copied === link ? "Copied" : "Copy link"}</button>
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
          return t?.result ? <div className="border-t border-line p-5"><AssessmentResult result={t.result as AssessmentResultData} /></div> : null;
        })()}
      </section>
    </div>
  );
}
