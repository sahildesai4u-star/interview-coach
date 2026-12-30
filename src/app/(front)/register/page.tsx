import type { Metadata } from "next";
import { settings } from "@/lib/clinics";
import { session } from "@/lib/session";
import { googleMode } from "@/lib/google";
import { ROOT, SUPPORT } from "@/lib/config";
import { Shell } from "@/front/shell";
import { TRADES_OK } from "@/lib/trades";
import { InterestForm } from "../interest/form";
import { Apply } from "./apply";
export const metadata: Metadata = { title: "Start building", robots: { index: false } };
export default async function Start({ searchParams }: { searchParams: Promise<{ name?: string; kind?: string; trade?: string; back?: string }> }) {
  const [q, who, s] = await Promise.all([searchParams, session(), settings()]);
  return (<Shell at="/register"><section className="page-hero formpage"><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="wrap">{s.accepting ? <Apply root={ROOT} name={String(q.name || "").slice(0, 60)} kind={String(q.kind || "").slice(0, 60)} trade={TRADES_OK(q.trade)} email={who?.email || ""} google={googleMode() !== "off"} back={q.back === "1"} off={s.kindsOff} /> : <div className="enq-grid"><div className="enq-side"><p className="eyebrow">Opening soon</p><h1>We open <em className="it">soon.</em></h1><p className="lead">We are getting the first sites ready. Leave your name and we’ll write to you on the day building opens. Questions? <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a></p></div><InterestForm trade={TRADES_OK(q.trade) ?? "salon"} name={String(q.name || "").slice(0, 60)} soon /></div>}</div></section></Shell>);
}
