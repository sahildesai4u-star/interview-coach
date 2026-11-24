"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Invite = {
  id: string;
  token: string;
  cv_screen_id: string;
  email: string | null;
  email_status: string;
  sent_at: string | null;
  reminded_at: string | null;
  consent_at: string | null;
  interview_id: string | null;
  expires_at: string;
  created_at: string;
};

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function InvitesList({ invites, names }: { invites: Invite[]; names: Record<string, string> }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  if (!invites.length) return <p className="card text-sm text-muted">No invitations yet. Invite candidates from the hiring board.</p>;

  async function copy(link: string) {
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopied(link);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="card overflow-x-auto !p-0">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs uppercase text-muted">
            <th className="px-5 py-3 font-semibold">Candidate</th>
            <th className="px-3 py-3 font-semibold">Email</th>
            <th className="px-3 py-3 font-semibold">Progress</th>
            <th className="px-3 py-3 font-semibold">Expires</th>
            <th className="px-5 py-3"><span className="sr-only">Link</span></th>
          </tr>
        </thead>
        <tbody>
          {invites.map((i) => {
            const expired = !i.interview_id && new Date(i.expires_at) < new Date();
            const link = `${origin}/invite/${i.token}`;
            const progress = i.interview_id ? "Started or finished" : i.consent_at ? "Starting" : expired ? "Expired" : "Not started";
            const mail =
              i.email_status === "sent" ? `Emailed ${i.sent_at ? fmt(i.sent_at) : ""}${i.reminded_at ? ` · reminded ${fmt(i.reminded_at)}` : ""}`
              : i.email_status === "link_only" ? "Has an account: send the link"
              : i.email_status === "failed" ? "Email failed: send the link"
              : "Sending…";
            return (
              <tr key={i.id} className="border-b border-line last:border-0">
                <td className="px-5 py-3">
                  <Link href={`/employers/candidates/${i.cv_screen_id}`} className="font-medium hover:text-brand">{names[i.cv_screen_id] || "Candidate"}</Link>
                  <p className="text-xs text-muted">{i.email}</p>
                </td>
                <td className={`px-3 py-3 text-xs ${i.email_status === "sent" ? "text-muted" : "text-amber-700"}`}>{mail}</td>
                <td className="px-3 py-3 text-xs">{progress}</td>
                <td className="px-3 py-3 text-xs text-muted">{fmt(i.expires_at)}</td>
                <td className="px-5 py-3 text-right">
                  {!i.interview_id && !expired && origin && (
                    <button className="btn-ghost !px-3 !py-1 text-xs" onClick={() => copy(link)}>{copied === link ? "Copied" : "Copy link"}</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-5 py-3 text-xs text-muted">Candidates who haven&apos;t started get one reminder email after 3 days. Invitations expire after 14 days.</p>
    </div>
  );
}
