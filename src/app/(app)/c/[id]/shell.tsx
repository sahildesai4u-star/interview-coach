import Link from "@/components/link";
import type { ReactNode } from "react";
import type { Clinic } from "@/lib/types";
import type { Session } from "@/lib/session";
import { access } from "@/lib/billing";
import { clock } from "@/lib/clinics";
import { TEST } from "@/lib/config";
import { ownOf } from "@/lib/home";
import { stateOf } from "@/lib/view";
import { Mark } from "../../chrome";

/** Where the live site opens: at the business's own domain while that works, else at its address under ours. */
export const siteUrl = (c: Clinic) => (TEST ? `/site/${c.slug}` : `https://${ownOf(c)}`);
export function Shell({ c, who, at, open, children }: { c: Clinic; who: Session; at: "site" | "requests" | "messages" | "address" | "plan"; open?: number; children: ReactNode }) {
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
          <Link href={`/c/${c.id}/address`} aria-current={at === "address" ? "page" : undefined}>Address</Link>
          {/* A full page load on purpose: only a page opened at /c/ itself may load Razorpay's payment window (next.config.ts). */}
          <a href={`/c/${c.id}/plan`} aria-current={at === "plan" ? "page" : undefined}>Plan</a>
        </nav>
        {live && <a className="visit" href={siteUrl(c)} target="_blank" rel="noopener">Open the live site</a>}
      </header>
      {who.admin && who.email !== c.email && <p className="aside">You are looking at this page as Proveo. <Link href={`/desk/${c.id}`}>Back to its approval page</Link></p>}
      {children}
    </div>);
}
