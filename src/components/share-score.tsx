"use client";

import { useState } from "react";
import { SITE } from "@/lib/site";

const LINK = `${SITE}/?utm_source=share&utm_medium=social&utm_campaign=score_card`;

/** One tap to share a score card image (WhatsApp, Instagram, LinkedIn…). Falls back to download + WhatsApp text. */
export default function ShareScore({ kind, id, label = "Share my score", className = "btn-ghost", text }: { kind: "interview" | "english"; id: string; label?: string; className?: string; text: string }) {
  const [busy, setBusy] = useState(false);
  async function share() {
    setBusy(true);
    const message = `${text} Try it free: ${LINK}`;
    try {
      const res = await fetch(`/api/share-card/${kind}/${id}`);
      if (!res.ok) throw new Error("card");
      const blob = await res.blob();
      const file = new File([blob], "proveo-score.png", { type: "image/png" });
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: message });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "proveo-score.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    }
    setBusy(false);
  }
  return (
    <button type="button" onClick={share} disabled={busy} className={className}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" /></svg>
      {busy ? "Making your card…" : label}
    </button>
  );
}
