"use client";
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useDrawn } from "@/components/art";
import { slugify, slugProblem } from "@/lib/slug";
import { richForKind } from "@/lib/rich";
import { TRADE } from "@/lib/trades";
import type { TradeId } from "@/lib/types";
import { SiteCard } from "./card";
import { Raw } from "./raw";
const late = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const tri = (en: string) => ({ en, mr: en, hi: en });

/** Whether an address is free, asked half a second after the last letter. */
export function useAddress(slug: string) {
  const [free, setFree] = useState<{ slug: string; free?: boolean } | null>(null);
  useEffect(() => {
    if (!slug || slugProblem(slug)) return setFree(null);
    const t = setTimeout(async () => { const r = await fetch(`/api/slug?s=${encodeURIComponent(slug)}`).then((x) => x.json()).catch(() => null); if (r) setFree({ slug, free: r.free }); }, 500);
    return () => clearTimeout(t);
  }, [slug]);
  return free?.slug === slug ? free.free : undefined;
}
/** The opening screen of the page for one kind of business: type the name, pick the exact kind, and see the card change. */
export function KindHero({ trade, h1, desc, root, open, price }: { trade: TradeId; h1: string; desc: string; root: string; open: boolean; price: string }) {
  const T = TRADE[trade], [name, setName] = useState(""), [asked, setK] = useState(0), k = useDrawn(asked, (x) => [richForKind(trade, x).idea]), rich = useMemo(() => richForKind(trade, k), [trade, k]), kind = T.kinds[k], own = name.trim(), slug = slugify(name), free = useAddress(slug);
  const go = (e: FormEvent) => { e.preventDefault(); location.assign(`/${open ? "register" : "interest"}?${new URLSearchParams({ trade, kind: T.kinds[asked].label, ...(own ? { name: own } : {}) })}`); };
  return (
    <section className="lstage" data-side="right" data-holo-zone aria-label="Introduction">
      <Raw html={'<svg class="stage-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="lq-back"/><path class="lq-front"/></svg>'} />
      <div className="st-art" style={{ "--lx": "0%" } as CSSProperties}><div className="aura aura-a" aria-hidden="true" /><div className="grid-bg" aria-hidden="true" /><div className="st-art-in">
        <p className="crumbs fade" style={late(0)}><a href="/">Home</a> <span aria-hidden="true">/</span> {T.label}</p>
        <h1 className="svc-title kind-title fade" style={late(120)}>{h1}</h1>
        <p className="lead fade" style={late(360)}>{desc}</p>
        <form className="board fade" style={late(500)} onSubmit={go}>
          <label htmlFor="board">What does your board say?</label>
          <div className="board-in"><input id="board" value={name} maxLength={40} autoComplete="organization" placeholder={`Your ${T.one}’s name`} onChange={(e) => setName(e.target.value)} /><button className="btn btn-primary">{open ? "Build it" : "Tell me when it opens"}<span className="arrow" aria-hidden="true">→</span></button></div>
          <p>{open ? price : "Building opens soon. Leave your name and you hear from us that day."}</p>
          {T.kinds.length > 1 && <fieldset className="chips"><legend>What kind of {T.one}?</legend>{T.kinds.map((x, i) => <label key={x.label}><input type="radio" name="subkind" checked={i === asked} onChange={() => setK(i)} /><span>{x.short}</span></label>)}</fieldset>}
        </form></div></div>
      <div className="st-panel" style={{ "--lx": "117.39%" } as CSSProperties}>
        <Raw html={'<svg class="stage-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lq-edge-back"/><path class="lq-edge-front"/></svg>'} />
        <div className="st-panel-in"><div className="holo-wrap fade" style={late(450)}><div className="float"><div className="holo" data-holo><SiteCard s={{ trade, rich, line: tri(kind.line), rows: [] }} rows={0} id="kind" name={own || `Your ${T.one}`} kind={kind.short === "Something else" ? undefined : kind.short} lang="en" plate={`${slug || `your-${T.one}`}.${root}`} note={free === true ? "is free to take" : free === false ? "is taken, pick another" : "Your address"} moving /></div></div></div>
          <p className="panel-note fade" style={late(1000)}>A first look. AI picks a drawing of your own.</p></div>
      </div>
    </section>);
}
