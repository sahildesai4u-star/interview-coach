"use client";
import { useRef, useState, type ChangeEvent } from "react";
import type { Change } from "@/lib/diff";
import { shrink } from "@/components/picture";
import { TRADE } from "@/lib/trades";
import type { Site, TradeId } from "@/lib/types";
import type { Edit } from "./fields";
import { MapsBox } from "./maps-box";

type Pic = { type: string; data: string };
export type AiEnd = { error?: string; reply?: string; did?: Change[] };
type Ai = (b: { mode: "build" | "edit"; text: string; pictures?: Pic[]; website?: string; own?: boolean }) => Promise<AiEnd>;

function usePics() {
  const [pics, setPics] = useState<Pic[]>([]), [err, setErr] = useState("");
  async function add(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files || [])]; e.target.value = ""; setErr("");
    for (const f of files.slice(0, 3 - pics.length)) {
      const url = (await shrink(f, 1700, "image/jpeg", 0.8)) || "";
      if (!url || url.length > 1_850_000) { setErr("One photo couldn’t be read. Please use a JPG or PNG."); continue; }
      setPics((p) => (p.length >= 3 ? p : [...p, { type: "image/jpeg", data: url.slice(url.indexOf(",") + 1) }]));
    }
  }
  return { pics, add, err, clear: () => setPics([]), drop: (i: number) => setPics((p) => p.filter((_, n) => n !== i)) };
}
function Pics({ p, label }: { p: ReturnType<typeof usePics>; label: string }) {
  return (<div className="pics">{p.pics.map((x, i) => <figure key={i}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`data:${x.type};base64,${x.data}`} alt={`Photo ${i + 1}`} /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => p.drop(i)}>×</button></figure>)}
    {p.pics.length < 3 && <label className="addpic"><input type="file" accept="image/*" multiple onChange={p.add} /><span>{label}</span></label>}{p.err && <p className="err" role="alert">{p.err}</p>}</div>);
}

/** A model to write over, in the words of the clinic's own kind. Prices and hours are only there to show the shape. */
const KIND_LINES: [RegExp, string, string][] = [
  [/child/i, "We are a children's clinic in {a}. We see newborns to teenagers for fever, cough, growth checks and vaccines.", "First visit 500, follow-up within 7 days 250, vaccine visit 200."],
  [/women|matern/i, "We are a women's health clinic in {a}. We do pregnancy check-ups, sonography and care after birth.", "First visit 600, follow-up within 10 days 300, sonography 1200."],
  [/dent/i, "We are a dental clinic in {a}. We do cleaning, fillings, root canals, crowns and braces.", "Check-up 300, cleaning 800, filling from 700, root canal from 3500."],
  [/skin|hair/i, "We are a skin and hair clinic in {a}. We treat acne, rashes, hair fall and allergies.", "First visit 600, follow-up within 15 days 300."],
  [/bone|physio/i, "We are a physiotherapy clinic in {a}. We help with back, neck and knee pain and after an operation.", "First visit 600, one session 450, session at home 800."],
  [/eye/i, "We are an eye clinic in {a}. We test eyes for glasses, treat cataract and check eye pressure.", "First visit 500, follow-up within 10 days 250, retina photo 800."],
  [/ayur|homeo/i, "We are an ayurveda clinic in {a}. We see patients for digestion, joint pain and skin, by appointment.", "First visit 400, follow-up 250."],
  [/lab|scan/i, "We are a lab and scan centre in {a}. We do blood tests, X-ray, sonography and ECG.", "Blood count 250, sugar test 60, X-ray 350, ECG 350."],
  [/hospital|poly/i, "We are a polyclinic in {a} with a physician, a children's doctor and an orthopaedic doctor.", "Consultation from 500, ECG 350, X-ray 400."],
];
const EXAMPLE = (area: string, kind: string, trade: TradeId) => {
  if (trade !== "clinic") return TRADE[trade].example.replaceAll("{a}", area || "Nerul");
  const [, who, rates] = KIND_LINES.find(([r]) => r.test(kind)) ?? [null, "We are a family clinic in {a}. We treat fever, cough, sugar, blood pressure and give vaccines.", "First visit 400, follow-up within 7 days 200, ECG 350, dressing 150, sugar test 60."];
  return `${who.replace("{a}", area || "Nerul")}\n\nOpen Monday to Saturday, 9:30 to 1 and 5:30 to 9. Sunday morning 10 to 12:30.\n\n${rates}\n\nAddress: `;
};
export function FirstBuild({ ai, area, skip, busy, id, site, edit }: { ai: Ai; area: string; skip: () => void; busy: boolean; id: string; site: Site; edit: Edit }) {
  const [text, setText] = useState(""), [err, setErr] = useState(""), [web, setWeb] = useState(""), [own, setOwn] = useState(false), p = usePics(), T = TRADE[site.trade], clinic = site.trade === "clinic", board = clinic ? "rate board" : site.trade === "food" ? "menu" : "price list";
  async function go() {
    if (text.trim().length < 20 && !p.pics.length && !web.trim()) return setErr("Write a line or two, add a photo of your price list, or give your present website.");
    if (web.trim() && !own) return setErr("Please tick that the website is your own.");
    setErr(""); const r = await ai({ mode: "build", text, pictures: p.pics, ...(web.trim() ? { website: web.trim(), own } : {}) }); if (r.error) setErr(r.error);
  }
  return (
    <div className="firstbuild">
      <h1>Tell us about your {T.one}</h1>
      <p>Give us any of these: your Google Maps link, a few lines in any language, a photo of your {board} or visiting card.</p>
      <MapsBox id={id} site={site} edit={edit} onWebsite={setWeb} />
      <h2>In your own words</h2>
      <ul className="hints">{T.tell.map((x) => <li key={x}>{x}</li>)}</ul>
      <label className="sr" htmlFor="told">About your {T.one}</label>
      <textarea id="told" rows={7} maxLength={7000} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} />
      {!text && <button type="button" className="link" onClick={() => setText(EXAMPLE(area.split(",")[0], site.kind.en, site.trade))}>Start from an example</button>}
      <Pics p={p} label={`Add a photo of your ${board} or card`} />
      <details className="morefrom" open={Boolean(web)}><summary>Do you have a website already?</summary><div className="stack"><label>Its address<input type="url" value={web} maxLength={200} placeholder={`your${T.one}.in`} disabled={busy} onChange={(e) => setWeb(e.target.value)} /><small>AI reads up to four pages and takes your services, people, prices and timings from them.</small></label>{web.trim() && <label className="tick"><input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} /><span>This is my own website.</span></label>}</div></details>
      <p className="small">{clinic ? "Please don’t send anything with a patient’s name on it." : `Please don’t send anything with a ${T.person}’s details on it.`}</p>
      <button type="button" className="btn" disabled={busy} onClick={go}>{busy ? "Building your site" : "Build my site"}</button>
      <p className="err" role="alert">{err}</p>
      <button type="button" className="link" disabled={busy} onClick={skip}>I’d rather fill it in by hand</button>
    </div>);
}

