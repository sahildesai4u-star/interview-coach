"use client";
import { use } from "react";
import { SPOTS, type SpotId } from "@/rich/spots";
import { Spot, Uniform } from "@/components/rich-spot";
import { paint } from "@/components/rich-stage";
import { cleanRich } from "@/lib/rich";
import { TRADES } from "@/lib/types";
export default function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = use(searchParams), r = cleanRich({ idea: "road", cast: "parcels", place: "lane", light: "day", family: q.f || "neel", frame: "right", shape: "round", dress: "fields", seed: 2 }, "other")!, ids = Object.keys(SPOTS) as SpotId[];
  return <div className="rich s-round zz"><style dangerouslySetInnerHTML={{ __html: paint(r, ".zz", false) }} />{q.u ? <div className="people g-bg" style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 14, margin: 0 }}>{[0, 1].flatMap((i) => TRADES.map((t) => <li key={t + i}><div className="face"><Uniform trade={t} i={i} letter={i ? "म" : "S"} /></div>{t}</li>))}</div> : <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: 8, background: q.g || "#cfe3ff", font: "10px sans-serif" }}>{ids.map((id) => <div key={id} style={{ width: 86, textAlign: "center" }}><Spot id={id} size={84} />{id}</div>)}</div>}</div>;
}
