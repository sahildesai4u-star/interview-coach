import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { session, waitingFor } from "@/lib/session";
import { googleMode } from "@/lib/google";
import { Shell } from "@/front/shell";
import { Raw } from "@/front/raw";
import { DoorCard } from "@/front/door-card";
import { LoginForm } from "./form";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
const LIQUID = '<svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="lq-back"/><path class="lq-front"/></svg>', EDGE = '<svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>';
export default async function Login({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const [who, wait, q] = await Promise.all([session(), waitingFor(), searchParams]);
  if (wait.step === "code") redirect("/login/second");
  if (who) redirect(who.admin ? "/desk" : "/my");
  return (<Shell at="/login" staged><section className="lstage" data-side="left" data-holo-zone aria-label="Sign in"><Raw html={LIQUID} /><div className="st-art" style={{ "--lx": "85.19%" } as CSSProperties}><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="st-art-in signform"><p className="eyebrow fade">Sign in</p><h1 className="svc-title">Open your <em className="it">site’s page.</em></h1><p className="lead">Use the email you applied with. There is no password to remember.</p>{q.google === "failed" && <p className="err" role="alert">Google didn’t finish the sign-in. Please try again, or use a code by email.</p>}<LoginForm google={googleMode() !== "off"} /><p className="enq-alt">New here? <a href="/register">Build your site</a>, free until it has been live for 14 days.</p></div></div><div className="st-panel" style={{ "--lx": "0%" } as CSSProperties}><Raw html={EDGE} /><div className="st-panel-in"><DoorCard /></div></div></section></Shell>);
}
