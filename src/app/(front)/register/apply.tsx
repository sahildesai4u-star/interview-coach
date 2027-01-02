"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { send } from "@/components/api";
import { useDrawn } from "@/components/art";
import { SiteCard } from "@/front/card";
import { richForKind } from "@/lib/rich";
import { slugify, slugProblem } from "@/lib/slug";
import { phoneNumber } from "@/lib/phone";
import { kindIn, leftOut, TRADE } from "@/lib/trades";
import { TRADES, type TradeId } from "@/lib/types";
import { CodeForm } from "../code-form";
import { GoogleButton } from "../google-button";
const KEEP = "clinic-application";

/** The drawing for a kind, from "salon 2". */
const drawing = (x: string) => { const [t, n] = x.split(" ") as [TradeId, string]; return { trade: t, rich: richForKind(t, Number(n)) }; };
type Check = { slug: string; free?: boolean; why?: string; ideas?: string[] };
export function Apply({ root, name, kind, trade, email, google, back, off }: { root: string; name: string; kind: string; trade: TradeId | null; email: string; google: boolean; back: boolean; /** Kinds that Proveo has closed for now. */ off: TradeId[] }) {
  const [step, setStep] = useState(0), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ trade: trade ?? ("" as TradeId | ""), clinic: name, kind: trade ? (trade === "other" ? "" : kindIn(trade, kind).label) : "", slug: "", doctor: "", area: "", phone: "", role: "Owner", allowed: false });
  const [own, setOwn] = useState(false), [check, setCheck] = useState<Check>({ slug: "" });
  const top = useRef<HTMLHeadingElement>(null), first = useRef(true);
  const slug = own ? slugify(f.slug) : slugify(f.clinic), tr: TradeId = f.trade || "other", T = TRADE[tr], k = kindIn(tr, f.kind), out = f.trade && f.trade !== "clinic" ? leftOut(f.kind) ?? leftOut(f.clinic) : null;
  const look = useDrawn(`${tr} ${Math.max(0, T.kinds.indexOf(k))}`, (x) => [drawing(x).rich.idea]), art = useMemo(() => drawing(look), [look]);
  const set = <K extends keyof typeof f>(key: K, v: (typeof f)[K]) => { setErr(""); setF((x) => ({ ...x, [key]: v })); };
  useEffect(() => { if (first.current) first.current = false; else { top.current?.focus(); scrollTo({ top: 0 }); } }, [step]);
  useEffect(() => {
    if (!slug) return setCheck({ slug });
    const why = slugProblem(slug);
    setCheck({ slug, ...(why ? { free: false, why } : {}) });
    if (why) return;
    const t = setTimeout(async () => { const r = await fetch(`/api/slug?s=${encodeURIComponent(slug)}&trade=${tr}&area=${encodeURIComponent(f.area.split(",")[0])}`).then((x) => x.json()).catch(() => null); if (r) setCheck((c) => (c.slug === slug ? { ...r, slug } : c)); }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);
  // Google's page replaces this one, so what was typed waits in this tab and comes back.
  useEffect(() => {
    if (!back) return;
    try { const v = JSON.parse(sessionStorage.getItem(KEEP) || "null") as { f: typeof f; own: boolean } | null; if (v) { setF((x) => ({ ...x, ...v.f })); setOwn(v.own); setStep(2); sessionStorage.removeItem(KEEP); } } catch { /* start again */ }
  }, [back]);
  const keep = () => { try { sessionStorage.setItem(KEEP, JSON.stringify({ f, own })); } catch { /* private window */ } };
  function next() {
    if (step === 0) {
      if (!f.trade) return setErr("Please pick what you run.");
      if (off.includes(f.trade)) return setErr("We aren’t starting new sites for this kind of business just now. You can leave your name above.");
      if (f.clinic.trim().length < 3) return setErr("Please write the name on your board.");
      if (f.trade === "other" && f.kind.trim().length < 3) return setErr("Please say what you do, in a word or two.");
      if (out) return setErr(`We don’t open sites for ${out.what} yet, because ${out.why}.`);
      if (check.free === false) return setErr(`Please pick another address. ${check.why || ""}`);
      if (check.free === undefined) return setErr("Still checking the address. Please try again in a moment.");
    }
    if (step === 1) {
      if (f.doctor.trim().length < 3 || f.area.trim().length < 3) return setErr(`Please fill in the ${T.head.toLowerCase()} and the area.`);
      if (!phoneNumber(f.phone)) return setErr("Please check the phone number. It needs 10 digits.");
      if (!f.allowed) return setErr("Please tick the box to go on.");
    }
    setErr(""); setStep(step + 1);
  }
  async function finish(go = "") {
    // This email has an authenticator, so its code comes first. The form waits in this tab.
    if (go === "/login/second") { keep(); location.assign("/login/second?next=start"); return; }
    setBusy(true);
    const r = await send<{ id: string }>("/api/apply", { ...f, slug });
    if (r.id) { location.assign(`/c/${r.id}`); return; }
    setBusy(false); setErr(r.error || "");
    return r.error;
  }
  return (
    <div className="apply">
      <div className="enq-card">
        <ol className="where" aria-label="Steps">{["Name and address", "Who and where", "Your email"].map((x, i) => <li key={x} aria-current={i === step ? "step" : undefined} className={i < step ? "done" : ""}>{x}</li>)}</ol>
        <h1 ref={top} tabIndex={-1}>{["What does your board say?", `Who runs the ${T.one}?`, "Where can we write to you?"][step]}</h1>
        {step === 0 && <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
          <fieldset className="chips pickt"><legend>What do you run?</legend>{TRADES.map((x) => <label key={x}><input type="radio" name="trade" checked={x === f.trade} onChange={() => { setErr(""); setF((v) => ({ ...v, trade: x, kind: x === "other" ? "" : TRADE[x].kinds[0].label })); }} /><span>{TRADE[x].label}</span></label>)}</fieldset>
          {f.trade && off.includes(f.trade) && <p className="aside" role="status">We aren’t starting new sites for this kind of business just now. <a href={`/interest?trade=${f.trade}`}>Leave your name</a> and we’ll write to you on the day we do.</p>}
          <label>The name on your board<input value={f.clinic} maxLength={60} autoComplete="organization" onChange={(e) => set("clinic", e.target.value)} /></label>
          <label>Address on the internet<span className="addr"><input value={own ? f.slug : slug} maxLength={32} autoCapitalize="none" spellCheck={false} onChange={(e) => { setOwn(true); set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }} /><i>.{root}</i></span></label>
          <p className={`avail ${check.free ? "yes" : check.free === false ? "no" : ""}`} aria-live="polite">{!slug ? "Pick a name that people can spell." : check.free ? "This address is free." : check.free === false ? check.why : "Checking."}{check.ideas?.map((x) => <button key={x} type="button" onClick={() => { setOwn(true); set("slug", x); }}>{x}</button>)}</p>
          {f.trade === "other" ? <label>What do you do?<input value={f.kind} maxLength={60} onChange={(e) => set("kind", e.target.value)} /><small>For example wedding photography, or tent and decoration</small></label> : f.trade && <fieldset className="chips"><legend>What kind of {T.one}?</legend>{T.kinds.map((x) => <label key={x.label}><input type="radio" name="kind" checked={x.label === f.kind} onChange={() => set("kind", x.label)} /><span>{x.label}</span></label>)}</fieldset>}
          <button className="btn btn-primary">Next</button>
        </form>}
        {step === 1 && <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
          <label>{T.head}<input value={f.doctor} maxLength={70} autoComplete="name" placeholder={tr === "clinic" ? "Dr. " : ""} onChange={(e) => set("doctor", e.target.value)} /></label>
          <label>Area and city<input value={f.area} maxLength={70} onChange={(e) => set("area", e.target.value)} /><small>For example Nerul, Navi Mumbai</small></label>
          <label>Phone number for {T.people}<input type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} value={f.phone} onChange={(e) => set("phone", e.target.value)} /><small>{T.people[0].toUpperCase() + T.people.slice(1)} will call this number. We call it once to confirm it is yours.</small></label>
          <label>You are the<select value={f.role} onChange={(e) => set("role", e.target.value)}>{tr === "clinic" && <option>Doctor</option>}<option>Owner</option><option>Manager</option><option>Family member helping out</option></select></label>
          <label className="tick"><input type="checkbox" checked={f.allowed} onChange={(e) => set("allowed", e.target.checked)} /><span>I may apply for this business, and I agree to the <a href="/terms" target="_blank">terms</a>.</span></label>
          <div className="row"><button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>Back</button><button className="btn btn-primary">Next</button></div>
        </form>}
        {step === 2 && (email ? <div className="stack"><p>We’ll use <b>{email}</b>, since you are signed in.</p><div className="row"><button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>Back</button><button type="button" className="btn btn-primary" disabled={busy} onClick={() => finish()}>{busy ? "Setting it up" : "Finish and build the site"}</button></div></div>
          : <>{google && <><GoogleButton next="/register" before={keep} /><p className="or">or with a code by email</p></>}<CodeForm busyText="Setting it up" note="We send a code now, and later a reminder before the free days end. No newsletters." onDone={finish} /><p><button type="button" className="link" onClick={() => setStep(1)}>Back</button></p></>)}
        <p className="err" role="alert">{err}</p>
      </div>
      <aside className="apply-side" data-holo-zone aria-label="How it starts to look"><div className="holo" data-holo><SiteCard s={{ ...art, line: { en: k.line, mr: k.line, hi: k.line }, rows: [] }} rows={0} id="apply" name={f.clinic.trim() || `Your ${T.one}`} kind={f.trade && f.trade !== "other" ? k.short : undefined} lang="en" plate={`${slug || `your-${T.one}`}.${root}`} note={check.free ? "is free to take" : undefined} moving /></div>
        <p>{["A first look. AI picks a drawing of your own from what you tell it.", "Next we write the site in English, Marathi and Hindi.", "One step left, and you can start building."][step]}</p></aside>
    </div>);
}
