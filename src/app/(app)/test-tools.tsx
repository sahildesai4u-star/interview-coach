"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
/** Test copies only: move this clinic's clock and play the bank's answers. */
export function TestTools({ id, now, days, bank, practice, outbox, live }: { id: string; now: string; days: number; bank: string; practice: boolean; outbox: { at: number; to: string; subject: string; text: string }[]; live: boolean }) {
  const [busy, setBusy] = useState(""), [err, setErr] = useState(""), router = useRouter();
  const go = (key: string, body: object) => async () => { setBusy(key); const r = await send("/api/test", { id, ...body }); setErr(r.error || ""); setBusy(""); router.refresh(); };
  const B = ({ k, body, children }: { k: string; body: object; children: string }) => <button type="button" disabled={Boolean(busy)} onClick={go(k, body)}>{busy === k ? "Working" : children}</button>;
  const running = practice && ["authenticated", "active", "pending"].includes(bank);
  return (<section className="ttools" aria-label="Test tools"><h2>Test tools</h2>
    <p>Today, for this clinic, is <b>{now}</b>{days ? ` (moved ${days} ${days === 1 ? "day" : "days"} ahead)` : ""}.</p>
    <div className="chipset"><B k="1" body={{ act: "travel", days: 1 }}>1 day later</B><B k="7" body={{ act: "travel", days: 7 }}>7 days later</B><B k="30" body={{ act: "travel", days: 30 }}>30 days later</B>{days > 0 && <B k="0" body={{ act: "travel", days: -days }}>Back to today</B>}</div>
    {running ? <><p>Let the practice bank answer:</p><div className="chipset"><B k="c" body={{ act: "bank", event: "charged" }}>Payment works</B><B k="p" body={{ act: "bank", event: "pending" }}>Payment fails</B><B k="h" body={{ act: "bank", event: "halted" }}>All tries fail</B><B k="x" body={{ act: "bank", event: "cancelled" }}>Stopped in the UPI app</B></div></> : live && <p className="small">Turn on Autopay to try a payment that works, fails or is stopped.</p>}
    <details><summary>Emails that would have gone out ({outbox.length})</summary>{outbox.length ? <ul>{outbox.map((m, i) => <li key={i}><b>{m.subject}</b><p>{m.text}</p></li>)}</ul> : <p>None yet.</p>}</details>
    <p className="err" role="alert">{err}</p></section>);
}
