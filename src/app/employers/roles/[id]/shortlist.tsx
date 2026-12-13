"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";
import type { Availability, CallResult } from "@/lib/assessments/call-shared";

export type ShortlistRow = {
  key: string;
  name: string;
  email: string | null;
  screenId: string | null;
  cvMatch: number | null;
  interview: number | null;
  call: number | null;
  english: number | null;
  typing: { score: number; wpm: number; accuracy: number } | null;
  aptitude: number | null;
  verdict: CallResult["verdict"] | null;
  availability: Availability | null;
  pending: number; // tests sent and not finished yet
  results: { kind: string; result: AssessmentResultData }[];
};

const JOIN_SOON = new Set(["Immediately", "Within 15 days"]);

function combined(r: ShortlistRow) {
  const parts = [r.call, r.english, r.typing?.score ?? null, r.aptitude, r.interview].filter((n): n is number => typeof n === "number");
  return parts.length ? { score: Math.round(parts.reduce((a, b) => a + b, 0) / parts.length), n: parts.length } : null;
}

const cell = (n: number | null | undefined) => (typeof n === "number" ? n : "-");
const csvEsc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// One ranked list of everyone tested for this role. Filters only hide people from view; nobody is removed
// or rejected here, and the scores are there to help decide who to call first, not to decide for you.
export default function Shortlist({ roleTitle, rows }: { roleTitle: string; rows: ShortlistRow[] }) {
  const [min, setMin] = useState(0);
  const [nightOnly, setNightOnly] = useState(false);
  const [soonOnly, setSoonOnly] = useState(false);
  const [doneOnly, setDoneOnly] = useState(false);
  const [open, setOpen] = useState("");

  const ranked = useMemo(
    () =>
      rows
        .map((r) => ({ r, c: combined(r) }))
        .sort((a, b) => (b.c?.score ?? -1) - (a.c?.score ?? -1) || a.r.name.localeCompare(b.r.name)),
    [rows],
  );
  const shown = ranked.filter(({ r, c }) => {
    if (min > 0 && (c?.score ?? 0) < min) return false;
    if (nightOnly && r.availability?.night !== "Yes") return false;
    if (soonOnly && !JOIN_SOON.has(r.availability?.joining || "")) return false;
    if (doneOnly && r.pending > 0) return false;
    return true;
  });
  const hidden = ranked.length - shown.length;

  function exportCsv() {
    const head = ["Rank", "Name", "Email", "Overall", "Tests counted", "Call", "Call verdict", "Spoken English", "Typing wpm", "Typing accuracy %", "Aptitude", "AI interview", "CV match %", "Night shifts", "Rotational", "Joining", "Lives in", "Expected pay (₹/month)", "Languages", "Tests pending"];
    const lines = shown.map(({ r, c }, i) => [i + 1, r.name, r.email, c?.score, c?.n, r.call, r.verdict, r.english, r.typing?.wpm, r.typing?.accuracy, r.aptitude, r.interview, r.cvMatch, r.availability?.night, r.availability?.rotational, r.availability?.joining, r.availability?.location, r.availability?.pay, r.availability?.languages.join("; "), r.pending].map(csvEsc).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${roleTitle.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "role"}-shortlist.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (!rows.length) {
    return (
      <div className="card space-y-2">
        <h2 className="font-semibold">No one to rank yet</h2>
        <p className="text-sm text-muted">Send tests from the Tests tab. As candidates finish them, they appear here ranked, with their call results, shift answers and expected pay in one place.</p>
        <Link href="?tab=tests" className="btn-primary inline-block">Send tests</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Shortlist</h2>
            <p className="text-sm text-muted">Everyone tested for this role, best first. Overall is the average of the tests each person has finished. Scores help you decide who to call first; they never decide for you, and filters only hide people from this view.</p>
          </div>
          <button className="btn-ghost" onClick={exportCsv} disabled={!shown.length}>Download CSV</button>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-muted">Hide below</span>
            <select className="input !w-auto !py-1" value={min} onChange={(e) => setMin(Number(e.target.value))}>
              {[0, 40, 50, 55, 60, 70, 80].map((v) => <option key={v} value={v}>{v === 0 ? "No limit" : v}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#4f46e5]" checked={nightOnly} onChange={(e) => setNightOnly(e.target.checked)} />Night shifts: yes</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#4f46e5]" checked={soonOnly} onChange={(e) => setSoonOnly(e.target.checked)} />Joins within 15 days</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#4f46e5]" checked={doneOnly} onChange={(e) => setDoneOnly(e.target.checked)} />All tests finished</label>
        </div>
        {hidden > 0 && <p className="text-xs text-muted">{hidden} {hidden === 1 ? "person is" : "people are"} hidden by your filters.</p>}
      </section>

      <section className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-3 py-3 font-semibold">Candidate</th>
              <th className="px-3 py-3 font-semibold">Overall</th>
              <th className="px-3 py-3 font-semibold">Call</th>
              <th className="px-3 py-3 font-semibold">English</th>
              <th className="px-3 py-3 font-semibold">Typing</th>
              <th className="px-3 py-3 font-semibold">Aptitude</th>
              <th className="px-3 py-3 font-semibold">Interview</th>
              <th className="px-3 py-3 font-semibold">Shifts and joining</th>
              <th className="px-4 py-3 font-semibold" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, c }, i) => (
              <Fragment key={r.key}>
                <tr className="border-b border-line align-top last:border-0">
                  <td className="px-4 py-3 text-muted">{i + 1}</td>
                  <td className="px-3 py-3">
                    {r.screenId ? <Link href={`/employers/candidates/${r.screenId}`} className="font-medium hover:text-brand">{r.name}</Link> : <p className="font-medium">{r.name}</p>}
                    <p className="text-xs text-muted">{r.email}</p>
                    {r.pending > 0 && <p className="text-xs text-amber-700">{r.pending} test{r.pending === 1 ? "" : "s"} not finished</p>}
                  </td>
                  <td className="px-3 py-3">{c ? <><p className="font-serif text-xl font-bold">{c.score}</p><p className="text-[11px] text-muted">{c.n} test{c.n === 1 ? "" : "s"}</p></> : <span className="text-muted">-</span>}</td>
                  <td className="px-3 py-3"><p className="font-semibold">{cell(r.call)}</p>{r.verdict && <p className="text-[11px] text-muted">{r.verdict}</p>}</td>
                  <td className="px-3 py-3 font-semibold">{cell(r.english)}</td>
                  <td className="px-3 py-3">{r.typing ? <><p className="font-semibold">{r.typing.wpm} wpm</p><p className="text-[11px] text-muted">{r.typing.accuracy}%</p></> : "-"}</td>
                  <td className="px-3 py-3 font-semibold">{cell(r.aptitude)}</td>
                  <td className="px-3 py-3 font-semibold">{cell(r.interview)}</td>
                  <td className="px-3 py-3 text-xs">
                    {r.availability ? (
                      <>
                        <p>Nights: <b>{r.availability.night}</b> · Rotational: <b>{r.availability.rotational}</b></p>
                        <p>Joins: <b>{r.availability.joining}</b></p>
                        <p className="text-muted">{r.availability.location}{r.availability.pay ? ` · ₹${r.availability.pay.toLocaleString("en-IN")}/month` : ""}</p>
                      </>
                    ) : <span className="text-muted">-</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {r.results.length > 0 && <button className="text-brand" onClick={() => setOpen(open === r.key ? "" : r.key)}>{open === r.key ? "Hide" : "Details"}</button>}
                  </td>
                </tr>
                {open === r.key && (
                  <tr className="border-b border-line">
                    <td colSpan={10} className="space-y-6 bg-surface p-5">
                      {r.results.map((x) => (
                        <div key={x.kind} className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{x.kind === "call" ? "Customer call" : x.kind === "english" ? "Spoken English" : x.kind === "typing" ? "Typing" : "Aptitude"}</p>
                          <AssessmentResult result={x.result} forEmployer />
                        </div>
                      ))}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="p-5 text-sm text-muted">No one matches these filters.</p>}
      </section>
    </div>
  );
}
