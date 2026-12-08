"use client";

import { useState } from "react";

// An email address with a one-tap copy button.
export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  }
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded-full border border-line bg-surface text-sm">
      <a href={`mailto:${email}`} className="flex items-center gap-2 px-3.5 py-1.5 text-ink hover:bg-deep">
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-muted" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="2.5" y="4.5" width="15" height="11" rx="2" /><path d="m3 5.5 7 5.5 7-5.5" /></svg>
        {email}
      </a>
      <button type="button" onClick={copy} className="border-l border-line px-3 text-muted hover:bg-deep hover:text-ink" aria-label={copied ? "Copied" : `Copy ${email}`}>
        {copied ? (
          <svg viewBox="0 0 20 20" className="h-4 w-4 text-brand" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4.5 10.5 3.5 3.5 7.5-8" /></svg>
        ) : (
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 0 4 5v6.5A1.5 1.5 0 0 0 5.5 13H7" /></svg>
        )}
      </button>
    </span>
  );
}
