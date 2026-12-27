"use client";
import { useState, type FormEvent } from "react";
import { send } from "@/components/api";
import { TRADE } from "@/lib/trades";
import { TRADES, type TradeId } from "@/lib/types";
const WHEN_TEXT = { now: "As soon as I can", months: "In a month or two", look: "Just looking for now" } as const;
/** Four things and a button. Works without an account, and while applications are closed. */
export function InterestForm({ trade, name = "", soon }: { trade: TradeId; name?: string; /** Building isn't open yet. */ soon?: boolean }) {
  const [t, setT] = useState<TradeId>(trade), [when, setWhen] = useState<keyof typeof WHEN_TEXT>(soon ? "now" : "months"), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState<"" | "mail" | "phone">("");
  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget)), r = await send<{ ok: boolean; mail: boolean }>("/api/interest", { ...f, trade: t, when });
    setBusy(false);
    if (r.error) setErr(r.error); else setDone(r.mail ? "mail" : "phone");
  }
  if (done) return <div className="enq-card leftit" role="status"><h3>Thank you. We have your name</h3><p>{done === "mail" ? soon ? "We’ve sent you a short email, and we write again on the day building opens." : "We’ve sent you a short email with a link, so you can start any day you like." : soon ? "We’ll call or message on that number when building opens." : "We’ll call or message on that number around the time you picked."}</p></div>;
  return (<form className="enq-card stack leftit" onSubmit={go} noValidate>
    <label>What do you run?<select value={t} onChange={(e) => setT(e.target.value as TradeId)}>{TRADES.map((x) => <option key={x} value={x}>{TRADE[x].label}</option>)}</select></label>
    {t === "other" && <label>What is it?<input name="kind" maxLength={60} placeholder="For example wedding photography" /></label>}
    <label>Name on your board, if you have one<input name="business" defaultValue={name} autoComplete="organization" maxLength={70} /></label>
    <div className="duo"><label>Your name<input name="name" autoComplete="name" maxLength={60} /></label><label>Area and city<input name="area" maxLength={70} /></label></div>
    <label>Email or mobile number<input name="contact" autoComplete="email" maxLength={120} /></label>
    <fieldset className="chips"><legend>When would you like it?</legend>{(Object.keys(WHEN_TEXT) as (keyof typeof WHEN_TEXT)[]).map((x) => <label key={x}><input type="radio" name="when" checked={when === x} onChange={() => setWhen(x)} /><span>{WHEN_TEXT[x]}</span></label>)}</fieldset>
    <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <button className="btn btn-primary" disabled={busy}>{busy ? "Saving" : "Leave my name"}</button><p className="err" role="alert">{err}</p>
  </form>);
}
