"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Act, doAct } from "./act";
import { Ic } from "./icons";
import { NAV, THUMB, bestOf, sideOf, type Side } from "./nav";
import { Toasts } from "./toast";

export type Badges = Record<string, number>;
export type Me = { name: string; email: string; level: "super" | "support"; practice: boolean; second: boolean; /** Where the website builder opens. */ front: string };
export type AlertLine = { id: string; title: string; text: string; href: string; fresh: boolean };
/** The counts and alerts arrive after the frame, so a slow answer never holds up a page. */
export type Live = Promise<{ badges: Badges; alerts: AlertLine[] }>;

export default function Shell({ me, live, first, children }: { me: Me; live: Live; first: Side; children: ReactNode }) {
  const router = useRouter(), path = usePathname(), [side, setSide] = useState<Side>(sideOf(path) ?? first), more = useRef<HTMLDialogElement>(null), find = useRef<HTMLDialogElement>(null);
  useEffect(() => { const s = sideOf(path); if (s && s !== side) setSide(s); more.current?.close(); find.current?.close(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.cookie = `adm-side=${side}; path=/admin; max-age=31536000; samesite=lax`; }, [side]);
  const openFind = useCallback(() => { more.current?.close(); find.current?.showModal(); }, []);
  useEffect(() => { const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openFind(); } }; window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on); }, [openFind]);
  // Coming back to an admin left open for a while brings the counts up to date.
  useEffect(() => { let left = 0; const on = () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 60_000) router.refresh(); }; document.addEventListener("visibilitychange", on); return () => document.removeEventListener("visibilitychange", on); }, [router]);
  const here = bestOf(path, side), keys = (s: Side) => NAV[s].slice(0, -1).flatMap((g) => g.items).flatMap((i) => i.badge || []);
  const menu = (close?: boolean) => NAV[side].map((g) => <div key={g.label}><h2>{g.label}</h2><ul>{g.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={i.href === here ? "page" : undefined} onClick={() => close && more.current?.close()}>{i.label}{i.badge && <Count live={live} of={[i.badge]} />}</Link></li>)}</ul></div>);
  return (
    <div className="adm" data-side={side}>
      <header className="band">
        <div className="band-in">
          <Link href={side === "websites" ? "/admin/websites" : "/admin"} className="brand" aria-label="Proveo admin, today"><Logo dark text="text-[1.5rem]" /><small>admin</small></Link>
          <nav className="sides" aria-label="Workspace">
            {([["interviews", "/admin", "Interviews"], ["websites", "/admin/websites", "Websites"]] as const).map(([s, href, label]) => <Link key={s} href={href} className="side" aria-current={side === s ? "true" : undefined} onClick={() => setSide(s)}><span>{label}</span><Count live={live} of={keys(s)} /><Wait /></Link>)}
          </nav>
          <div className="tools">
            <button type="button" className="find" onClick={openFind} aria-label="Search everything"><Ic n="find" size={20} /><span>Search everything</span><kbd>Ctrl K</kbd></button>
            <Suspense fallback={<span className="round"><Ic n="bell" /></span>}><Bell live={live} /></Suspense>
            <Drop label="Your account" button={<span className="face">{(me.name || me.email || "?")[0].toUpperCase()}</span>} className="round">
              {(close) => <><p><b>{me.name || "Admin"}</b><span>{me.email}<br />{me.level === "super" ? "Full access" : "Support access"}</span></p><Link href="/admin/security" onClick={close}>Security{!me.second && <span className="pill" data-tone="wait" style={{ marginLeft: "auto" }}>Authenticator off</span>}</Link>{me.front !== "/" && <a href="/" target="_blank" rel="noopener">Open the interview site</a>}<a href={me.front} target="_blank" rel="noopener noreferrer">Open the website builder</a>{!me.practice && <form action="/auth/signout" method="post"><button>Sign out</button></form>}</>}
            </Drop>
          </div>
        </div>
      </header>
      {me.practice && <div className="practice"><div><span><b>Practice copy.</b> Everyone here is made up, and no email or payment leaves it.</span><span className="acts"><Act act="practice.level" data={{ level: me.level === "super" ? "support" : "super" }} className="">{me.level === "super" ? "See it as a helper" : "Back to full access"}</Act><Act act="practice.reset" className="" ask={{ title: "Start the practice copy again?", text: "Everything you changed on both tabs goes back to how it was at the start.", yes: "Start again" }}>Start again</Act></span></div></div>}
      <div className="floor">
        <nav className="menu" aria-label={side === "websites" ? "Websites" : "Interviews"}>{menu()}</nav>
        <main id="main" className="page" tabIndex={-1} style={{ outline: 0 }}><div className="arrive" key={path}>{children}</div></main>
      </div>
      <nav className="tabbar" aria-label="Main places">
        {THUMB[side].map(([href, label, icon]) => { const b = NAV[side].flatMap((g) => g.items).find((i) => i.href === href)?.badge; return <Link key={href} href={href} aria-current={here === href ? "page" : undefined}><Ic n={icon} />{label}{b && <Count live={live} of={[b]} />}</Link>; })}
        <button type="button" onClick={() => more.current?.showModal()} aria-haspopup="dialog"><Ic n="more" />More</button>
      </nav>
      <dialog ref={more} className="more" aria-label="All screens" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><div className="grip" />{menu(true)}</dialog>
      <Palette box={find} side={side} />
      <Toasts />
    </div>
  );
}
const Count = ({ live, of }: { live: Live; of: string[] }) => <Suspense fallback={null}><Number_ live={live} of={of} /></Suspense>;
function Number_({ live, of }: { live: Live; of: string[] }) { const { badges } = use(live), n = of.reduce((x, k) => x + (badges[k] || 0), 0); return n ? <span className="count"><span aria-hidden="true">{n > 99 ? "99+" : n}</span><span className="sr-only">, {n} waiting</span></span> : null; }
function Bell({ live }: { live: Live }) {
  const { alerts } = use(live), [seen, setSeen] = useState(false), fresh = seen ? 0 : alerts.filter((a) => a.fresh).length;
  return (
    <Drop label={fresh ? `Alerts, ${fresh} new` : "Alerts"} button={<><Ic n="bell" />{fresh > 0 && <span className="dot">{fresh}</span>}</>} className={fresh ? "round ring" : "round"} onOpen={() => { if (fresh) { setSeen(true); void doAct("alerts.seen"); } }}>
      {(close) => <><p><b>Alerts</b><span>{alerts.length ? "What may need you, on both tabs" : "Nothing needs you right now"}</span></p>{alerts.slice(0, 6).map((a) => <Link key={a.id} href={a.href} onClick={close}><span><b>{a.title}</b><br /><span className="quiet small">{a.text}</span></span></Link>)}<Link href="/admin/alerts" onClick={close}>All alerts</Link></>}
    </Drop>
  );
}
/** A line runs along the band while the next page is on its way. */
function Wait() { const { pending } = useLinkStatus(); return pending ? <span className="progress"><i /></span> : null; }

