"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
type Mail = { at: number; to: string; subject: string; went: "sent" | "failed" | "test" };
const WENT = { sent: "arrives in support@proveo.in as a test", failed: "could not be sent", test: "kept here, not sent" };
/** Test copies only: move this clinic's clock and play the bank's answers. */
export function TestTools({ id, now, days, bank, practice, outbox, live }: { id: string; now: string; days: number; bank: string; practice: boolean; outbox: Mail[]; live: boolean }) {
  const [busy, setBusy] = useState(""), [see, setSee] = useState(-1), [err, setErr] = useState(""), router = useRouter();
  const go = (key: string, body: object) => async () => { setBusy(key); const r = await send("/api/test", { id, ...body }); setErr(r.error || ""); setBusy(""); router.refresh(); };
  const b = (k: string, body: object, text: string) => <button key={k} type="button" disabled={Boolean(busy)} onClick={go(k, body)}>{busy === k ? "Working" : text}</button>;
  const running = practice && ["authenticated", "active", "pending"].includes(bank);
  return (<section className="ttools" aria-label="Test tools"><h2>Test tools</h2>
    <p>Today, for this clinic, is <b>{now}</b>{days ? ` (moved ${days} ${days === 1 ? "day" : "days"} ahead)` : ""}.</p>
    <div className="chipset">{b("1", { act: "travel", days: 1 }, "1 day later")}{b("7", { act: "travel", days: 7 }, "7 days later")}{b("30", { act: "travel", days: 30 }, "30 days later")}{days > 0 && b("0", { act: "travel", days: -days }, "Back to today")}</div>
    {running ? <><p>Let the practice bank answer:</p><div className="chipset">{b("c", { act: "bank", event: "charged" }, "Payment works")}{b("p", { act: "bank", event: "pending" }, "Payment fails")}{b("h", { act: "bank", event: "halted" }, "All tries fail")}{b("x", { act: "bank", event: "cancelled" }, "Stopped in the UPI app")}</div></> : live && <p className="small">Turn on Autopay to try a payment that works, fails or is stopped.</p>}
    {live && <p><a href={`/practice/wa/${id}`}>Open the practice WhatsApp phones</a></p>}
    <details><summary>Emails so far ({outbox.length})</summary>{outbox.length ? <ul className="mails">{outbox.map((m, i) => <li key={`${m.at}${i}`}><button type="button" aria-expanded={see === i} onClick={() => setSee(see === i ? -1 : i)}><b>{m.subject}</b><span>To {m.to}, {WENT[m.went]}</span></button>{see === i && <iframe src={`/practice/mail/${id}?n=${i}`} title={m.subject} />}</li>)}</ul> : <p>None yet.</p>}</details>
    <p className="err" role="alert">{err}</p></section>);
}
