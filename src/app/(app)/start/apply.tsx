"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { send } from "@/components/api";
import { Front } from "@/components/front";
import { Mini } from "@/components/mini";
import { phoneNumber, slugify, slugProblem } from "@/lib/rules";
import { KINDS, kindOf } from "@/lib/kinds";
import { CodeForm } from "../code-form";
import { GoogleButton } from "../google-button";
const KEEP = "clinic-application";

type Check = { slug: string; free?: boolean; why?: string; ideas?: string[] };
export function Apply({ root, name, kind, email, google, back }: { root: string; name: string; kind: string; email: string; google: boolean; back: boolean }) {
  const [step, setStep] = useState(0), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ clinic: name, kind: KINDS.some((k) => k.label === kind) ? kind : KINDS[0].label, slug: "", doctor: "", area: "", phone: "", role: "Doctor", allowed: false });
  const [own, setOwn] = useState(false), [check, setCheck] = useState<Check>({ slug: "" });
  const top = useRef<HTMLHeadingElement>(null), first = useRef(true);
  const slug = own ? slugify(f.slug) : slugify(f.clinic), k = kindOf(f.kind);
  const set = <K extends keyof typeof f>(key: K, v: (typeof f)[K]) => { setErr(""); setF((x) => ({ ...x, [key]: v })); };
  useEffect(() => { if (first.current) first.current = false; else { top.current?.focus(); scrollTo({ top: 0 }); } }, [step]);
  useEffect(() => {
    if (!slug) return setCheck({ slug });
    const why = slugProblem(slug);
    setCheck({ slug, ...(why ? { free: false, why } : {}) });
    if (why) return;
    const t = setTimeout(async () => { const r = await fetch(`/api/slug?s=${encodeURIComponent(slug)}&area=${encodeURIComponent(f.area.split(",")[0])}`).then((x) => x.json()).catch(() => null); if (r) setCheck((c) => (c.slug === slug ? { ...r, slug } : c)); }, 450);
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
      if (f.clinic.trim().length < 3) return setErr("Please write the clinic’s name.");
      if (check.free === false) return setErr(`Please pick another address. ${check.why || ""}`);
      if (check.free === undefined) return setErr("Still checking the address. Please try again in a moment.");
    }
    if (step === 1) {
      if (f.doctor.trim().length < 3 || f.area.trim().length < 3) return setErr("Please fill in the doctor and the area.");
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
      <div>
        <ol className="where" aria-label="Steps">{["Name and address", "Doctor and phone", "Your email"].map((x, i) => <li key={x} aria-current={i === step ? "step" : undefined} className={i < step ? "done" : ""}>{x}</li>)}</ol>
        <h1 ref={top} tabIndex={-1}>{["What does your board say?", "Who runs the clinic?", "Where can we write to you?"][step]}</h1>
        {step === 0 && <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
          <label>Clinic’s name<input value={f.clinic} maxLength={60} autoComplete="organization" onChange={(e) => set("clinic", e.target.value)} /></label>
          <label>Address on the internet<span className="addr"><input value={own ? f.slug : slug} maxLength={32} autoCapitalize="none" spellCheck={false} onChange={(e) => { setOwn(true); set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }} /><i>.{root}</i></span></label>
          <p className={`avail ${check.free ? "yes" : check.free === false ? "no" : ""}`} aria-live="polite">{!slug ? "Pick a name that patients can spell." : check.free ? "This address is free." : check.free === false ? check.why : "Checking."}{check.ideas?.map((x) => <button key={x} type="button" onClick={() => { setOwn(true); set("slug", x); }}>{x}</button>)}</p>
          <fieldset className="kinds"><legend>Kind of clinic</legend>{KINDS.map((x) => <label key={x.label}><input type="radio" name="kind" checked={x.label === f.kind} onChange={() => set("kind", x.label)} /><span>{x.label}</span></label>)}</fieldset>
          <button className="btn">Next</button>
        </form>}
        {step === 1 && <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
          <label>Doctor in charge<input value={f.doctor} maxLength={70} placeholder="Dr. " onChange={(e) => set("doctor", e.target.value)} /></label>
          <label>Area and city<input value={f.area} maxLength={70} onChange={(e) => set("area", e.target.value)} /><small>For example Nerul, Navi Mumbai</small></label>
          <label>Clinic’s phone number<input type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} value={f.phone} onChange={(e) => set("phone", e.target.value)} /><small>Patients will call this number. We call it once to confirm it is yours.</small></label>
          <label>You are the<select value={f.role} onChange={(e) => set("role", e.target.value)}><option>Doctor</option><option>Owner</option><option>Manager</option><option>Family member helping the clinic</option></select></label>
          <label className="tick"><input type="checkbox" checked={f.allowed} onChange={(e) => set("allowed", e.target.checked)} /><span>I may apply for this clinic, and I agree to the <Link href="/terms" target="_blank">terms</Link>.</span></label>
          <div className="row"><button type="button" className="btn two" onClick={() => setStep(0)}>Back</button><button className="btn">Next</button></div>
        </form>}
        {step === 2 && (email ? <div className="stack"><p>We’ll use <b>{email}</b>, since you are signed in.</p><div className="row"><button type="button" className="btn two" onClick={() => setStep(1)}>Back</button><button type="button" className="btn" disabled={busy} onClick={() => finish()}>{busy ? "Setting up your clinic" : "Finish and build the site"}</button></div></div>
          : <>{google && <><GoogleButton next="/start" before={keep} /><p className="or">or with a code by email</p></>}<CodeForm busyText="Setting up your clinic" note="We send a code now, and later a reminder before the free days end. No newsletters." onDone={finish} /><p><button type="button" className="link" onClick={() => setStep(1)}>Back</button></p></>)}
        <p className="err" role="alert">{err}</p>
      </div>
      <Front name={f.clinic.trim() || "Your clinic"} kind={f.kind} up={[0.3, 0.62, 1][step]} plate={`${slug || "your-clinic"}.${root}`}><Mini world={k.world} line={k.line} /></Front>
    </div>);
}
