"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/components/api";
import { findings, onlyFactsChanged, type Finding } from "@/lib/rules";
import { LANGS, type Lang, type Site, type Status, type Tri } from "@/lib/types";
import { TRADE } from "@/lib/trades";
import { Contact, Doctors, Good, Hours, Kind, Look, Page, partName, Photos, Rates, Services, uploader, Words, type Edit } from "./fields";
import { AreaList, BatchList, OfferList, PraiseList } from "./fields-trades";
import { HeadsEdit, RichLook, ToolsEdit } from "./fields-rich";
import { richFor } from "@/lib/rich";
import { TurnOn } from "./turn-on";
import { MapsBox } from "./maps-box";
import { AskAi, FirstBuild, type AiEnd } from "./ai-box";
import type { Change } from "@/lib/diff";

type Props = { id: string; first: Site; live: Site | null; status: Status; note: string; built: boolean; address: string; url: string; checks: Finding[]; factsOnly: boolean; area: string; now: number; ready: boolean; owner: boolean; due: string; working: boolean; trialDays: number };
const PARTS: { id: Finding["where"] | "look" | "page" | "heads" | "tools"; name: string; go: string }[] = [
  { id: "words", name: "Words", go: "top" }, { id: "batches", name: "Batches", go: "batches" }, { id: "rates", name: "Rate list", go: "rates" }, { id: "services", name: "Services", go: "services" }, { id: "areas", name: "Where you go", go: "areas" }, { id: "hours", name: "Hours and notice", go: "timings" },
  { id: "doctors", name: "Doctors", go: "doctors" }, { id: "contact", name: "Phone, address and links", go: "find" }, { id: "photos", name: "Photos and logo", go: "photos" }, { id: "offers", name: "Offers", go: "offers" }, { id: "praise", name: "Customers’ words", go: "praise" }, { id: "good", name: "Good to know", go: "good" },
  { id: "look", name: "Drawing, colours and lettering", go: "top" }, { id: "heads", name: "Headings", go: "top" }, { id: "tools", name: "Tools for your visitors", go: "finder" }, { id: "page", name: "Order, buttons and languages", go: "top" },
];
/** The parts that this kind of business has, by the names it uses. */
const partsOf = (s: Site) => { const T = TRADE[s.trade], has = (x: string) => (["heads", "tools"].includes(x) ? Boolean(s.rich) : !["batches", "rates", "services", "areas", "doctors", "photos", "offers", "praise"].includes(x) || T.sections.includes(x as "rates")); return PARTS.filter((x) => has(x.id)).map((x) => (["rates", "doctors", "batches"].includes(x.id) ? { ...x, name: partName(s.trade, x.id as "rates") } : x)); };
const LNAME: Record<Lang, string> = { en: "English", mr: "मराठी", hi: "हिंदी" };