function Drop({ button, label, className, children, onOpen }: { button: ReactNode; label: string; className: string; children: (close: () => void) => ReactNode; onOpen?: () => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", off);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", off); };
  }, [open]);
  return <div className="hook" ref={box}><button type="button" className={className} aria-label={label} aria-expanded={open} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>{button}</button>{open && <div className="drop">{children(() => setOpen(false))}</div>}</div>;
}

type Hit = { href: string; label: string; more?: string };
function Palette({ box, side }: { box: React.RefObject<HTMLDialogElement | null>; side: Side }) {
  const router = useRouter(), [q, setQ] = useState(""), [found, setFound] = useState<{ title: string; hits: Hit[] }[]>([]), [on, setOn] = useState(0), [busy, setBusy] = useState(false);
  const pages: Hit[] = [side, side === "websites" ? "interviews" : "websites"].flatMap((s) => NAV[s as Side].flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, more: s === "websites" ? "Websites" : "Interviews", words: `${i.label} ${i.words || ""} ${s}`.toLowerCase() })))).filter((p, i, a) => a.findIndex((x) => x.href === p.href) === i && q.toLowerCase().split(/\s+/).every((w) => (p as { words: string }).words.includes(w)));
  useEffect(() => {
    const t = q.trim(); setOn(0);
    if (t.length < 2) { setFound([]); return; }
    const stop = new AbortController(), wait = setTimeout(async () => { setBusy(true); try { const r = await fetch(`/api/admin/find?q=${encodeURIComponent(t)}`, { signal: stop.signal }); if (r.ok) setFound(((await r.json()) as { groups: { title: string; hits: Hit[] }[] }).groups); } catch { /* typed on */ } setBusy(false); }, 220);
    return () => { stop.abort(); clearTimeout(wait); };
  }, [q]);
  const groups = [...found, { title: "Screens", hits: pages.slice(0, q ? 6 : 8) }].filter((g) => g.hits.length), flat = groups.flatMap((g) => g.hits), go = (h?: Hit) => { if (!h) return; box.current?.close(); router.push(h.href); };
  let i = -1;
  return (
    <dialog ref={box} className="palette" aria-label="Search everything" onClose={() => setQ("")} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, email, payment, ticket, site or screen" aria-label="Search" autoComplete="off" spellCheck={false} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setOn((n) => Math.min(flat.length - 1, n + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setOn((n) => Math.max(0, n - 1)); } else if (e.key === "Enter") { e.preventDefault(); go(flat[on]); } }} />
      <div className="hits">{groups.map((g) => <div key={g.title}><h3>{g.title}</h3>{g.hits.map((h) => { i++; const k = i; return <Link key={h.href + h.label} href={h.href} data-on={k === on || undefined} onPointerMove={() => setOn(k)} onClick={() => box.current?.close()}><span>{h.label}</span>{h.more && <small>{h.more}</small>}</Link>; })}</div>)}{!flat.length && <p className="none">{busy ? "Looking…" : <><b>Nothing found</b>Try a part of the name, the email or the last digits of a payment.</>}</p>}</div>
    </dialog>
  );
}
