import Link from "next/link";
import type { ReactNode } from "react";
import { Ic } from "./icons";

export type Tone = "good" | "wait" | "bad" | "calm";
export function Page({ title, sub, hand, actions, back, children }: { title: ReactNode; sub?: ReactNode; hand?: ReactNode; actions?: ReactNode; back?: [string, string]; children: ReactNode }) {
  return (<>
    {back && <Link href={back[0]} className="back"><Ic n="back" size={17} />{back[1]}</Link>}
    <div className="head"><div><h1>{title}</h1>{hand && <p className="hand">{hand}</p>}{sub && <p>{sub}</p>}</div>{actions && <div className="acts">{actions}</div>}</div>
    <div className="stack">{children}</div>
  </>);
}
export function Sheet({ title, sub, action, children, flat, bare, id }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; flat?: boolean; bare?: boolean; id?: string }) {
  return <section id={id} className={`sheet ${flat ? "flat" : ""} ${bare ? "bare" : ""}`}>{(title || action) && <header>{title && <h2>{title}</h2>}{action}{sub && <p>{sub}</p>}</header>}{children}</section>;
}
export const Pill = ({ tone = "calm", children }: { tone?: Tone; children: ReactNode }) => <span className="pill" data-tone={tone}>{children}</span>;
export const None = ({ title, children }: { title: string; children?: ReactNode }) => <p className="none"><b>{title}</b>{children}</p>;
export const Say = ({ tone, children }: { tone?: Tone; children: ReactNode }) => <div className="say" data-tone={tone}>{children}</div>;
/** A long email address breaks before the @, not one letter from its end. */
const mail = (v: ReactNode) => (typeof v === "string" && /^[^\s@]+@[^\s@]+$/.test(v) ? <>{v.split("@")[0]}<wbr />@{v.split("@")[1]}</> : v);
export function Facts({ of }: { of: ([string, ReactNode, boolean?] | null | false)[] }) {
  return <dl className="facts">{of.flatMap((x) => (x ? [x] : [])).map(([l, v, warn]) => <div key={l} className={warn ? "warn" : undefined}><dt>{l}</dt><dd>{mail(v)}</dd></div>)}</dl>;
}
export type Need = { n: number | string; title: string; text: string; href: string; go: string; tone?: Tone };
/** The list that opens each day: what waits, most pressing first. */
export function Needs({ of, clear }: { of: Need[]; clear: string }) {
  return <div className="needs">{of.length ? <ul>{of.map((x, i) => <li key={x.title} style={{ "--i": i } as React.CSSProperties}><Link href={x.href}><span className="n" data-tone={x.tone}>{x.n}</span><span className="w"><b>{x.title}</b><span>{x.text}</span></span><span className="btn slim go">{x.go}</span></Link></li>)}</ul> : <div className="clear"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#0a6343" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L20 7" /></svg><p>{clear}</p></div>}</div>;
}
/** Chips that filter the page through its address, so a filtered list can be shared or kept. */
export function Filter({ base, name, now, of, keep = {} }: { base: string; name: string; now: string; of: [string, string, number?][]; keep?: Record<string, string> }) {
  const to = (v: string) => { const q = new URLSearchParams(Object.entries({ ...keep, [name]: v }).filter(([, x]) => x)); return `${base}${q.size ? `?${q}` : ""}`; };
  return <nav className="seg" aria-label="Show">{of.map(([v, l, n]) => <Link key={v} href={to(v)} aria-current={now === v ? "true" : undefined} scroll={false}>{l}{n !== undefined && <i>{n}</i>}</Link>)}</nav>;
}
export function Search({ q, place, keep = {} }: { q: string; place: string; keep?: Record<string, string> }) {
  return <form role="search">{Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}<input type="search" name="q" defaultValue={q} placeholder={place} aria-label={place} /><button className="btn">Search</button></form>;
}
export function Pages({ base, page, size, total, keep = {} }: { base: string; page: number; size: number; total: number; keep?: Record<string, string> }) {
  const last = Math.max(1, Math.ceil(total / size)), to = (p: number) => { const q = new URLSearchParams(Object.entries({ ...keep, page: p > 1 ? String(p) : "" }).filter(([, x]) => x)); return `${base}${q.size ? `?${q}` : ""}`; };
  return <div className="foot"><span className="num">{total ? `${(page - 1) * size + 1} to ${Math.min(total, page * size)} of ${total.toLocaleString("en-IN")}` : "None"}</span>{last > 1 && <span className="acts">{page > 1 && <Link className="btn slim" href={to(page - 1)}>Newer</Link>}{page < last && <Link className="btn slim" href={to(page + 1)}>Older</Link>}</span>}</div>;
}
/** A tiny line of the last weeks. The table beside it has the numbers. */
export function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const hi = Math.max(1, ...values), x = (i: number) => 3 + (i / (values.length - 1)) * 122, y = (v: number) => 26 - (v / hi) * 21, last = values.length - 1;
  return <svg className="spark" viewBox="0 0 128 30" aria-hidden="true"><polyline points={values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="var(--bar)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx={x(last)} cy={y(values[last])} r="3.6" fill="var(--mark)" stroke="var(--ink)" strokeWidth="1.6" /></svg>;
}
export type LedgerRow = { label: string; values: number[]; money?: boolean; unit?: string; /** Fewer is better. */ low?: boolean; href?: string; hint?: string };
/** One line a number: this week so far, last week, and the shape of the last eight. */
export function Ledger({ rows }: { rows: LedgerRow[] }) {
  const show = (n: number, r: LedgerRow) => `${r.money ? "₹" : ""}${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })}${r.unit || ""}`;
  return (
    <table className="tbl ledger"><thead><tr><th>What</th><th className="r">This week so far</th><th className="r">Last week</th><th>Last {rows[0]?.values.length || 8} weeks</th></tr></thead>
      <tbody>{rows.map((r) => { const now = r.values.at(-1) || 0, was = r.values.at(-2) || 0; return <tr key={r.label}><td>{r.href ? <Link href={r.href}>{r.label}</Link> : <b>{r.label}</b>}{r.hint && <small>{r.hint}</small>}</td><td className="r now">{show(now, r)}</td><td className="r"><span className="quiet"><span className="phone-only">Last week </span>{show(was, r)}</span></td><td><Spark values={r.values} /></td></tr>; })}</tbody>
    </table>
  );
}
export function Meter({ part, tone, mark, label }: { part: number; tone?: Tone; mark?: number; label: string }) {
  return <div className="meter" data-tone={tone} role="img" aria-label={label}><i style={{ width: `${Math.max(0, Math.min(100, part * 100))}%` }} />{mark !== undefined && <s style={{ left: `${mark * 100}%` }} />}</div>;
}
/** A ranked list with bars in one colour. */
export function Rows({ of, show = (n) => n.toLocaleString("en-IN") }: { of: { label: string; value: number; href?: string }[]; show?: (n: number) => string }) {
  const hi = Math.max(1, ...of.map((x) => x.value));
  return <ul className="rows">{of.map((x) => <li key={x.label}><span title={x.label}>{x.href ? <Link href={x.href}>{x.label}</Link> : x.label}</span><span className="track"><i style={{ width: `${(x.value / hi) * 100}%` }} /></span><span className="val">{show(x.value)}</span></li>)}</ul>;
}
export function Num({ label, value, more, href }: { label: string; value: ReactNode; more?: ReactNode; href?: string }) {
  const inner = <><span className="t">{label}</span><span className="v" style={{ display: "block" }}>{value}{more && <small>{more}</small>}</span></>;
  return href ? <Link href={href}>{inner}</Link> : <div>{inner}</div>;
}
export const Down = ({ what, children, q = "" }: { what: string; children: ReactNode; q?: string }) => <a className="btn" href={`/api/admin/export?what=${what}${q}`} download><Ic n="down" size={19} />{children}</a>;
