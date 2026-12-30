"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
import type { DomainLine, DomainState, Need } from "@/lib/domain-rules";

type Shown = { name: string; root: string; state: DomainState; lines: DomainLine[]; checkedAt: number | null; since: string; needs: Need[]; text: string };
const LABEL: Record<DomainState, [string, "on" | "wait" | "off"]> = { todo: ["Not connected yet", "wait"], ours: ["All set, Proveo adds it now", "wait"], on: ["Open", "on"], down: ["Not opening", "off"] };

/** Puts one value on the clipboard, so nobody has to type it. */
function Copy({ text, what, big }: { text: string; what: string; big?: string }) {
  const [said, setSaid] = useState("");
  async function go() { try { await navigator.clipboard.writeText(text); setSaid("Copied"); } catch { setSaid("Press and hold to copy"); } setTimeout(() => setSaid(""), 2500); }
  return <button type="button" className={big ? "btn two" : "copy"} aria-label={big ? undefined : `Copy ${what}`} onClick={go}><span aria-live="polite">{said || big || "Copy"}</span></button>;
}

/** From naming a domain to seeing it open. The settings are made at the company where it was bought, so this page says exactly what to put there and what is still wrong. */
export function OwnDomain({ id, owner, may, ours, days, d, test }: { id: string; owner: boolean; may: boolean; ours: string; days: number; d: Shown | null; test: boolean }) {
  const [typed, setTyped] = useState(""), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [sure, setSure] = useState(false), [told, setTold] = useState(""), router = useRouter(), looked = useRef(false);
  async function go(act: string, body: object = {}) {
    setBusy(act); setErr(""); setTold("");
    const r = await send<{ domain: { lines: DomainLine[] } | null }>(`/api/clinic/${id}`, { act, ...body });
    setBusy(""); setSure(false);
    if (r.error) setErr(r.error); else { setTyped(""); if (act === "domain-check") { const n = r.domain?.lines.filter((x) => !x.ok).length ?? 0; setTold(n ? `Checked just now. ${n === 1 ? "One thing is" : `${n} things are`} still to change. Each is explained above.` : "Checked just now. Every setting is right."); } }
    router.refresh();
  }
  // Coming back to this page is usually a wish to know, so an old answer is looked up again by itself, once.
  const stale = d && owner && d.state !== "on" && (!d.checkedAt || Date.now() - d.checkedAt > 5 * 60_000);
  useEffect(() => { if (stale && d?.lines.length && !looked.current) { looked.current = true; void go("domain-check"); } }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!d) return (<div className="domain">
    <p>Do you own a domain, like yourshop.in? You can connect it, and it opens this same site. It costs nothing more at Proveo. You go on paying the company where you bought it.</p>
    {!may ? <p className="tell">You can connect it here once we have approved your site.</p> : !owner ? <p className="tell">Only the owner can connect a domain here.</p> :
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void go("domain-set", { domain: typed }); }}>
        <label>Your domain<input value={typed} maxLength={300} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="yourshop.in" aria-describedby="dom-e" aria-invalid={err ? true : undefined} onChange={(e) => setTyped(e.target.value)} /></label>
        <p className="err" id="dom-e" role="alert">{err}</p>
        <button className="btn" disabled={Boolean(busy)}>{busy ? "One moment" : "Show me the steps"}</button>
        <p className="small">Is another website open at this domain today? It stops being shown there once you change the settings. Your email isn’t touched.</p>
      </form>}
  </div>);

  const line = (k: string) => d.lines.find((x) => x.key === k), other = d.lines.filter((x) => !x.ok && !d.needs.some((n) => n.key === x.key)), [label, tone] = LABEL[d.state], fine = d.lines.length > 0 && d.lines.every((x) => x.ok), steps = d.state === "todo" || (d.state === "down" && !fine);
  const out = owner && (sure ? <div className="tell off"><p>{d.state === "todo" ? `Take ${d.name} out? It isn’t connected yet, so nothing changes for your visitors. ${ours} goes on as it is.` : `Take ${d.name} out? It stops opening your site. ${ours} goes on as it is. Afterwards you can delete the records at your domain company.`}</p><div className="row"><button type="button" className="btn red" disabled={Boolean(busy)} onClick={() => go("domain-drop")}>{busy === "domain-drop" ? "Taking it out" : "Take it out"}</button><button type="button" className="btn two" onClick={() => setSure(false)}>Keep it</button></div></div>
    : <button type="button" className="link danger" onClick={() => setSure(true)}>{d.state === "todo" ? "Use another domain" : "Take this domain out"}</button>);
  const check = owner && <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => go("domain-check")}>{busy === "domain-check" ? "Looking it up" : "Check now"}</button>;
  const after = <><p className="reply" role="status">{told}</p><p className="err" role="alert">{err}</p></>;
  return (<div className="domain">
    <p className="dname"><b>{d.name}</b><span className={`state ${tone}`}>{label}</span></p>
    {d.state === "on" && <><p>People who type {d.name} see your site. {ours} opens it too, so nothing you have printed stops.</p><p><a className="btn two" href={`https://${d.name}`} target="_blank" rel="noopener">Open {d.name}</a></p><p className="small">Keep the domain paid at the company where you bought it, and leave the records you added as they are.</p></>}
    {d.state === "ours" && <><p className="tell">Every setting is right, and there is nothing more for you to do. A person at Proveo now adds {d.name} at our host, within {days} working days. You get an email when it opens.</p><p className="small">Until then, use {ours}.</p></>}
    {d.state === "down" && <p className="tell off">{d.name} hasn’t opened your site since {d.since}. Your site itself is fine: people can use {ours}. {fine ? "Your settings are right, so this one is ours to put right. We have been told." : "Below you see what has to change."}</p>}
    {steps && <ol className="dsteps">
      <li><h3>Sign in where you bought {d.root}</h3><p>For example GoDaddy, BigRock or Hostinger. Open the page of your domain that is called <b>DNS</b>, <b>DNS records</b> or <b>Zone editor</b>.</p></li>
      <li><h3>{d.state === "down" ? "Put right" : "Add"} {d.needs.length === 3 ? "these three records" : "these two records"}</h3>
        <p>If one with the same type and name is already there, change it. Leave everything else alone, above all the <b>MX</b> records, because they carry your email.</p>
        <ul className="recs">{d.needs.map((n) => { const l = line(n.key); return (
          <li key={n.key} className={l ? (l.ok ? "ok" : "no") : ""}>
            <p className="why">{n.why}</p>
            <dl><div><dt>Type</dt><dd>{n.type}</dd></div><div><dt>Name</dt><dd><code>{n.box}</code><Copy text={n.box} what={`the name ${n.box}`} /></dd></div><div><dt>Value</dt><dd><code>{n.value}</code><Copy text={n.value} what="the value" /></dd></div></dl>
            {l && <p className="saw"><b>{l.ok ? "Right." : "Not yet."}</b> {l.say}</p>}
          </li>); })}</ul>
        {d.needs.some((n) => n.box === "@") && <p className="small">@ means the domain itself. Some companies want that box left empty.</p>}
        <p><Copy text={d.text} what="all the records" big="Copy it all as a message" /></p><p className="small">Someone looks after your domain for you? Send them that message.</p></li>
      <li><h3>Check it here</h3><p>New records usually show within an hour. Some take a day.</p>
        {other.map((x) => <p key={x.key} className="tell off">{x.say}</p>)}
        {check}{after}</li>
      <li>{d.state === "down" ? <><h3>It opens again</h3><p>Once every setting is right, {d.name} opens your site again by itself. That usually takes an hour, sometimes a day. {ours} stays open all the time.</p></> : <><h3>We switch it on</h3><p>Once every setting is right, a person at Proveo adds your domain within {days} working days, and we write to you. {ours} stays open all the time.</p></>}</li>
    </ol>}
    {!steps && d.state !== "on" && check}{!steps && after}
    {out}
    {test && owner && /\.(test|example)$/.test(d.root) && <section className="ttools"><h2>Test tools</h2><p>{d.root} is made up. Pick what its settings say, then press Check now.</p><div className="chipset">{([["right", "All right"], ["wrong", "Old address still there"], ["empty", "Nothing added yet"], ["gone", "Domain ran out"], ["added", "Proveo has added it"], ["taken-out", "Not at the host"]] as const).map(([k, t]) => <button key={k} type="button" disabled={Boolean(busy)} onClick={async () => { setBusy(k); const r = await send("/api/test", { id, act: "zone", event: k }); setErr(r.error || ""); setBusy(""); if (!r.error) void go("domain-check"); }}>{t}</button>)}</div></section>}
  </div>);
}
