import Link from "next/link";
import type { ReactNode } from "react";
import { ago, DAY, HOUR, within } from "@/lib/admin/ist";
import { DOMAIN_IS } from "@/lib/domain-words";
import type { HandSite } from "@/lib/hand-sites";
import type { SiteDomain, SiteRow, SiteState, Trade } from "@/lib/websites-types";
import { Page, Pill, Say, type Tone } from "./ui";

export const TONE: Record<SiteState, Tone> = { building: "calm", review: "wait", changes: "calm", ready: "wait", trial: "good", paid: "good", grace: "bad", ending: "wait", paused: "bad", held: "bad", declined: "calm" };
/** How far up the shutter is. */
const UP: Record<SiteState, number> = { building: 0.35, review: 0.62, changes: 0.45, ready: 0.8, trial: 1, paid: 1, grace: 1, ending: 1, paused: 0.06, held: 0.06, declined: 0.06 };
/** Short names for filters and tables. The full ones come from the builder. */
const SHORT: Record<string, string> = { clinic: "Clinics", salon: "Salons", classes: "Classes", food: "Food", gym: "Gyms", shop: "Shops", home: "Home services", other: "Something else" };
export const shortOf = (t: { id: string; label: string } | Trade) => SHORT[t.id] || t.label;

export const State = ({ s }: { s: SiteRow }) => <Pill tone={TONE[s.state]}>{s.label}</Pill>;
/** A business's own domain. It stands beside the proveo.in address, which always works. */
export const DomainPill = ({ d }: { d: SiteDomain }) => <Pill tone={({ todo: "calm", ours: "wait", on: "good", down: "bad" } as const)[d.state]}>{DOMAIN_IS[d.state]}</Pill>;

/** What they run, with their own words when it is none of our kinds. */
export const Runs = ({ s }: { s: { group: string; kind?: string; other: string } }) => <span>{s.other ? <>{s.group}: <b>“{s.other}”</b></> : s.kind || s.group}</span>;

/** A page made by hand has no page of its own in the admin, so its name opens the page itself. */
export const HandLink = ({ s, children }: { s: HandSite; children: ReactNode }) => <a href={s.url} target="_blank" rel="noopener noreferrer" title="Opens the page in a new tab">{children}</a>;

/** The promise as a small clock: it fills up as the promised day comes nearer. */
export function Due({ s }: { s: SiteRow }) {
  if (!s.dueAt) return null;
  const left = s.dueAt - s.now, from = s.submittedAt ?? s.dueAt - 2 * DAY, part = Math.max(0.03, Math.min(1, (s.now - from) / Math.max(HOUR, s.dueAt - from))), tone = left < 0 ? "bad" : left < DAY ? "wait" : "calm", r = 8, round = 2 * Math.PI * r;
  return (
    <span className="due" data-tone={tone}>
      <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r={r} fill="none" stroke="var(--calm-bg)" strokeWidth="4" /><circle cx="11" cy="11" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray={`${part * round} ${round}`} transform="rotate(-90 11 11)" /></svg>
      {left < 0 ? `Late, was due ${ago(s.dueAt, s.now)}` : `Due ${within(s.dueAt, s.now)}`}
    </span>
  );
}

/** "+910000000102" as "00000 00102": how people here read a number. */
export const tel = (n: string) => { const d = n.replace(/\D/g, "").slice(-10); return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : n; };

/** Every site is a shopfront in its own colours. A shutter half down is still being built or checked. */
export function Street({ sites, hand = [] }: { sites: SiteRow[]; hand?: HandSite[] }) {
  return (
    <div className="street"><ol aria-label="Sites, newest work first" tabIndex={0}>{sites.map((s, i) => (
      <li key={s.id} className="shop" style={{ "--i": Math.min(i, 9), "--up": UP[s.state], "--c1": s.design.a, "--c2": s.design.b } as React.CSSProperties}>
        <Link href={`/admin/websites/${s.id}`}><span className="roof" style={{ display: "block" }} /><span className="front" style={{ display: "block" }}><span className="shutter" /></span><span className="board">{s.name}</span><small>{s.waiting && s.open ? "Open, changes to check" : s.label}</small></Link>
      </li>))}{hand.map((s, i) => (
      <li key={s.id} className="shop" style={{ "--i": Math.min(sites.length + i, 9), "--up": 1, "--c1": s.a, "--c2": s.b } as React.CSSProperties}>
        <HandLink s={s}><span className="roof" style={{ display: "block" }} /><span className="front" style={{ display: "block" }}><span className="shutter" /></span><span className="board">{s.name}</span><small>{s.label}, made by hand</small></HandLink>
      </li>))}</ol></div>
  );
}

/** Shown in place of a page when the builder can't be reached. The sites themselves don't depend on this link. */
export const Away = ({ title, why }: { title: string; why: string }) => <Page title={title}><Say tone="wait">{why}</Say></Page>;

/** Ways to reach someone, from this device and in your own words. */
export function Reach({ phone, email, hello }: { phone?: string; email?: string; hello: string }) {
  const d = (phone || "").replace(/\D/g, ""), text = encodeURIComponent(hello), out: ReactNode[] = [];
  if (d) out.push(<a key="c" className="btn slim" href={`tel:+${d}`}>Call</a>, <a key="w" className="btn slim" href={`https://wa.me/${d}?text=${text}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>);
  if (email) out.push(<a key="e" className="btn slim" href={`mailto:${email}?subject=${encodeURIComponent("Your website on Proveo")}&body=${text}`}>Email</a>);
  return <>{out}</>;
}
