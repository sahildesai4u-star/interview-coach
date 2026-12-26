"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { send } from "@/components/api";
import { Mini } from "@/components/mini";
import { shrink } from "@/components/picture";
import { claimIn, reviewLink, showPhone, socialLink } from "@/lib/rules";
import { GOOD_NAME, LETTER, PAINT, PAY_NAME, SPOKEN_NAME } from "@/lib/looks";
import { dayName } from "@/lib/say";
import { WORLD } from "@/lib/worlds";
import { ALWAYS, GOOD, ICONS, LANGS, LETTERS, PAINTS, PAYS, SPOKEN, WORLDS, type Doctor, type Lang, type Rate, type SectionId, type Service, type Site, type Slot, type Tri } from "@/lib/types";

export type Edit = (change: Partial<Site> | ((s: Site) => Site)) => void;
type P = { site: Site; lang: Lang; edit: Edit };
const OTHER: Record<Lang, string> = { en: "English", mr: "Marathi", hi: "Hindi" };
const none = (): Tri => ({ en: "", mr: "", hi: "" });
const fresh = (p: string) => `${p}${Math.random().toString(36).slice(2, 9)}`;

function T3({ label, value, lang, on, max, area, hint }: { label: string; value: Tri; lang: Lang; on: (v: Tri) => void; max: number; area?: boolean; hint?: string }) {
  const id = useId(), bad = claimIn(value[lang]), other = !value[lang] && (value.en || value.mr || value.hi);
  const props = { id, lang, value: value[lang], maxLength: max, "aria-invalid": bad ? true : undefined, "aria-describedby": `${id}h`, onChange: (e: { target: { value: string } }) => on({ ...value, [lang]: e.target.value }) };
  return (<div className="f"><label htmlFor={id}>{label}</label>{area ? <textarea rows={3} {...props} /> : <input {...props} />}
    <small id={`${id}h`} className={bad ? "bad" : ""}>{bad ? `“${bad}” isn't allowed by the medical advertising rules.` : other ? `Missing in ${OTHER[lang]}. It says: ${other}` : hint}</small></div>);
}
function One({ label, value, on, max, hint, type = "text" }: { label: string; value: string; on: (v: string) => void; max: number; hint?: string; type?: string }) {
  const id = useId();
  return (<div className="f"><label htmlFor={id}>{label}</label><input id={id} type={type} value={value} maxLength={max} onChange={(e) => on(e.target.value)} />{hint && <small>{hint}</small>}</div>);
}
function Item({ title, children, up, remove }: { title: string; children: ReactNode; up?: () => void; remove: () => void }) {
  return (<details className="item"><summary>{title}</summary><div>{children}<div className="row">{up && <button type="button" className="link" onClick={up}>Move up</button>}<button type="button" className="link danger" onClick={remove}>Remove</button></div></div></details>);
}
function swap<T>(list: T[], i: number) { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; }

