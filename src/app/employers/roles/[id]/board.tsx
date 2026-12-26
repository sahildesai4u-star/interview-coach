"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { boardColumn, COLUMNS, screenLabel, type BoardScreen, type Decision } from "@/lib/employers-shared";
import { sendRequest } from "@/lib/client/send-request";

type InviteResult = { screenId: string; name: string; status: string; message?: string; link?: string };

function Stars({ n }: { n: number | null }) {
  if (!n) return null;
  return <span className="text-xs text-amber-600" aria-label={`${n} of 5 stars`}>{"★".repeat(n)}<span className="text-line">{"★".repeat(5 - n)}</span></span>;
}

export default function Board({
  roleId,
  threshold,
  locked,
  canInvite,
  screens,
  scores,
}: {
  roleId: string;
  threshold: number;
  locked: boolean;
  canInvite: boolean;
  screens: BoardScreen[];
  scores: Record<string, number>;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [showBelow, setShowBelow] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [inviteResults, setInviteResults] = useState<InviteResult[] | null>(null);
  const [share, setShare] = useState<{ link: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState("");

  const byCol = useMemo(() => {
    const m = new Map<string, BoardScreen[]>();
    for (const c of COLUMNS) m.set(c.id, []);
    for (const s of screens) m.get(boardColumn(s))!.push(s);
    for (const list of m.values()) list.sort((a, b) => (scores[b.id] ?? b.match_pct ?? 0) - (scores[a.id] ?? a.match_pct ?? 0));
    return m;
  }, [screens, scores]);

  const newAbove = screens.filter((s) => s.status === "screened" && !s.decision && (s.match_pct ?? 0) >= threshold).length;
  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function move(id: string, decision: Decision | null) {
    setError("");
    const res = await sendRequest(`/api/employers/screens/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) });
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || "Couldn't move the candidate.");
    router.refresh();
  }

  async function invite(body: Record<string, unknown>) {
    setBusy("invite");
    setError("");
    setInviteResults(null);
    const res = await sendRequest("/api/employers/invites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleId, ...body }) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't send invitations.");
    setInviteResults(json.results);
    setSelected([]);
    router.refresh();
  }

  async function makeShare() {
    setBusy("share");
    setError("");
    const res = await sendRequest("/api/employers/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleId, screenIds: selected }) });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(json.error || "Couldn't create the link.");
    setShare(json);
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(text);
    setTimeout(() => setCopied(""), 1500);
  }

  if (screens.length === 0) {
    return (
      <div className="card text-center">
        <p className="font-semibold">No candidates yet</p>
        <p className="mt-1 text-sm text-muted">Upload CVs to rank them against the job description.</p>
        <Link href={`/employers/roles/${roleId}?tab=screen`} className="btn-primary mt-4">Upload CVs</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Move candidates as your team decides. The AI never moves anyone.</p>
        {canInvite && (
          <button className="btn-primary" disabled={!locked || newAbove === 0 || busy !== ""} onClick={() => invite({ aboveThreshold: true })} title={!locked ? "Lock the question bank first" : undefined}>
            {busy === "invite" ? "Sending invitations…" : `Invite everyone ≥ ${threshold}% (${newAbove})`}
          </button>
        )}
      </div>
      {!locked && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Lock the question bank (Questions tab) before inviting candidates.</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {inviteResults && (
        <div className="card space-y-2 text-sm" aria-live="polite">
          <div className="flex items-center justify-between">
            <p className="font-semibold">
              {inviteResults.filter((r) => r.status === "sent").length} emailed
              {inviteResults.filter((r) => r.status === "link_only" || r.status === "failed").length > 0 && <> · {inviteResults.filter((r) => r.status === "link_only" || r.status === "failed").length} need the link sent by you</>}
              {inviteResults.filter((r) => r.status === "skipped").length > 0 && <> · {inviteResults.filter((r) => r.status === "skipped").length} skipped</>}
            </p>
            <button className="text-muted hover:text-ink" onClick={() => setInviteResults(null)} aria-label="Close">✕</button>
          </div>
          <ul className="divide-y divide-line">
            {inviteResults.map((r) => (
              <li key={r.screenId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><b>{r.name}</b> <span className="text-muted">{r.status === "sent" ? "· email sent" : r.message ? `· ${r.message}` : ""}</span></span>
                {r.link && r.status !== "sent" && <button className="btn-ghost !py-1 text-xs" onClick={() => copy(r.link!)}>{copied === r.link ? "Copied" : "Copy link"}</button>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative -mx-4 overflow-x-auto px-4 pb-2">
        <div className="grid min-w-[1100px] grid-cols-6 gap-3">
          {COLUMNS.map((col) => {
            let list = byCol.get(col.id)!;
            const hidden = col.id === "screened" && !showBelow ? list.filter((s) => (s.match_pct ?? 0) < threshold).length : 0;
            if (col.id === "screened" && !showBelow) list = list.filter((s) => (s.match_pct ?? 0) >= threshold);
            return (
              <section key={col.id} aria-label={col.label} className="flex flex-col rounded-2xl bg-deep p-2.5">
                <div className="flex items-center justify-between px-1.5 pb-2">
                  <h2 className="text-xs font-semibold text-muted">{col.label}</h2>
                  <span className="chip">{byCol.get(col.id)!.length}</span>
                </div>
                <div className="space-y-2">
                  {list.map((s) => {
                    const sel = selected.includes(s.id);
                    return (
                      <div key={s.id} className={`rounded-xl border bg-surface p-3 transition ${sel ? "border-brand" : "border-transparent hover:border-line"}`}>
                        <div className="flex items-start gap-2">
                          <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={sel} onChange={() => toggle(s.id)} aria-label={`Select ${screenLabel(s)}`} />
                          <Link href={`/employers/candidates/${s.id}`} className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold hover:text-brand">{screenLabel(s)}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="chip" title={s.match_pct == null ? "Invited directly, CV not scored" : "CV match"}>{s.match_pct == null ? "Direct invite" : `CV ${s.match_pct}%`}</span>
                              {scores[s.id] !== undefined && <span className="chip !bg-brand-dark/25 !text-brand" title="Interview score">Int. {scores[s.id]}</span>}
                              {s.status === "started" && <span className="chip !bg-amber-50 !text-amber-700">In progress</span>}
                            </div>
                            <div className="mt-1"><Stars n={s.rating} /></div>
                          </Link>
                        </div>
                        <select
                          aria-label={`Move ${screenLabel(s)}`}
                          className="mt-2 w-full rounded-lg border border-line bg-deep px-2 py-1 text-xs text-muted"
                          value={s.decision || ""}
                          onChange={(e) => move(s.id, (e.target.value || null) as Decision | null)}
                        >
                          <option value="">{s.decision ? "Clear decision" : "Move to…"}</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="hired">Hired</option>
                          <option value="not_progressing">Not progressing</option>
                        </select>
                      </div>
                    );
                  })}
                  {hidden > 0 && (
                    <button className="w-full rounded-xl border border-dashed border-line p-2 text-xs text-muted hover:text-ink" onClick={() => setShowBelow(true)}>
                      Show {hidden} below {threshold}%
                    </button>
                  )}
                  {col.id === "screened" && showBelow && (
                    <button className="w-full p-1 text-xs text-muted hover:text-ink" onClick={() => setShowBelow(false)}>Hide those below {threshold}%</button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {selected.length > 0 && (
        <div className="sticky bottom-4 z-10 mx-auto flex w-fit flex-wrap items-center gap-2 rounded-[12px] border border-line bg-surface/95 px-4 py-2 shadow-2xl shadow-black/50 backdrop-blur">
          <span className="px-2 text-sm font-semibold">{selected.length} selected</span>
          {canInvite && <button className="btn-primary !py-1.5" disabled={!locked || busy !== ""} onClick={() => invite({ screenIds: selected })}>Invite to interview</button>}
          <Link
            href={`/employers/roles/${roleId}/compare?ids=${selected.slice(0, 3).join(",")}`}
            className={`btn-ghost !py-1.5 ${selected.length < 2 || selected.length > 3 ? "pointer-events-none opacity-50" : ""}`}
            aria-disabled={selected.length < 2 || selected.length > 3}
          >
            Compare {selected.length > 3 ? "(max 3)" : ""}
          </Link>
          <button className="btn-ghost !py-1.5" disabled={busy !== "" || selected.length > 10} onClick={makeShare}>{busy === "share" ? "Creating…" : "Share with manager"}</button>
          <button className="px-2 text-sm text-muted hover:text-ink" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {share && (
        <div className="card space-y-2" aria-live="polite">
          <p className="font-semibold">Read-only link for your hiring manager</p>
          <p className="text-xs text-muted">Anyone with this link can view these candidates until {new Date(share.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}. No sign-in needed.</p>
          <div className="flex gap-2">
            <input className="input" readOnly value={share.link} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn-primary" onClick={() => copy(share.link)}>{copied === share.link ? "Copied" : "Copy"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
