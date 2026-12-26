"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendRequest } from "@/lib/client/send-request";

// Shows when the job posting ends (and that CVs are deleted then), with "change date" and "close now".
export default function PostingDates({ roleId, endsAt, createdAt, open, deletedAt }: { roleId: string; endsAt: string; createdAt: string; open: boolean; deletedAt: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const toYmd = (d: Date) => new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
  const [date, setDate] = useState(toYmd(new Date(endsAt)));
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const daysLeft = Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86400000);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setMsg("");
    const res = await sendRequest(`/api/employers/roles/${roleId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(json.error || "Couldn't save.");
    setEditing(false);
    router.refresh();
  }

  if (!open) {
    return (
      <p className="rounded-2xl border border-line bg-raised/60 p-4 text-sm">
        <b>This posting ended{deletedAt ? ` on ${fmt(deletedAt)}` : ""}.</b> Candidates&apos; CVs have been deleted; their scores and interview reports are still here. To hire again, create a new posting.
      </p>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm ${daysLeft <= 5 ? "border-amber-200 bg-amber-50" : "border-line bg-white"}`}>
      {!editing ? (
        <>
          <p className="min-w-56 flex-1">
            Posting ends <b>{fmt(endsAt)}</b> ({daysLeft <= 1 ? "today" : `${daysLeft} days left`}). Candidates&apos; CVs are deleted when it ends.
          </p>
          <div className="flex items-center gap-4">
          <button className="py-1.5 text-sm font-semibold text-brand" onClick={() => setEditing(true)} disabled={busy}>Change date</button>
          <button
            className="py-1.5 text-sm text-muted hover:text-red-600"
            disabled={busy}
            onClick={() => { if (confirm("Close this posting now? All candidates' CVs for it are deleted straight away. Scores and reports stay.")) patch({ closeNow: true }); }}
          >
            Close now
          </button>
          </div>
        </>
      ) : (
        <>
          <label className="text-sm" htmlFor="ends-on-edit">New end date</label>
          <input id="ends-on-edit" type="date" className="input !w-auto" min={toYmd(new Date(Date.now() + 86400000))} max={toYmd(new Date(new Date(createdAt).getTime() + 45 * 86400000))} value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="btn-primary !py-1.5" disabled={busy} onClick={() => patch({ endsOn: date })}>Save</button>
          <button className="text-sm text-muted" onClick={() => setEditing(false)}>Cancel</button>
          <span className="w-full text-xs text-muted">A posting can run for up to 45 days from when it was created.</span>
        </>
      )}
      {msg && <p className="w-full text-sm text-red-600">{msg}</p>}
    </div>
  );
}