export function Builder(p: Props) {
  const [site, setSite] = useState(p.first), [live, setLive] = useState(p.live), [status, setStatus] = useState(p.status);
  // The page refreshes behind this card once the site is on, and the card stays to say so.
  const [turn] = useState(p.ready);
  const [built, setBuilt] = useState(p.built || Boolean(p.first.tagline.en));
  const [saved, setSaved] = useState<"saved" | "dirty" | "saving" | "error">("saved"), [err, setErr] = useState(""), [toast, setToast] = useState("");
  const [part, setPart] = useState<string>(""), [lang, setLang] = useState<Lang>("en"), [pane, setPane] = useState<"edit" | "see">("edit"), [wide, setWide] = useState(false);
  const [painting, setPainting] = useState<Site | null>(null), [questions, setQuestions] = useState<string[]>([]), [sending, setSending] = useState(false), [why, setWhy] = useState(""), [drawing, setDrawing] = useState(false);
  const panel = useRef<HTMLElement>(null), frame = useRef<HTMLIFrameElement>(null), latest = useRef(site), timer = useRef<ReturnType<typeof setTimeout>>(undefined), job = useRef<Promise<boolean> | null>(null), version = useRef(0);
  const router = useRouter();
  const shown = painting || site;
  const checks = useMemo(() => findings(site), [site]), must = checks.filter((f) => f.must);
  const post = useCallback((m: unknown) => frame.current?.contentWindow?.postMessage(m, location.origin), []);

  useEffect(() => { latest.current = site; }, [site]);
  useEffect(() => { post({ type: "site", site: shown }); }, [shown, post]);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "ready") post({ type: "site", site: latest.current }); };
    addEventListener("message", on); return () => removeEventListener("message", on);
  }, [post]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 6000); return () => clearTimeout(t); }, [toast]);

  const save = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (job.current) await job.current;
    const v = version.current;
    setSaved("saving");
    job.current = send(`/api/clinic/${p.id}`, { act: "save", site: latest.current }).then((r) => {
      setErr(r.error || ""); setSaved(r.error ? "error" : v === version.current ? "saved" : "dirty");
      return !r.error;
    });
    const ok = await job.current; job.current = null; return ok;
  }, [p.id]);
  const edit: Edit = useCallback((change) => {
    setSite((s) => { const n = typeof change === "function" ? change(s) : { ...s, ...change }; latest.current = n; return n; });
    version.current++; setSaved("dirty"); clearTimeout(timer.current);
    // Saved a few seconds after the last key, so a long edit is one save.
    timer.current = setTimeout(() => void save(), 5000);
  }, [save]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (saved === "dirty" || saved === "saving") { void save(); e.preventDefault(); } };
    const hide = () => { if (document.visibilityState === "hidden" && saved === "dirty") void save(); };
    addEventListener("beforeunload", leave); document.addEventListener("visibilitychange", hide);
    return () => { removeEventListener("beforeunload", leave); document.removeEventListener("visibilitychange", hide); };
  }, [saved, save]);

  const up = useMemo(() => uploader(p.id, save, (s) => { setSite(s); latest.current = s; }), [p.id, save]);
  /** Runs one AI step, painting the page as the answer arrives. */
  const ai = useCallback(async (body: { mode: "build" | "edit"; text: string; pictures?: { type: string; data: string }[]; website?: string; own?: boolean }): Promise<AiEnd> => {
    if (version.current && !(await save())) return { error: "Your last change couldn't be saved, so the AI hasn’t started. Please try again." };
    if (body.mode === "build") { setDrawing(false); setPainting(latest.current); setPane("see"); }
    let end: AiEnd = { error: "The connection dropped. Reload the page in a minute to see whether the AI finished." };
    // A first build comes in two answers: the facts, then the drawing. If the drawing fails, the facts are there all the same.
    let next: object | null = body;
    while (next) { const ask = next; next = null; try {
      const r = await fetch(`/api/clinic/${p.id}/ai`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      if (!r.ok || !r.body) { if (ask === body) end = { error: ((await r.json().catch(() => ({}))) as { error?: string }).error || "The AI couldn’t start. Please try again." }; }
      else {
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = "";
        for (;;) {
          const { value, done } = await reader.read(); if (done) break;
          rest += value; const lines = rest.split("\n"); rest = lines.pop()!;
          for (const line of lines) {
            const m = JSON.parse(line) as { t: string; why?: string; draw?: boolean; site?: Site; error?: string; reply?: string; questions?: string[]; did?: Change[]; read?: string };
            if (m.t === "part" && m.site) { setPainting(m.site); if (m.draw) setDrawing(true); }
            if (m.t === "error" && ask === body) end = { error: m.error };
            if (m.t === "half" && m.site) { setPainting(m.site); setDrawing(true); next = { mode: "draw" }; }
            if ((m.t === "done" || m.t === "half") && m.site) { latest.current = m.site; version.current = 0; setSite(m.site); setSaved("saved"); if (m.questions) setQuestions(m.questions); if (m.why) setWhy(m.why); if (m.read) setToast(`AI read ${m.read}. Compare the marked lines before you go on.`); end = { reply: m.reply, did: m.did }; }
          }
        }
      }
    } catch { /* the message above stands */ } }
    setPainting(null);
    if (!end.error) setBuilt(true);
    // The questions after a first build stand at the top of the panel.
    if (!end.error && body.mode === "build") requestAnimationFrame(() => panel.current?.scrollTo({ top: 0 }));
    if (end.error && body.mode === "build") setPane("edit");
    return end;
  }, [p.id, save]);

  async function submit() {
    if (must.length) { setPane("edit"); setPart(must[0].where); return; }
    setSending(true);
    if ((saved !== "saved" || job.current) && !(await save())) { setSending(false); return; }
    const r = await send<{ went: string; status: Status; site: Site; due: string }>(`/api/clinic/${p.id}`, { act: "submit" });
    setSending(false);
    if (r.error) return setErr(r.error);
    setStatus(r.status!); setSite(r.site!); latest.current = r.site!; version.current = 0; if (r.went === "live") setLive(r.site!);
    router.refresh();
    setToast(r.went === "live" ? (p.working ? "Your changes are live." : "Saved. They show when you turn your site on.") : r.due ? `Sent. We’ll have looked at it by ${r.due}, and we’ll email you.` : "Sent. We’ll look at it and email you from support@proveo.in.");
  }
  const same = live ? JSON.stringify(live) === JSON.stringify(site) : false, quick = live ? onlyFactsChanged(live, site) : false;
  const gaps = [site.name, site.kind, site.tagline, site.intro, site.address, site.notice, site.landmark, ...site.services.flatMap((x) => [x.title, x.line]), ...site.rates.flatMap((x) => [x.name, ...(x.line ? [x.line] : []), ...(x.group ? [x.group] : [])]), ...site.batches.flatMap((x) => [x.name, x.who]), ...site.offers.map((x) => x.text), ...site.areas.map((x) => x.name), ...site.doctors.flatMap((x) => [x.name, x.role]), ...site.faq.flatMap((x) => [x.q, x.a]), ...site.photos.map((x) => x.caption)].filter((t: Tri) => LANGS.some((l) => t[l]) && site.langs.some((l) => !t[l])).length;
  const open = (id: string, go: string) => { setPart(part === id ? "" : id); if (part !== id) { post({ type: "go", to: go }); setTimeout(() => document.getElementById(`part-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 40); } };
  // The small screen shows the site as a 390-pixel phone does, only smaller.
  const glass = useRef<HTMLDivElement>(null), [zoom, setZoom] = useState(1);
  useEffect(() => { const el = glass.current; if (!el) return; const o = new ResizeObserver(() => setZoom(wide || matchMedia("(max-width:980px)").matches ? 1 : Math.min(1, el.clientWidth / 390))); o.observe(el); return () => o.disconnect(); }, [wide]);

  return (
    <Kind.Provider value={site.trade}><div className="build" data-pane={pane}>
      <section className="panel" aria-label="Edit" ref={panel}>
        {status === "review" && <p className="tell wait"><b>With Proveo for a check{p.due ? `, done by ${p.due}` : ""}.</b> You can keep editing. We see your latest version.</p>}
        {status === "changes" && p.note && <p className="tell off"><b>We need one change.</b> {p.note}</p>}
        {status === "declined" && <p className="tell off"><b>This application was declined.</b> {p.note}</p>}
        {turn && <TurnOn id={p.id} owner={p.owner} days={p.trialDays} address={p.address} url={p.url} />}
        {!built ? <FirstBuild ai={ai} area={p.area} skip={() => setBuilt(true)} busy={Boolean(painting)} id={p.id} site={site} edit={edit} /> : <>
          <AskAi ai={ai} site={site} questions={questions} clear={() => setQuestions([])} />
          <div className="langbar" role="group" aria-label="Language you are editing"><span>Editing in</span>{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{LNAME[l]}</button>)}</div>
          {why && <p className="tell"><b>Your drawing.</b> {why} <button type="button" className="link" onClick={() => { setWhy(""); open("look", "top"); }}>Change it</button></p>}
          {gaps > 0 && <FillGaps n={gaps} ai={ai} />}
          <div className="parts">{partsOf(site).map((x) => { const mine = checks.filter((f) => f.where === x.id), n = mine.filter((f) => f.must).length; return (
            <section key={x.id} id={`part-${x.id}`} className={part === x.id ? "open" : ""}>
              <h2><button type="button" aria-expanded={part === x.id} onClick={() => open(x.id, x.go)}>{x.name}{n > 0 ? <em>{n} to fix</em> : mine.length ? <em className="tip">1 tip</em> : null}</button></h2>
              {part === x.id && <div className="fields">
                {mine.length > 0 && <ul className="finds">{mine.map((f) => <li key={f.text} className={f.must ? "" : "tip"}>{f.text}</li>)}</ul>}
                {x.id === "words" && <Words site={site} lang={lang} edit={edit} />}{x.id === "services" && <Services site={site} lang={lang} edit={edit} />}{x.id === "rates" && <Rates site={site} lang={lang} edit={edit} up={up} />}{x.id === "batches" && <BatchList site={site} lang={lang} edit={edit} />}{x.id === "offers" && <OfferList site={site} lang={lang} edit={edit} />}{x.id === "praise" && <PraiseList site={site} lang={lang} edit={edit} />}{x.id === "areas" && <AreaList site={site} lang={lang} edit={edit} />}
                {x.id === "hours" && <Hours site={site} lang={lang} edit={edit} />}{x.id === "doctors" && <Doctors site={site} lang={lang} edit={edit} up={up} />}{x.id === "contact" && <><MapsBox id={p.id} site={site} edit={edit} seen={() => setPart("")} /><Contact site={site} lang={lang} edit={edit} /></>}
                {x.id === "photos" && <Photos site={site} lang={lang} edit={edit} up={up} />}{x.id === "good" && <Good site={site} lang={lang} edit={edit} />}{x.id === "page" && <Page site={site} lang={lang} edit={edit} />}
                {x.id === "look" && (site.rich ? <RichLook site={site} lang={lang} edit={edit} /> : <><div className="f"><b>New: a drawing of your own</b><small>A large moving scene, with your sections and tools built around it. Your words, prices and photos stay as they are.</small><button type="button" className="btn two" onClick={() => edit({ rich: richFor(site.trade, p.id) })}>See my page that way</button></div><Look site={site} lang={lang} edit={edit} /></>)}{x.id === "heads" && <HeadsEdit site={site} lang={lang} edit={edit} />}{x.id === "tools" && <ToolsEdit site={site} lang={lang} edit={edit} />}
              </div>}
            </section>); })}</div></>}
      </section>
      <section className="stage" aria-label="Preview">
        <div className="stagebar"><b>{p.address}</b><div className="seg" role="group" aria-label="Screen size"><button type="button" aria-pressed={!wide} onClick={() => setWide(false)}>Phone</button><button type="button" aria-pressed={wide} onClick={() => setWide(true)}>Computer</button></div></div>
        <div ref={glass} className={`device ${wide ? "wide" : ""} ${painting ? "painting" : ""}`}><iframe ref={frame} style={zoom < 1 ? { width: `${100 / zoom}%`, height: `${100 / zoom}%`, transform: `scale(${zoom})`, transformOrigin: "0 0" } : undefined} src={`/draft/${p.id}`} title="Preview of your site" /></div>
        {painting && <p className="paintbar" role="status"><i /><Progress s={painting} drawing={drawing} /></p>}
      </section>
      <footer className="dockbar">
        <div className="seg only-small" role="group" aria-label="View"><button type="button" aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>Edit</button><button type="button" aria-pressed={pane === "see"} onClick={() => setPane("see")}>Preview</button></div>
        <p className="savednote" role="status">{err ? <span className="err">{err}</span> : saved === "saving" ? "Saving" : saved === "dirty" ? "Not saved yet" : saved === "error" ? "Couldn’t save" : "All changes saved"}{saved === "error" && <button type="button" className="link" onClick={() => void save()}>Try again</button>}</p>
        {built && status !== "declined" && <button type="button" className="btn" disabled={sending || same || Boolean(painting) || (status === "review" && saved === "saved")} onClick={submit}>{sending ? "Sending" : status === "review" && saved === "saved" ? "Sent for approval" : same ? (p.working ? "Live and up to date" : "Approved and up to date") : must.length ? `${must.length} to fix first` : quick ? (p.working ? "Put changes live" : "Save the changes") : "Send for approval"}</button>}
      </footer>
      {toast && <p className="toast" role="status">{toast}</p>}
    </div></Kind.Provider>);
}

function Progress({ s, drawing }: { s: Site; drawing: boolean }) {
  const step = drawing ? "Drawing your page and writing its headings" : s.rates.length ? `${TRADE[s.trade].list}, ${s.rates.length} so far` : s.batches.length ? `Batches, ${s.batches.length} so far` : s.services.length ? `Services, ${s.services.length} so far` : s.doctors.length ? TRADE[s.trade].staff : s.hours.some((h) => h.length) ? "Timings" : s.tagline.en ? "The first lines, in three languages" : "Reading what you sent";
  return <span>{step}</span>;
}
function FillGaps({ n, ai }: { n: number; ai: (b: { mode: "edit"; text: string }) => Promise<{ error?: string }> }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return <p className="tell"><span>{n} {n === 1 ? "text is" : "texts are"} missing in one of the languages.</span> <button type="button" className="link" disabled={busy} onClick={async () => { setBusy(true); const r = await ai({ mode: "edit", text: "Some texts are filled in one language and empty in another. Fill only the empty ones by translating the text that is there. Change nothing else." }); setBusy(false); setErr(r.error || ""); }}>{busy ? "Translating" : "Fill them with AI"}</button>{err && <span className="err" role="alert"> {err}</span>}</p>;
}
