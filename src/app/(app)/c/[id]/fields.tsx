"use client";
import { useId, useState, type ReactNode } from "react";
import { send } from "@/components/api";
import { Mini } from "@/components/mini";
import { shrink } from "@/components/picture";
import { claimIn, showPhone } from "@/lib/rules";
import { dayName } from "@/lib/say";
import { WORLD } from "@/lib/worlds";
import { ICONS, WORLDS, type Doctor, type Lang, type Rate, type Service, type Site, type Slot, type Tri } from "@/lib/types";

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
    <T3 label="Clinic's name" value={s.name} lang={lang} max={70} on={(name) => edit({ name })} />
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
    {check > 0 && <p className="tell"><b>Compare the marked rates with your own list.</b> AI read them from a photo or couldn&apos;t match them with your words.</p>}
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
    <button type="button" className="link" onClick={() => edit((n) => ({ ...n, hours: n.hours.map((h, i) => (i >= 2 ? n.hours[1] : h)) }))}>Use Monday&apos;s hours up to Saturday</button>
    <T3 label="Notice line at the top (optional)" value={s.notice} lang={lang} max={160} on={(notice) => edit({ notice })} hint="For a holiday or a changed timing. Clear it when it has passed." />
    <label className="tick"><input type="checkbox" checked={s.ask} onChange={(e) => edit({ ask: e.target.checked })} /><span>Let patients ask for a time. You get a name, a number and a time, and you call back.</span></label></>);
}
export function Doctors({ site: s, lang, edit }: P) {
  const set = (i: number, x: Partial<Doctor>) => edit((n) => ({ ...n, doctors: n.doctors.map((y, j) => (j === i ? { ...y, ...x } : y)) }));
  return (<>{s.doctors.map((x, i) => (
    <Item key={x.id} title={x.name[lang] || x.name.en || "New doctor"} up={i ? () => edit((n) => ({ ...n, doctors: swap(n.doctors, i) })) : undefined} remove={() => edit((n) => ({ ...n, doctors: n.doctors.filter((y) => y.id !== x.id) }))}>
      <T3 label="Name" value={x.name} lang={lang} max={70} on={(name) => set(i, { name })} />
      <T3 label="What kind of doctor" value={x.role} lang={lang} max={70} on={(role) => set(i, { role })} />
      <One label="Degrees" value={x.quals} max={120} on={(quals) => set(i, { quals })} hint="As registered with the council, for example MBBS, MD (Medicine)" />
      <One label="Registration number" value={x.reg} max={40} on={(reg) => set(i, { reg })} hint="We check it in the council's public register before your site opens." />
      <One label="Council" value={x.council} max={70} on={(council) => set(i, { council })} hint="For example Maharashtra Medical Council" />
    </Item>))}
    {s.doctors.length < 12 && <button type="button" className="btn two" onClick={() => edit((n) => ({ ...n, doctors: [...n.doctors, { id: fresh("d"), name: { ...none(), [lang]: "Dr. " }, role: none(), quals: "", reg: "", council: "" }] }))}>Add a doctor</button>}</>);
}
export function Contact({ site: s, lang, edit }: P) {
  const [ph, setPh] = useState(showPhone(s.phone)), [wa, setWa] = useState(showPhone(s.whatsapp)), [map, setMap] = useState(s.map);
  const num = (v: string) => { const d = v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""); return d.length === 10 ? `+91${d}` : ""; };
  return (<>
    <One label="Phone number" type="tel" value={ph} max={16} on={(v) => { setPh(v); edit({ phone: num(v) }); }} hint={ph && !num(ph) ? "This needs 10 digits." : "Patients tap this to call."} />
    <One label="WhatsApp number (optional)" type="tel" value={wa} max={16} on={(v) => { setWa(v); edit({ whatsapp: num(v) }); }} hint={wa && !num(wa) ? "This needs 10 digits." : "Leave it empty if the clinic doesn't answer on WhatsApp."} />
    <T3 label="Address" value={s.address} lang={lang} max={220} area on={(address) => edit({ address })} />
    <T3 label="Landmark (optional)" value={s.landmark} lang={lang} max={120} on={(landmark) => edit({ landmark })} />
    <One label="Google Maps link (optional)" type="url" value={map} max={500} on={(v) => { setMap(v); edit({ map: v.trim() }); }} hint={map && !/^https:\/\/(maps\.app\.goo\.gl|maps\.google\.|www\.google\.|google\.|goo\.gl\/maps)/.test(map.trim()) ? "This isn't a Google Maps link, so it won't be shown." : "Open your clinic in Google Maps, press Share and paste the link."} />
    <One label="Clinic registration number (optional)" value={s.clinicReg} max={60} on={(clinicReg) => edit({ clinicReg })} /></>);
}
export function Look({ site: s, edit, id, got, save }: P & { id: string; got: (s: Site) => void; save: () => Promise<boolean> }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function photo(f?: File) {
    if (!f) return;
    setBusy(true); setErr("");
    const image = await shrink(f, 1400, "image/webp", 0.8);
    if (!image) { setBusy(false); return setErr("This photo couldn't be read here. Please try Chrome, or a JPG or PNG."); }
    if (!(await save())) { setBusy(false); return setErr("Your last change couldn't be saved. Please try again."); }
    const r = await send<{ site: Site }>(`/api/clinic/${id}`, { act: "photo", image });
    setBusy(false); if (r.site) got(r.site); else setErr(r.error || "");
  }
  return (<>
    <fieldset className="looks"><legend>Design</legend>{WORLDS.map((w) => <label key={w}><input type="radio" name="world" checked={s.world === w} onChange={() => edit({ world: w })} /><Mini world={w} tone={s.tone} line={s.name.en || "Your clinic"} /><span>{WORLD[w].name}</span></label>)}</fieldset>
    <fieldset className="plainset"><legend>Time of day</legend><div className="seg">{([0, 1] as const).map((t) => <button key={t} type="button" aria-pressed={s.tone === t} onClick={() => edit({ tone: t })}>{WORLD[s.world].toneNames[t]}</button>)}</div></fieldset>
    <div className="f"><b>Photo of the clinic (optional)</b><small>The front door or the waiting room, with no patients in it. Without a photo, the drawing is shown.</small>
      <div className="row"><label className="addpic"><input type="file" accept="image/*" disabled={busy} onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = ""; }} /><span>{busy ? "Adding the photo" : s.photo ? "Change the photo" : "Add a photo"}</span></label>{s.photo && <button type="button" className="link danger" onClick={() => edit({ photo: "" })}>Remove it</button>}</div>
      <p className="err" role="alert">{err}</p></div></>);
}
