import type { Metadata } from "next";
import { settings } from "@/lib/clinics";
import { TRADES_OK } from "@/lib/trades";
import { Shell } from "@/front/shell";
import { InterestForm } from "./form";
export const metadata: Metadata = { title: "Leave your name", description: "Would you like a website for your business, but not today? Leave your name and someone at Proveo writes or calls once, around the time you pick.", alternates: { canonical: "/interest" } };
export default async function InterestPage({ searchParams }: { searchParams: Promise<{ trade?: string; name?: string }> }) {
  const [q, s] = await Promise.all([searchParams, settings()]), soon = !s.accepting;
  return (<Shell at="/interest"><section className="page-hero formpage"><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="wrap enq-grid"><div className="enq-side"><p className="eyebrow fade">{soon ? "Opening soon" : "No hurry"}</p><h1>{soon ? "Be there when we open" : "Not today? Leave your name"}</h1>{soon && <p className="lead">We are getting the first sites ready. Leave your name and we write to you on the day you can build yours.</p>}<p className="lead">No account and no payment. {soon ? "" : "Someone at Proveo writes or calls once, around the time you pick. "}We don’t pass your details on. We delete them after a year.</p>{!soon && <p className="enq-alt">Ready after all? <a href="/register">Start building now</a>.</p>}</div><InterestForm trade={TRADES_OK(q.trade) ?? "salon"} name={String(q.name || "").slice(0, 60)} soon={soon} /></div></section></Shell>);
}
