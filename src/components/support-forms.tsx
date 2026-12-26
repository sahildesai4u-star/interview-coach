"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export function NewTicketForm({
  categories,
  interviews,
  defaultInterview,
}: {
  categories: { value: string; label: string }[];
  interviews: { id: string; label: string }[];
  defaultInterview?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const res = await sendRequest("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: f.get("subject"),
        category: f.get("category"),
        message: f.get("message"),
        interviewId: f.get("interviewId") || undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Couldn't send.");
    router.push(`/support/${json.id}`);
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h2 className="font-semibold">Raise a new ticket</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="t-cat">What's it about?</label>
          <select id="t-cat" name="category" className="input" defaultValue={defaultInterview ? "report" : "technical"}>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="t-int">Related interview (optional)</label>
          <select id="t-int" name="interviewId" className="input" defaultValue={defaultInterview || ""}>
            <option value="">None</option>
            {interviews.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="t-sub">Subject</label>
        <input id="t-sub" name="subject" required maxLength={140} className="input" placeholder="e.g. Paid but report didn't unlock" />
      </div>
      <div>
        <label className="label" htmlFor="t-msg">Describe the issue</label>
        <textarea id="t-msg" name="message" required className="input min-h-32" placeholder="What happened? For payments, include the Razorpay payment ID if you have it." />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="btn-primary">{busy ? "Sending…" : "Send ticket"}</button>
    </form>
  );
}

export function ReplyBox({
  endpoint,
  admin = false,
  currentStatus,
}: {
  endpoint: string;
  admin?: boolean;
  currentStatus?: string;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [status, setStatus] = useState(currentStatus || "in_progress");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(statusOnly = false) {
    setBusy(true);
    setError("");
    const res = await sendRequest(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(admin ? { message: statusOnly ? "" : text, status } : { message: text }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Couldn't send.");
    setText("");
    router.refresh();
  }

  return (
    <div className="card space-y-3">
      <textarea aria-label="Your reply" className="input min-h-28" placeholder={admin ? "Reply to the customer…" : "Add a reply…"} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy || !text.trim()} className="btn-primary" onClick={() => send(false)}>{busy ? "Sending…" : "Send reply"}</button>
        {admin && (
          <>
            <select aria-label="Ticket status" className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <button disabled={busy} className="btn-ghost" onClick={() => send(true)}>Update status only</button>
          </>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
