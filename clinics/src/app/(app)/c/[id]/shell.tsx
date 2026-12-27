import Link from "next/link";
import type { ReactNode } from "react";
import type { Clinic } from "@/lib/types";
import type { Session } from "@/lib/session";
import { access } from "@/lib/billing";
import { clock } from "@/lib/clinics";
import { addressOf, TEST } from "@/lib/config";
import { stateOf } from "@/lib/view";
import { Mark } from "../../chrome";

export const siteUrl = (slug: string) => (TEST ? `/site/${slug}` : `https://${addressOf(slug)}`);
export function Shell({ c, who, at, open, children }: { c: Clinic; who: Session; at: "site" | "requests" | "messages" | "plan"; open?: number; children: ReactNode }) {
  const s = stateOf(c, clock(c)), live = access(c, clock(c)).open;
  return (
    <div className={`work ${at}`}>
      <header className="whead">
        <Link className="logo" href={who.admin ? "/desk" : "/my"} aria-label={who.admin ? "Approvals" : "My sites"}><Mark /></Link>
        <div className="wname"><b>{c.draft.name.en || c.apply.clinic}</b><span className={`state ${s.tone}`}>{s.label}</span></div>
        <nav aria-label="This site">
          <Link href={`/c/${c.id}`} aria-current={at === "site" ? "page" : undefined}>Site</Link>
          <Link href={`/c/${c.id}/requests`} aria-current={at === "requests" ? "page" : undefined}>Requests{open ? <em>{open}</em> : null}</Link>
          <Link href={`/c/${c.id}/messages`} aria-current={at === "messages" ? "page" : undefined}>Messages</Link>
          {/* A full page load on purpose: only a page opened at /c/ itself may load Razorpay's payment window (next.config.ts). */}
          <a href={`/c/${c.id}/plan`} aria-current={at === "plan" ? "page" : undefined}>Plan</a>
        </nav>
        {live && <a className="visit" href={siteUrl(c.slug)} target="_blank" rel="noopener">Open the live site</a>}
      </header>
      {who.admin && who.email !== c.email && <p className="aside">You are looking at this page as Proveo. <Link href={`/desk/${c.id}`}>Back to its approval page</Link></p>}
      {children}
    </div>);
}