export function Words({ site: s, lang, edit }: P) {
  return (<>
    <T3 label="Clinic’s name" value={s.name} lang={lang} max={70} on={(name) => edit({ name })} />
    <T3 label="Kind of clinic" value={s.kind} lang={lang} max={60} on={(kind) => edit({ kind })} />
    <T3 label="Headline" value={s.tagline} lang={lang} max={110} on={(tagline) => edit({ tagline })} hint="A plain sentence that helps the right patient recognise you." />
    <T3 label="Introduction" value={s.intro} lang={lang} max={420} area on={(intro) => edit({ intro })} /></>);
}
export function Services({ site: s, lang, edit }: P) {
  const set = (i: number, x: Partial<Service>) => edit((n) => ({ ...n, services: n.services.map((y, j) => (j === i ? { ...y, ...x } : y)) }));
  return (<>{s.services.map((x, i) => (
    <Item key={x.id} title={x.title[lang] || x.title.en || "New service"} up={i ? () => edit((n) => ({ ...n, services: swap(n.services, i) })) : undefined} remove={() => edit((n) => ({ ...n, services: n.services.filter((y) => y.id !== x.id) }))}>
      <T3 label="Service" value={x.title} lang={lang} max={60} on={(title) => set(i, { title })} />
      <T3 label="One sentence about it" value={x.line} lang={lang} max={150} on={(line) => set(i, { line })} />
      <label className="f">Picture<select value={x.icon} onChange={(e) => set(i, { icon: e.target.value as Service["icon"] })}>{ICONS.map((k) => <option key={k}>{k}</option>)}</select></label>
    </Item>))}
    {s.services.length < 12 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, services: [...n.services, { id: fresh("s"), icon: "stethoscope", title: { ...none(), [lang]: "New service" }, line: none() }] }))}>Add a service</button>}</>);
}
export function Rates({ site: s, lang, edit }: P) {
  const set = (id: string, x: Partial<Rate>) => edit((n) => ({ ...n, rates: n.rates.map((y) => (y.id === id ? { ...y, ...x } : y)) }));
  const check = s.rates.filter((r) => r.check).length;
  return (<>
    {check > 0 && <p className="tell"><b>Compare the marked rates with your own list.</b> AI read them from a photo or couldn’t match them with your words.</p>}
    <ul className="rates">{s.rates.map((r) => (
      <li key={r.id} className={r.check ? "check" : ""}>
        <input className="nm" lang={lang} aria-label={`Name in ${OTHER[lang]}`} value={r.name[lang]} placeholder={r.name.en || r.name.mr || "Name of the charge"} maxLength={90} onChange={(e) => set(r.id, { name: { ...r.name, [lang]: e.target.value } })} />
        <span className="rs"><i>₹</i><input inputMode="numeric" aria-label={`Price of ${r.name.en || "this item"}`} value={r.price ?? ""} maxLength={7} onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); set(r.id, { price: d ? Number(d) : null }); }} /></span>
        <label className="mini-tick"><input type="checkbox" checked={Boolean(r.from)} onChange={(e) => set(r.id, { from: e.target.checked })} />starts from</label>
        {r.check && <button type="button" className="okk" onClick={() => set(r.id, { check: false })}>It is right</button>}
        <button type="button" className="x" aria-label={`Remove ${r.name.en || "this rate"}`} onClick={() => edit((n) => ({ ...n, rates: n.rates.filter((y) => y.id !== r.id) }))}>×</button>
      </li>))}</ul>
    <div className="row">{s.rates.length < 150 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, rates: [...n.rates, { id: fresh("r"), name: none(), price: null }] }))}>Add a rate</button>}</div>
    <p className="small">Rates go live the moment you press “Put changes live”, without a new approval.</p></>);
}
const ORDER = [1, 2, 3, 4, 5, 6, 0];
export function Hours({ site: s, lang, edit }: P) {
  const set = (d: number, v: Slot[]) => edit((n) => ({ ...n, hours: n.hours.map((h, i) => (i === d ? v : h)) }));
  return (<>
    <ul className="hours">{ORDER.map((d) => <li key={d}><b>{dayName(d, "en")}</b><div>
      {s.hours[d].map((x, i) => <span key={i}><input type="time" aria-label={`${dayName(d, "en")} opens`} value={x[0]} onChange={(e) => set(d, s.hours[d].map((y, j) => (j === i ? [e.target.value, y[1]] : y)))} /> to <input type="time" aria-label={`${dayName(d, "en")} closes`} value={x[1]} onChange={(e) => set(d, s.hours[d].map((y, j) => (j === i ? [y[0], e.target.value] : y)))} /><button type="button" className="x" aria-label="Remove this sitting" onClick={() => set(d, s.hours[d].filter((_, j) => j !== i))}>×</button>{x[0] >= x[1] && <small className="bad">Closing time must be later.</small>}</span>)}
      {!s.hours[d].length && <i>Closed</i>}
      {s.hours[d].length < 3 && <button type="button" className="link" onClick={() => set(d, [...s.hours[d], s.hours[d].length ? ["17:30", "21:00"] : ["09:30", "13:00"]])}>{s.hours[d].length ? "Add a sitting" : "Open this day"}</button>}
    </div></li>)}</ul>
    <button type="button" className="link" onClick={() => edit((n) => ({ ...n, hours: n.hours.map((h, i) => (i >= 2 ? n.hours[1] : h)) }))}>Use Monday’s hours up to Saturday</button>
    <T3 label="Notice line at the top (optional)" value={s.notice} lang={lang} max={160} on={(notice) => edit({ notice })} hint="For a holiday or a changed timing. Clear it when it has passed." />
    <label className="tick"><input type="checkbox" checked={s.ask} onChange={(e) => edit({ ask: e.target.checked })} /><span>Let patients ask for a time. You get a name, a number and a time, and you call back.</span></label></>);
}
export function Doctors({ site: s, lang, edit, up }: P & { up: Up }) {
  const set = (i: number, x: Partial<Doctor>) => edit((n) => ({ ...n, doctors: n.doctors.map((y, j) => (j === i ? { ...y, ...x } : y)) }));
  return (<>{s.doctors.map((x, i) => (
    <Item key={x.id} title={x.name[lang] || x.name.en || "New doctor"} up={i ? () => edit((n) => ({ ...n, doctors: swap(n.doctors, i) })) : undefined} remove={() => edit((n) => ({ ...n, doctors: n.doctors.filter((y) => y.id !== x.id) }))}>
      <T3 label="Name" value={x.name} lang={lang} max={70} on={(name) => set(i, { name })} />
      <T3 label="What kind of doctor" value={x.role} lang={lang} max={70} on={(role) => set(i, { role })} />
      <One label="Degrees" value={x.quals} max={120} on={(quals) => set(i, { quals })} hint="As registered with the council, for example MBBS, MD (Medicine)" />
      <One label="Registration number" value={x.reg} max={40} on={(reg) => set(i, { reg })} hint="We check it in the council’s public register before your site opens." />
      <One label="Council" value={x.council} max={70} on={(council) => set(i, { council })} hint="For example Maharashtra Medical Council" />
      <PicField label="Portrait (optional)" hint="A plain photo of the doctor, who has agreed to it." has={x.photo} add={(f) => up([f], `doctor:${x.id}`)} drop={() => set(i, { photo: "" })} />
    </Item>))}
    {s.doctors.length < 12 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, doctors: [...n.doctors, { id: fresh("d"), name: { ...none(), [lang]: "Dr. " }, role: none(), quals: "", reg: "", council: "", photo: "" }] }))}>Add a doctor</button>}</>);
}
export function Contact({ site: s, lang, edit }: P) {
  const [ph, setPh] = useState(showPhone(s.phone)), [wa, setWa] = useState(showPhone(s.whatsapp)), [map, setMap] = useState(s.map), [rev, setRev] = useState(s.reviews), [net, setNet] = useState(s.links);
  const num = (v: string) => { const d = v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""); return d.length === 10 ? `+91${d}` : ""; };
  return (<>
    <One label="Phone number" type="tel" value={ph} max={16} on={(v) => { setPh(v); edit({ phone: num(v) }); }} hint={ph && !num(ph) ? "This needs 10 digits." : "Patients tap this to call."} />
    <One label="WhatsApp number (optional)" type="tel" value={wa} max={16} on={(v) => { setWa(v); edit({ whatsapp: num(v) }); }} hint={wa && !num(wa) ? "This needs 10 digits." : "Shows a WhatsApp button that opens a chat with you. Leave it empty if nobody answers there."} />
    <T3 label="Address" value={s.address} lang={lang} max={220} area on={(address) => edit({ address })} />
    <T3 label="Landmark (optional)" value={s.landmark} lang={lang} max={120} on={(landmark) => edit({ landmark })} />
    <One label="The map button on your site (optional)" type="url" value={map} max={500} on={(v) => { setMap(v); edit({ map: v.trim() }); }} hint={map && !/^https:\/\/(maps\.app\.goo\.gl|maps\.google\.|www\.google\.|google\.|goo\.gl\/maps)/.test(map.trim()) ? "This isn't a Google Maps link, so it won’t be shown." : "Patients tap it to find the way. Paste your Google Maps link here, or tick it above."} />
    <One label="Link to your Google reviews (optional)" type="url" value={rev} max={500} on={(v) => { setRev(v); edit({ reviews: v.trim() }); }} hint={rev && !reviewLink(rev) ? "This isn't a link to a Google page, so it won’t be shown." : "Shows “Read the reviews on Google”. The reviews themselves may not be on a doctor’s site."} />
    {(["instagram", "facebook", "youtube"] as const).map((k) => <One key={k} label={`${{ instagram: "Instagram", facebook: "Facebook", youtube: "YouTube" }[k]} page (optional)`} type="url" value={net[k]} max={300} on={(v) => { const n = { ...net, [k]: v }; setNet(n); edit({ links: { ...s.links, [k]: v.trim() } }); }} hint={net[k] && !socialLink[k](net[k]) ? "This link doesn’t look right, so it won’t be shown." : undefined} />)}
    <One label="Clinic registration number (optional)" value={s.clinicReg} max={60} on={(clinicReg) => edit({ clinicReg })} /></>);
}

