"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "@/lib/client/send-request";

export default function DirectInvite({ roleId, canInvite, blockedMessage, defaultMode }: { roleId: string; canInvite: boolean; blockedMessage: string; defaultMode: "audio" | "video" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"audio" | "video">(defaultMode);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ message: string; link: string } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Upload the candidate's CV.");
    setBusy(true);
    setError("");
    setDone(null);
    const fd = new FormData();
    fd.set("roleId", roleId);
    fd.set("name", name);
    fd.set("email", email);
    fd.set("mode", mode);
    fd.set("file", file);
    const res = await sendRequest("/api/employers/direct-invite", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error || "Something went wrong. Please try again.");
    setDone({ message: json.message, link: json.link });
    setName("");
    setEmail("");
    setFile(null);
    router.refresh();
  }

  if (!canInvite) return <p className="card text-sm text-muted">{blockedMessage}</p>;

  return (
    <form onSubmit={send} className="card max-w-2xl space-y-4">
      <div>
        <h2 className="font-semibold">Invite someone directly</h2>
        <p className="text-sm text-muted">For a person you already have: type their name and email, upload their CV and choose the interview type. It uses one interview from your plan. No CV screen is used and the candidate pays nothing.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="di-name">Name</label>
          <input id="di-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="di-email">Email</label>
          <input id="di-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="di-cv">CV (PDF or Word, up to 4 MB)</label>
          <input id="di-cv" type="file" accept=".pdf,.docx" className="input" required onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
        <div>
          <label className="label" htmlFor="di-mode">Interview type</label>
          <select id="di-mode" className="input" value={mode} onChange={(e) => setMode(e.target.value === "audio" ? "audio" : "video")}>
            <option value="video">Video (camera and microphone)</option>
            <option value="audio">Audio only</option>
          </select>
        </div>
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? "Sending…" : "Send invitation"}</button>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      {done && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          <p>{done.message}</p>
          <p className="mt-1 break-all text-xs">{done.link}</p>
        </div>
      )}
    </form>
  );
}
