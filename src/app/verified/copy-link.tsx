"use client";

import { useState } from "react";

export default function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn-primary !py-2"
      onClick={async () => {
        try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* clipboard blocked */ }
      }}
    >
      {done ? "Copied" : "Copy link"}
    </button>
  );
}