export type Up = (files: File[], to: string) => Promise<string>;
/** Shrinks each photo in the browser and sends it. Gives back words for the person when something went wrong. */
export function uploader(id: string, save: () => Promise<boolean>, got: (s: Site) => void): Up {
  return async (files, to) => {
    if (!(await save())) return "Your last change couldn’t be saved. Please try again.";
    let bad = 0, why = "";
    for (const f of files) {
      const logo = to === "logo", image = await shrink(f, logo ? 420 : to.startsWith("doctor") ? 640 : 1500, "image/webp", 0.8);
      if (!image) { bad++; continue; }
      const r = await send<{ site: Site }>(`/api/clinic/${id}`, { act: "photo", image, to });
      if (r.site) got(r.site); else { why = r.error || ""; break; }
    }
    return why || (bad ? `${bad} ${bad === 1 ? "photo" : "photos"} couldn’t be read. Please use a JPG or PNG.` : "");
  };
}
function PicField({ label, hint, has, add, drop }: { label: string; hint: string; has: string; add: (f: File) => Promise<string>; drop: () => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return (<div className="f"><b>{label}</b><small>{hint}</small><div className="row picrow">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {has && <img src={`/photo/${has}`} alt="" />}<label className="addpic"><input type="file" accept="image/*" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); setErr(await add(f)); setBusy(false); }} /><span>{busy ? "Adding it" : has ? "Change it" : "Add a photo"}</span></label>{has && <button type="button" className="link danger" onClick={drop}>Remove it</button>}</div><p className="err" role="alert">{err}</p></div>);
}

