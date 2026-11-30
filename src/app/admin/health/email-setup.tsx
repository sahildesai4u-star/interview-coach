"use client";

import { useState } from "react";

export default function EmailSetup() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-2">
      <button
        className="btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await fetch("/api/admin/email-setup", { method: "POST" });
          const j = await res.json().catch(() => ({}));
          setMsg(j.message || j.error || "Done.");
          setBusy(false);
        }}
      >
        {busy ? "Connecting…" : "Connect inbound email"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}
