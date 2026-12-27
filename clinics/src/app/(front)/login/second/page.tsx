import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { session, waitingFor } from "@/lib/session";
import { BRAND, SUPPORT } from "@/lib/config";
import { Shell } from "@/front/shell";
import { SecondForm } from "./form";
export const metadata: Metadata = { title: "Second step", robots: { index: false } };
export default async function Second({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [who, w, q] = await Promise.all([session(), waitingFor(), searchParams]);
  if (w.step !== "code") redirect(who ? "/my" : "/login");
  return (<Shell at="/login/second"><section className="page-hero formpage"><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="wrap signform"><p className="eyebrow">Second step</p><h1>One more <em className="it">lock.</em></h1><p className="lead">Open the app on your phone and type the 6 digits it shows for {BRAND}.</p><SecondForm email={w.email} next={q.next === "start" ? "/register?back=1" : ""} />
    <details className="quiet"><summary>I don’t have that phone</summary><p>Type one of the paper codes you saved when you switched the authenticator on. Each works once. If those are gone too, write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a> from {w.email}. We call the phone number on your site before we switch the second step off.</p></details></div></section></Shell>);
}