export function Photos({ site: s, lang, edit, up }: P & { up: Up }) {
  const [busy, setBusy] = useState(0), [err, setErr] = useState("");
  async function many(files: File[]) { const l = files.slice(0, 12 - s.photos.length); if (!l.length) return; setBusy(l.length); setErr(""); setErr(await up(l, "gallery")); setBusy(0); }
  return (<>
    <PicField label="Main photo" hint="The front door is best. It stands beside your address, or in the opening if you choose that." has={s.photo} add={(f) => up([f], "photo")} drop={() => edit({ photo: "" })} />
    <PicField label="Logo (optional)" hint="Shown beside your name at the top." has={s.logo} add={(f) => up([f], "logo")} drop={() => edit({ logo: "" })} />
    <div className="f"><b>Photos of the clinic</b><small>Pick several at once: the waiting room, the reception, a machine. Never one with a patient or a patient’s papers in it.</small>
      <label className="addpic wide" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void many([...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"))); }}><input type="file" accept="image/*" multiple disabled={busy > 0 || s.photos.length >= 12} onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ""; void many(f); }} /><span>{busy ? `Adding ${busy} ${busy === 1 ? "photo" : "photos"}` : s.photos.length >= 12 ? "12 photos is the most" : "Add photos from this phone or computer"}</span></label><p className="err" role="alert">{err}</p></div>
    {s.photos.length > 0 && <ul className="shotlist">{s.photos.map((x, i) => <li key={x.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/photo/${x.file}`} alt="" /><div><T3 label={`Words under photo ${i + 1} (optional)`} value={x.caption} lang={lang} max={90} on={(caption) => edit((n) => ({ ...n, photos: n.photos.map((y) => (y.id === x.id ? { ...y, caption } : y)) }))} />
        <div className="row">{i > 0 && <button type="button" className="link" onClick={() => edit((n) => ({ ...n, photos: swap(n.photos, i) }))}>Move up</button>}<button type="button" className="link danger" onClick={() => edit((n) => ({ ...n, photos: n.photos.filter((y) => y.id !== x.id) }))}>Remove</button></div></div></li>)}</ul>}</>);
}

function Ticks<T extends string>({ legend, all, name, on, set }: { legend: string; all: readonly T[]; name: Record<T, Tri>; on: T[]; set: (v: T[]) => void }) {
  return (<fieldset className="ticks"><legend>{legend}</legend>{all.map((x) => <label key={x}><input type="checkbox" checked={on.includes(x)} onChange={() => set(on.includes(x) ? on.filter((y) => y !== x) : all.filter((y) => y === x || on.includes(y)))} /><span>{name[x].en}</span></label>)}</fieldset>);
}
export function Good({ site: s, lang, edit }: P) {
  const set = (i: number, x: Partial<Site["faq"][number]>) => edit((n) => ({ ...n, faq: n.faq.map((y, j) => (j === i ? { ...y, ...x } : y)) }));
  return (<>
    <p className="small">Tick what is true. These come out right in all three languages by themselves.</p>
    <Ticks legend="At the clinic" all={GOOD} name={GOOD_NAME} on={s.good} set={(good) => edit({ good })} />
    <Ticks legend="Ways to pay" all={PAYS} name={PAY_NAME} on={s.pays} set={(pays) => edit({ pays })} />
    <Ticks legend="Languages you speak" all={SPOKEN} name={SPOKEN_NAME} on={s.spoken} set={(spoken) => edit({ spoken })} />
    <div className="f"><b>Questions people ask</b><small>Practical ones, for example what to bring to a first visit. Leave advice about illness to the visit itself.</small></div>
    {s.faq.map((x, i) => <Item key={x.id} title={x.q[lang] || x.q.en || "New question"} up={i ? () => edit((n) => ({ ...n, faq: swap(n.faq, i) })) : undefined} remove={() => edit((n) => ({ ...n, faq: n.faq.filter((y) => y.id !== x.id) }))}><T3 label="Question" value={x.q} lang={lang} max={120} on={(q) => set(i, { q })} /><T3 label="Answer" value={x.a} lang={lang} max={400} area on={(a) => set(i, { a })} /></Item>)}
    {s.faq.length < 10 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, faq: [...n.faq, { id: fresh("q"), q: none(), a: none() }] }))}>Add a question</button>}</>);
}

export const PART_NAME: Record<SectionId, string> = { timings: "Timings and asking for a time", services: "Services", rates: "Rate list", doctors: "Doctors", photos: "Photos", good: "Good to know", faq: "Questions people ask", find: "Address and map" };
export function Page({ site: s, edit }: P) {
  const list = useRef<HTMLUListElement>(null);
  const move = (i: number, by: number) => { edit((n) => { const o = [...n.order]; [o[i], o[i + by]] = [o[i + by], o[i]]; return { ...n, order: o }; }); setTimeout(() => (list.current?.children[i + by]?.querySelector(by < 0 ? ".up" : ".down") as HTMLElement | null)?.focus(), 30); };
  return (<>
    <div className="f"><b>Order of the page</b><small>Move a part up or down, or take it off the page. What you wrote in it is kept.</small></div>
    <ul className="order" ref={list}>{s.order.map((x, i) => { const off = s.hidden.includes(x); return <li key={x} className={off ? "off" : ""}><span>{PART_NAME[x]}</span><button type="button" className="up" disabled={i === 0} aria-label={`Move ${PART_NAME[x]} up`} onClick={() => move(i, -1)}>↑</button><button type="button" className="down" disabled={i === s.order.length - 1} aria-label={`Move ${PART_NAME[x]} down`} onClick={() => move(i, 1)}>↓</button>{ALWAYS.includes(x) ? <i>Stays</i> : <button type="button" className="link" onClick={() => edit((n) => ({ ...n, hidden: off ? n.hidden.filter((y) => y !== x) : [...n.hidden, x] }))}>{off ? "Show" : "Hide"}</button>}</li>; })}</ul>
    <fieldset className="plainset"><legend>First button</legend><div className="seg">{(["ask", "call", "whatsapp"] as const).map((x) => <button key={x} type="button" aria-pressed={s.first === x} onClick={() => edit({ first: x })}>{{ ask: "Ask for a time", call: "Call", whatsapp: "WhatsApp" }[x]}</button>)}</div></fieldset>
    <fieldset className="ticks"><legend>Languages on the site</legend>{LANGS.map((l) => <label key={l}><input type="checkbox" checked={s.langs.includes(l)} disabled={s.langs.length === 1 && s.langs[0] === l} onChange={() => edit((n) => ({ ...n, langs: n.langs.includes(l) ? n.langs.filter((y) => y !== l) : [...n.langs, l] }))} /><span>{OTHER[l]}</span></label>)}</fieldset>
    {s.langs.length > 1 && <fieldset className="plainset"><legend>The site opens in</legend><div className="seg">{s.langs.map((l) => <button key={l} type="button" aria-pressed={s.langs[0] === l} onClick={() => edit((n) => ({ ...n, langs: [l, ...n.langs.filter((y) => y !== l)] }))}>{OTHER[l]}</button>)}</div></fieldset>}
    <p className="small">The order, the buttons and the languages go live at once, without a new approval.</p></>);
}

export function Look({ site: s, edit }: P) {
  const line = s.name.en || "Your clinic";
  return (<>
    <fieldset className="looks"><legend>Design</legend>{WORLDS.map((w) => <label key={w}><input type="radio" name="world" checked={s.world === w} onChange={() => edit({ world: w })} /><Mini world={w} tone={s.tone} line={line} alive={s.world === w} /><span>{WORLD[w].name}</span></label>)}</fieldset>
    <fieldset className="plainset"><legend>Time of day</legend><div className="seg">{([0, 1] as const).map((t) => <button key={t} type="button" aria-pressed={!s.clock && s.tone === t} onClick={() => edit({ tone: t, clock: false })}>{WORLD[s.world].toneNames[t]}</button>)}<button type="button" aria-pressed={s.clock} onClick={() => edit({ clock: true })}>By the clock</button></div>{s.clock && <small>{WORLD[s.world].toneNames[0]} by day, {WORLD[s.world].toneNames[1].toLowerCase()} from 6 in the evening.</small>}</fieldset>
    <fieldset className="plainset"><legend>Opening</legend><div className="seg">{(["side", "middle", "photo"] as const).map((x) => <button key={x} type="button" aria-pressed={s.opening === x} onClick={() => edit({ opening: x })}>{{ side: "Side by side", middle: "Words on top", photo: "Your photo" }[x]}</button>)}</div>{s.opening === "photo" && !s.photo && <small className="bad">Add a main photo under Photos and logo. Until then the drawing is shown.</small>}</fieldset>
    <fieldset className="paints"><legend>Colour of buttons and boards</legend>{PAINTS.map((x) => { const c = x ? PAINT[x] : WORLD[s.world].tones[s.tone], name = x ? PAINT[x].name : "The design’s own"; return <label key={x || "own"}><input type="radio" name="paint" aria-label={name} checked={s.paint === x} onChange={() => edit({ paint: x })} /><span style={{ background: `linear-gradient(135deg,${c.band} 62%,${c.pop} 62%)` }} /><b>{name}</b></label>; })}</fieldset>
    <fieldset className="letters"><legend>Lettering</legend>{LETTERS.map((x) => { const f = x ? LETTER[x] : { css: WORLD[s.world].font, weight: WORLD[s.world].weight, name: "The design’s own" }; return <label key={x || "own"}><input type="radio" name="letters" aria-label={f.name} checked={s.letters === x} onChange={() => edit({ letters: x })} /><span style={{ fontFamily: f.css, fontWeight: f.weight }}>{x ? f.name : "Its own"} क्लिनिक</span></label>; })}</fieldset>
    <fieldset className="plainset"><legend>Movement</legend><div className="seg">{(["lively", "calm", "still"] as const).map((x) => <button key={x} type="button" aria-pressed={s.motion === x} onClick={() => edit({ motion: x })}>{{ lively: "Lively", calm: "Calm", still: "Still" }[x]}</button>)}</div></fieldset>
    <fieldset className="plainset"><legend>Corners</legend><div className="seg">{(["soft", "square"] as const).map((x) => <button key={x} type="button" aria-pressed={s.corners === x} onClick={() => edit({ corners: x })}>{{ soft: "Soft", square: "Square" }[x]}</button>)}</div></fieldset>
    <p className="small">Changes to the look go live at once, without a new approval.</p></>);
}