const short = (s: string) => (s.length > 110 ? `${s.slice(0, 108)}…` : s);
/** Things to try, in the words of this very site: its own items, and dates that still lie ahead. */
export function tries(s: Site, now = Date.now()): string[] {
  const day = (n: number) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now + n * 86_400_000), low = (x: string) => (/^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
  const items = s.rates.filter((r) => r.name.en && r.name.en.length < 34 && !r.out), batch = s.batches.find((b) => b.name.en && !b.full), a = items[0], b = items[1] ?? a, till = day(21), counter = TRADE[s.trade].shows === "counter";
  const own = [batch && `The ${low(batch.name.en)} batch is full`, counter && b && `${b.name.en} is sold out today`, !counter && b?.price ? `${b.name.en} is now ${b.price + (b.price < 500 ? 20 : 100)}` : "", a && s.trade !== "clinic" && `Offer: 10% off ${low(a.name.en)} until ${till}`].filter((x): x is string => Boolean(x)).slice(0, 2);
  return [`We are closed on ${day(9)}`, ...own, ...(own.length < 2 ? ["We take UPI and have parking"] : []), "Make the first line simpler", s.rich?.light === "night" ? "Make it a morning scene" : "Make it an evening scene", "Try another drawing"].slice(0, 6);
}
export function AskAi({ ai, site, questions, clear }: { ai: Ai; site: Site; questions: string[]; clear: () => void }) {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [reply, setReply] = useState(""), [did, setDid] = useState<Change[]>([]), p = usePics(), box = useRef<HTMLTextAreaElement>(null);
  async function go() {
    if (text.trim().length < 3 && !p.pics.length) { setErr("Write what to change."); return box.current?.focus(); }
    setBusy(true); setErr(""); setReply(""); setDid([]);
    const q = questions.length ? `You had asked: ${questions.join(" / ")}\nThe owner answers: ` : "";
    const r = await ai({ mode: "edit", text: `${q}${text || "Use the photo to bring the site up to date."}`, pictures: p.pics });
    setBusy(false);
    if (r.error) return setErr(r.error);
    setReply(r.reply || "Done."); setDid(r.did || []); setText(""); p.clear(); clear();
  }
  return (
    <div className="askai">
      {questions.length > 0 ? <><h2>Your site is ready to look at. A few things are missing:</h2><ul>{questions.map((q) => <li key={q}>{q}</li>)}</ul></> : <h2>Ask for a change</h2>}
      <label className="sr" htmlFor="chg">{questions.length ? "Your answers" : "What to change"}</label>
      <textarea ref={box} id="chg" rows={questions.length ? 4 : 2} maxLength={1500} value={text} disabled={busy} placeholder={questions.length ? "Answer in any language" : "In any language, for example: we are closed on Sunday"} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void go(); }} />
      {!text && !questions.length && !reply && <div className="ideas">{tries(site).map((x) => <button key={x} type="button" disabled={busy} onClick={() => { setText(x); box.current?.focus(); }}>{x}</button>)}</div>}
      <Pics p={p} label="Add a photo" />
      <div className="row"><button type="button" className="btn" disabled={busy} onClick={go}>{busy ? "Making the change" : questions.length ? "Add my answers" : "Change it"}</button>{questions.length > 0 && <button type="button" className="link" onClick={clear}>Skip these</button>}</div>
      <p className="reply" role="status">{reply}</p>
      {did.length > 0 && <ul className="did" aria-label="What changed">{did.map((x, i) => <li key={i}><b>{x.what}</b>{x.was && <del>{short(x.was)}</del>}{x.now ? <ins>{short(x.now)}</ins> : <i>Removed</i>}</li>)}</ul>}<p className="err" role="alert">{err}</p>
    </div>);
}
