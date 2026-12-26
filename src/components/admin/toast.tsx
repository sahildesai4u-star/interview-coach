"use client";
import { useEffect, useState } from "react";
type T = { id: number; text: string; bad?: boolean };
let n = 0;
export const toast = (text: string, bad = false) => window.dispatchEvent(new CustomEvent("adm-toast", { detail: { id: ++n, text, bad } }));
export function Toasts() {
  const [list, set] = useState<T[]>([]);
  useEffect(() => {
    const on = (e: Event) => { const t = (e as CustomEvent<T>).detail; set((l) => [...l.slice(-2), t]); setTimeout(() => set((l) => l.filter((x) => x.id !== t.id)), t.bad ? 7000 : 4200); };
    window.addEventListener("adm-toast", on);
    return () => window.removeEventListener("adm-toast", on);
  }, []);
  return <div className="toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className="toast" data-bad={t.bad || undefined}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={t.bad ? "#ffd0cb" : "var(--mark)"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.bad ? "M12 5v9M12 18.5v.1" : "M4.5 12.5l5 5L20 7"} /></svg>{t.text}</div>)}</div>;
}
