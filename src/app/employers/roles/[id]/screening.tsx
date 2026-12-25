"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ORG_MAX_CV_BYTES, ORG_SCREEN_BATCH, ORG_SCREEN_BATCH_BYTES } from "@/lib/config";
import { screenLabel, type CvScreenRow } from "@/lib/employers-shared";
import { sendRequest } from "@/lib/client/send-request";

type Outcome = { name: string; status: "ok" | "duplicate" | "failed" | "quota"; message?: string };

function band(pct: number) {
  if (pct >= 80) return "bg-emerald-50 text-emerald-700";
  if (pct >= 60) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600"; // neutral on purpose: a low match is a prompt to look, not a verdict
}

/** Splits files into batches of up to ORG_SCREEN_BATCH CVs and about 4 MB (the hosting body limit). */
function makeBatches(files: File[]) {
  const batches: File[][] = [];
  let cur: File[] = [];
  let bytes = 0;
  for (const f of files) {
    if (cur.length > 0 && (cur.length >= ORG_SCREEN_BATCH || bytes + f.size > ORG_SCREEN_BATCH_BYTES)) {
      batches.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(f);
    bytes += f.size;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

export default function Screening({
  roleId,
  initialThreshold,
  screens,
  canScreen,
  blockedMessage,
}: {
  roleId: string;
  initialThreshold: number;
  screens: CvScreenRow[];
  canScreen: boolean;
  blockedMessage: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [noticeOk, setNoticeOk] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [stopMessage, setStopMessage] = useState("");

  const [threshold, setThreshold] = useState(initialThreshold);
  const [showAll, setShowAll] = useState(false);
  const firstRender = useRef(true);

  // Save the slider position (a view preference) shortly after it stops moving.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/employers/roles/${roleId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ threshold }) }).catch(() => {});
    }, 700);
    return () => clearTimeout(t);
  }, [threshold, roleId]);

  function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}`));
      return [...prev, ...incoming.filter((f) => !seen.has(`${f.name}:${f.size}`))];
    });
  }

  async function run() {
    setRunning(true);
    setStopMessage("");
    setOutcomes([]);

    const results: Outcome[] = [];
    const sendable: File[] = [];
    for (const f of files) {
      const n = f.name.toLowerCase();
      if (!n.endsWith(".pdf") && !n.endsWith(".docx")) results.push({ name: f.name, status: "failed", message: "Only PDF or Word (.docx) files are supported." });
      else if (f.size > ORG_MAX_CV_BYTES) results.push({ name: f.name, status: "failed", message: "File is larger than 4 MB." });
      else sendable.push(f);
    }

    const batches = makeBatches(sendable);
    setProgress({ done: results.length, total: files.length });
    let done = results.length;

    for (const batch of batches) {
      const fd = new FormData();
      fd.append("roleId", roleId);
      fd.append("notice", noticeOk ? "1" : "");
      batch.forEach((f) => fd.append("files", f));
      let stop = "";
      try {
        const res = await sendRequest("/api/employers/screen", { method: "POST", body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          stop = json.error || "Something went wrong. Please try again.";
          batch.forEach((f) => results.push({ name: f.name, status: "failed", message: stop }));
        } else {
          const batchResults = json.results as Outcome[];
          results.push(...batchResults);
          if (batchResults.some((r) => r.status === "quota")) stop = "You've used all the screens on your plan.";
        }
      } catch {
        stop = "Connection lost. Files already screened are saved; upload the rest again.";
        batch.forEach((f) => results.push({ name: f.name, status: "failed", message: "Not screened (connection lost)." }));
      }
      done += batch.length;
      setProgress({ done: Math.min(done, files.length), total: files.length });
      router.refresh();
      if (stop) {
        setStopMessage(stop);
        // Anything left unsent is reported, never silently dropped.
        const sentNames = new Set(results.map((r) => r.name));
        sendable.filter((f) => !sentNames.has(f.name)).forEach((f) => results.push({ name: f.name, status: "failed", message: "Not screened." }));
        break;
      }
    }

    setOutcomes(results);
    setFiles([]);
    setRunning(false);
    router.refresh();
  }

  const aboveCount = screens.filter((s) => (s.match_pct ?? 0) >= threshold).length;
  const hidden = screens.length - aboveCount;
  const visible = screens.filter((s) => showAll || (s.match_pct ?? 0) >= threshold);
  const okCount = outcomes.filter((o) => o.status === "ok").length;
  const dupCount = outcomes.filter((o) => o.status === "duplicate").length;
  const problems = outcomes.filter((o) => o.status === "failed" || o.status === "quota");

  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">Screen CVs</h2>
          <p className="text-sm text-muted">Upload PDF or Word CVs, as many as you like (up to 4 MB each). Each is scored against the job description.</p>
        </div>

        {!canScreen ? (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{blockedMessage}</p>
        ) : (
          <>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); if (!running) addFiles(e.dataTransfer.files); }}
              onClick={() => !running && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !running) inputRef.current?.click(); }}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-brand bg-brand/5" : "border-line bg-paper hover:border-brand/50"}`}
            >
              <p className="font-medium">Drop CVs here, or click to choose files</p>
              <p className="mt-1 text-xs text-muted">PDF or .docx · screened {ORG_SCREEN_BATCH} at a time</p>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
              />
            </div>

            {files.length > 0 && !running && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm">
                  <b>{files.length}</b> file{files.length === 1 ? "" : "s"} ready ({(files.reduce((a, f) => a + f.size, 0) / 1048576).toFixed(1)} MB). Uses {files.length} screen{files.length === 1 ? "" : "s"}.
                </p>
                <label className="flex w-full items-start gap-2 text-xs text-muted">
                  <input type="checkbox" className="mt-0.5" checked={noticeOk} onChange={(e) => setNoticeOk(e.target.checked)} />
                  <span>These candidates applied to us or agreed to be considered, and our privacy notice tells them their CV may be screened with AI tools. Proveo processes these CVs on our behalf.</span>
                </label>
                <button className="btn-primary" onClick={run} disabled={!noticeOk}>Screen {files.length} CV{files.length === 1 ? "" : "s"}</button>
                <button className="text-sm text-muted hover:text-ink" onClick={() => setFiles([])}>Clear</button>
              </div>
            )}
          </>
        )}

        {running && (
          <div aria-live="polite">
            <p className="text-sm font-medium">{progress.done} of {progress.total} screened…</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">Keep this page open until it finishes.</p>
          </div>
        )}

        {!running && outcomes.length > 0 && (
          <div className="space-y-2 text-sm" aria-live="polite">
            <p>
              <b>{okCount}</b> screened{dupCount > 0 && <>, {dupCount} already in this role</>}{problems.length > 0 && <>, <span className="text-red-600">{problems.length} not screened</span></>}.
            </p>
            {stopMessage && <p className="text-amber-700">{stopMessage}</p>}
            {problems.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-muted">
                {problems.map((p, i) => <li key={i}><span className="text-ink">{p.name}</span>: {p.message}</li>)}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-semibold">Ranked candidates</h2>
            <p className="text-sm text-muted">
              {screens.length === 0 ? "No CVs screened yet." : <>Showing <b className="text-ink">{visible.length}</b> of {screens.length}{showAll ? "" : <> at or above {threshold}%</>}</>}
            </p>
          </div>
          {screens.length > 0 && (
            <div className="w-full sm:w-72">
              <label htmlFor="threshold" className="flex justify-between text-sm font-medium">
                <span>Show matches of at least</span>
                <span className="text-brand">{threshold}%</span>
              </label>
              <input
                id="threshold"
                type="range"
                min={0}
                max={100}
                step={5}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-1 w-full accent-brand"
              />
            </div>
          )}
        </div>

        {screens.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="py-2 pr-3 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Candidate</th>
                  <th className="py-2 pr-3 font-semibold">Match</th>
                  <th className="py-2 pr-3 font-semibold">Why</th>
                  <th className="py-2 pr-3 font-semibold">Missing must-haves</th>
                  <th className="py-2 font-semibold"><span className="sr-only">CV</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s, i) => (
                  <tr key={s.id} className="border-b border-line align-top last:border-0">
                    <td className="py-3 pr-3 text-muted">{i + 1}</td>
                    <td className="py-3 pr-3">
                      <p className="font-medium">{screenLabel(s)}</p>
                      {s.candidate_email && <p className="text-xs text-muted">{s.candidate_email}</p>}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${band(s.match_pct ?? 0)}`}>{s.match_pct == null ? "Direct" : `${s.match_pct}%`}</span>
                    </td>
                    <td className="py-3 pr-3 text-muted">{s.summary}</td>
                    <td className="py-3 pr-3">
                      {s.missing_must_haves.length === 0 ? (
                        <span className="text-xs text-muted">None found</span>
                      ) : (
                        <ul className="list-disc space-y-0.5 pl-4 text-xs">{s.missing_must_haves.map((m) => <li key={m}>{m}</li>)}</ul>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <a href={`/api/employers/screens/${s.id}/cv`} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-brand">Open CV</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {screens.length > 0 && hidden > 0 && (
          <button className="btn-ghost" onClick={() => setShowAll((v) => !v)}>
            {showAll ? `Hide the ${hidden} below ${threshold}%` : `Show the ${hidden} below ${threshold}%`}
          </button>
        )}

        <p className="text-xs text-muted">
          Match % is an AI estimate of how well a CV fits your job description. It helps you decide whom to look at first. It never rejects anyone, nothing is deleted, and you can open every CV, including those hidden by the filter.
        </p>
      </section>
    </div>
  );
}
