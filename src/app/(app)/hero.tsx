"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Front } from "@/components/front";
import { Mini } from "@/components/mini";
import { slugify, slugProblem } from "@/lib/rules";
import { KINDS } from "@/lib/kinds";

export function Hero({ root }: { root: string }) {
  const [name, setName] = useState(""), [k, setK] = useState(0), [up, setUp] = useState(0.06);
  const [plate, setPlate] = useState<{ slug: string; free?: boolean } | null>(null);
  const router = useRouter(), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { const t = setTimeout(() => setUp(1), 500); return () => clearTimeout(t); }, []);
  const slug = slugify(name);
  useEffect(() => {
    clearTimeout(timer.current);
    if (!name.trim()) return setPlate(null);
    setPlate({ slug });
    if (slugProblem(slug)) return;
    timer.current = setTimeout(async () => {
      const r = await fetch(`/api/slug?s=${encodeURIComponent(slug)}`).then((x) => x.json()).catch(() => null);
      setPlate((p) => (p?.slug === slug ? { slug, free: r?.free } : p));
    }, 500);
  }, [name, slug]);
  function go(e: FormEvent) { e.preventDefault(); router.push(`/start?${new URLSearchParams({ ...(name.trim() ? { name: name.trim() } : {}), kind: KINDS[k].label })}`); }
  return (
    <section className="hero">
      <div className="say">
        <h1>Put your clinic&apos;s board up on the internet</h1>
        <p>Type your clinic&apos;s name and see it painted. AI then builds the full site from your rate list and timings, in English, Marathi and Hindi. The first 14 days are free.</p>
        <form onSubmit={go}>
          <label htmlFor="cname">Your clinic&apos;s name</label>
          <div className="join"><input id="cname" value={name} maxLength={40} autoComplete="organization" onChange={(e) => setName(e.target.value)} /><button className="btn">Apply for your site</button></div>
          <fieldset className="kinds"><legend>Kind of clinic</legend>{KINDS.map((x, i) => <label key={x.label}><input type="radio" name="kind" checked={i === k} onChange={() => setK(i)} /><span>{x.short}</span></label>)}</fieldset>
        </form>
      </div>
      <Front name={name.trim() || "Your clinic"} kind={KINDS[k].label} up={up} plate={`${plate?.slug || "your-clinic"}.${root}`} plateNote={plate?.free ? "is free to take" : plate?.free === false ? "is taken, you can pick another" : undefined}>
        <Mini world={KINDS[k].world} line={KINDS[k].line} />
      </Front>
    </section>);
}
